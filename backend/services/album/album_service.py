# =========================
# LAYANAN ALBUM TAMU (MYWUDINV010): foto dari HP tamu saat acara, dibagi folder KELUARGA / TEMAN
# - Tamu dari link undangan: folder otomatis dari kategori tamu (nama kategori berisi "keluarga" -> KELUARGA, lainnya TEMAN)
# - Tamu dari QR meja (tanpa token): memilih folder sendiri
# - Unggah dibuka/ditutup admin (BALBUMUP); album bisa dilihat di aplikasi bila BALBUMVIEW = Y
# - Foto berbingkai (template koran / minimalis / elegan, dibuat di HP tamu) bisa dimatikan admin (BALBUMFRAME)
# - Foto disembunyikan admin tidak tampil; hapus permanen hanya untuk foto yang sudah disembunyikan
# =========================
import hashlib
import re
import secrets
from datetime import timedelta

from pymongo.errors import DuplicateKeyError

from core.audit import write_audit
from core.database import col
from core.errors import AppError, bad, not_found
from core.media import album_folder, destroy_image, image_url, purge_prefix, sALBUM_FORMATS, sign_album, verify_upload
from core.sequence import next_seq
from core.timeutil import iso, now_utc, tz_app
from services.content.content_service import couples_out, load_config
from services.guest.guest_service import full_name

aGROUPS = ("KELUARGA", "TEMAN")
nDRIVE_DAYS = 30   # album Google Drive dapat dilihat H+1 s/d H+30
nPAGE = 60
rPUBLIC_ID = re.compile(r"^[A-Za-z0-9_\-/]{1,200}$")


def album_config(vCfg: dict) -> dict:
    return {"Upload": vCfg.get("BALBUMUP") == "Y", "View": vCfg.get("BALBUMVIEW") == "Y",
            "Frame": vCfg.get("BALBUMFRAME", "Y") != "N",   # tombol "Buat Foto Berbingkai" (default aktif)
            "Urls": {"KELUARGA": vCfg.get("VALBUMKELURL", ""), "TEMAN": vCfg.get("VALBUMTMNURL", "")},
            "DriveMode": vCfg.get("VALBUMDRIVE") or "AUTO", "DriveState": drive_state(vCfg)["State"]}


def drive_state(vCfg: dict) -> dict:
    """
    Status tombol Google Drive (dihitung di server, zona waktu acara):
    - AUTO   : SOON sebelum H+1 (atau tanggal acara kosong), OPEN H+1 s/d H+30, CLOSED sesudahnya
    - OPEN   : dibuka manual oleh admin;  CLOSED : ditutup manual
    """
    sMode = vCfg.get("VALBUMDRIVE") or "AUTO"
    dEvent = vCfg["DEVENTDT"].astimezone(tz_app()).date() if vCfg.get("DEVENTDT") else None
    dFrom = dEvent + timedelta(days=1) if dEvent else None
    dTo = dEvent + timedelta(days=nDRIVE_DAYS) if dEvent else None
    if sMode in ("OPEN", "CLOSED"):
        sState = sMode
    elif not dEvent or now_utc().astimezone(tz_app()).date() < dFrom:
        sState = "SOON"
    else:
        sState = "OPEN" if now_utc().astimezone(tz_app()).date() <= dTo else "CLOSED"
    return {"State": sState, "From": dFrom.isoformat() if dFrom else None, "To": dTo.isoformat() if dTo else None}


def drive_info(vCfg: dict, sGroup: str | None) -> dict | None:
    """Tombol Drive untuk SATU kelompok saja. Link hanya dikirim saat OPEN (sebelumnya tombol tampil nonaktif)."""
    sUrl = album_config(vCfg)["Urls"].get(sGroup or "", "")
    if not sUrl:
        return None
    vState = drive_state(vCfg)
    return {**vState, "Url": sUrl if vState["State"] == "OPEN" else ""}


def group_of_guest(vDb, vGuest: dict) -> str:
    vCat = vDb[col("MSTCATEGRS")].find_one({"ICATID": vGuest.get("ICATID")}) or {}
    return "KELUARGA" if "keluarga" in str(vCat.get("VCATNM", "")).lower() else "TEMAN"


def _guest(vDb, sToken: str) -> dict | None:
    sToken = (sToken or "").strip().lower()
    if not sToken or len(sToken) > 20:
        return None
    return vDb[col("MSTGUESTS")].find_one({"VTOKEN": sToken, "BACTIVE": "Y"})


def _check_group(sGroup: str) -> str:
    sGroup = (sGroup or "").upper()
    if sGroup not in aGROUPS:
        raise bad("Pilih folder Keluarga atau Teman")
    return sGroup


def _event_date(vCfg: dict) -> str | None:
    return vCfg["DEVENTDT"].astimezone(tz_app()).date().isoformat() if vCfg.get("DEVENTDT") else None


def _hash(sKey: str) -> str:
    return hashlib.sha256(str(sKey or "").encode()).hexdigest()


def photo_res(v: dict, bAdmin: bool = False) -> dict:
    vOut = {"PhotoId": v["IGPHOTOID"], "Group": v["VGROUP"], "Url": v["VURL"], "Width": v.get("IWIDTH"),
            "Height": v.get("IHEIGHT"), "Name": v.get("VUPNAME", ""), "CreatedAt": iso(v.get("DCREATED"))}
    if bAdmin:
        vOut.update({"Hidden": v.get("BHIDDEN") == "Y", "GuestId": v.get("IGUESTID"), "Bytes": v.get("NBYTES") or 0})
    return vOut


# =========================
# PUBLIK (tanpa login)
# Tamu dari link undangan hanya melihat folder kelompoknya sendiri (parameter g diabaikan).
# Tamu dari QR meja melihat folder yang ia pilih.
# =========================
def public_album(vDb, sToken: str, sGroup: str, iBefore: int | None) -> dict:
    vCfg = load_config(vDb)
    vFull = album_config(vCfg)
    vGuest = _guest(vDb, sToken)
    sMine = group_of_guest(vDb, vGuest) if vGuest else None
    sGroup = sMine or ((sGroup or "").upper() if (sGroup or "").upper() in aGROUPS else None)
    vAlbum = {"Upload": vFull["Upload"], "View": vFull["View"], "Frame": vFull["Frame"], "Drive": drive_info(vCfg, sGroup)}
    aPhotos, nCount, bMore = [], 0, False
    if vAlbum["View"] and sGroup:
        vBase = {"BHIDDEN": {"$ne": "Y"}, "VGROUP": sGroup}
        nCount = vDb[col("TXNGPHOTOS")].count_documents(vBase)
        vQuery = {**vBase, **({"IGPHOTOID": {"$lt": iBefore}} if iBefore else {})}
        aDocs = list(vDb[col("TXNGPHOTOS")].find(vQuery).sort("IGPHOTOID", -1).limit(nPAGE + 1))
        bMore = len(aDocs) > nPAGE
        aPhotos = [photo_res(v) for v in aDocs[:nPAGE]]
    vCouples = couples_out(vDb)
    return {
        "Album": vAlbum, "Hashtag": vCfg.get("VHASHTAG", ""), "EventDate": _event_date(vCfg),
        "Couple": {"Bride": vCouples["BRIDE"].get("NickName", ""), "Groom": vCouples["GROOM"].get("NickName", "")},
        "Guest": {"Name": full_name(vGuest), "Group": sMine} if vGuest else None,
        "Group": sGroup, "Photos": aPhotos, "Count": nCount, "More": bMore,
        "Theme": vCfg.get("VTHEME") or "DEFAULT",   # halaman album QR ikut tema undangan
    }


def _need_open(vDb) -> None:
    if load_config(vDb).get("BALBUMUP") != "Y":
        raise AppError(403, "Unggah foto belum dibuka / sudah ditutup")


def sign(vDb, sGroup: str) -> dict:
    _need_open(vDb)
    return sign_album(_check_group(sGroup))


def add_photo(vDb, vBody: dict) -> dict:
    _need_open(vDb)
    sGroup = _check_group(vBody.get("group"))
    sPublicId, sVersion = str(vBody.get("publicId") or ""), str(vBody.get("version") or "")
    sFormat = str(vBody.get("format") or "").lower()
    if not rPUBLIC_ID.match(sPublicId) or not sPublicId.startswith(album_folder(sGroup) + "/") or not sVersion.isdigit():
        raise bad("Data unggahan tidak valid")
    if sFormat not in sALBUM_FORMATS.split(","):
        raise bad("Hanya foto yang bisa diunggah")
    if not verify_upload(sPublicId, sVersion, vBody.get("signature")):
        raise bad("Unggahan tidak terverifikasi")
    vOld = vDb[col("TXNGPHOTOS")].find_one({"VPUBID": sPublicId})
    if vOld:
        return photo_res(vOld)
    sKey = secrets.token_urlsafe(18)   # kunci hapus milik HP pengunggah (disimpan di HP, di database hanya hash-nya)
    vGuest = _guest(vDb, vBody.get("token"))
    if vGuest and group_of_guest(vDb, vGuest) != sGroup:
        raise bad("Folder tidak sesuai dengan tamu")
    sName = full_name(vGuest) if vGuest else str(vBody.get("name") or "").strip()[:40]
    vDoc = {"IGPHOTOID": next_seq(vDb, "SE_TXNGPHOTOS"), "VGROUP": sGroup, "VPUBID": sPublicId,
            "VURL": image_url(sPublicId, sVersion, sFormat), "IWIDTH": int(vBody.get("width") or 0) or None,
            "IHEIGHT": int(vBody.get("height") or 0) or None, "NBYTES": int(vBody.get("bytes") or 0),
            "IGUESTID": vGuest["IGUESTID"] if vGuest else None, "VUPNAME": sName, "BHIDDEN": "N", "VDELKEY": _hash(sKey), "DCREATED": now_utc()}
    try:
        vDb[col("TXNGPHOTOS")].insert_one(vDoc)
    except DuplicateKeyError:   # balasan unggahan yang sama terkirim dua kali bersamaan
        return photo_res(vDb[col("TXNGPHOTOS")].find_one({"VPUBID": sPublicId}))
    return {**photo_res(vDoc), "DeleteKey": sKey}


def delete_own(vDb, iPhotoId: int, sKey: str) -> dict:
    """Tamu membatalkan fotonya sendiri (salah pilih) selama unggah masih dibuka."""
    _need_open(vDb)
    vDoc = vDb[col("TXNGPHOTOS")].find_one({"IGPHOTOID": iPhotoId})
    if not vDoc or not sKey or vDoc.get("VDELKEY") != _hash(sKey):
        raise not_found("Foto")
    destroy_image(vDoc["VPUBID"])
    vDb[col("TXNGPHOTOS")].delete_one({"IGPHOTOID": iPhotoId})
    return {"PhotoId": iPhotoId}


# =========================
# ADMIN
# =========================
def admin_album(vDb) -> dict:
    vCfg = load_config(vDb)
    aDocs = vDb[col("TXNGPHOTOS")].find({}).sort("IGPHOTOID", -1)
    vCouples = couples_out(vDb)
    # Data kartu QR meja (foto berdua + nama + tanggal)
    aCover = vCfg.get("ACOVERURLS") or []
    vCard = {"Bride": vCouples["BRIDE"].get("NickName", ""), "Groom": vCouples["GROOM"].get("NickName", ""),
             "Photo": vCfg.get("VPOSTERPHOTO") or (aCover[0] if aCover else ""), "Hashtag": vCfg.get("VHASHTAG", ""),
             "EventDate": _event_date(vCfg)}
    return {"Album": album_config(vCfg), "Domain": vCfg.get("VDOMAIN", ""), "Card": vCard, "Photos": [photo_res(v, True) for v in aDocs]}


def set_hidden(vDb, vUser: dict, iPhotoId: int, bHidden: bool) -> dict:
    if not vDb[col("TXNGPHOTOS")].update_one({"IGPHOTOID": iPhotoId}, {"$set": {"BHIDDEN": "Y" if bHidden else "N"}}).matched_count:
        raise not_found("Foto")
    write_audit(vDb, vUser["IUSERID"], "HIDE" if bHidden else "SHOW", "TXNGPHOTOS", iPhotoId)
    return admin_album(vDb)


def delete_photo(vDb, vUser: dict, iPhotoId: int) -> dict:
    vDoc = vDb[col("TXNGPHOTOS")].find_one({"IGPHOTOID": iPhotoId})
    if not vDoc:
        raise not_found("Foto")
    if vDoc.get("BHIDDEN") != "Y":
        raise bad("Sembunyikan foto dulu sebelum dihapus permanen")
    bCloud = destroy_image(vDoc["VPUBID"])
    vDb[col("TXNGPHOTOS")].delete_one({"IGPHOTOID": iPhotoId})
    write_audit(vDb, vUser["IUSERID"], "DELETE", "TXNGPHOTOS", iPhotoId, {"publicId": vDoc["VPUBID"], "cloud": bCloud})
    return admin_album(vDb)


def purge(vDb, vUser: dict) -> dict:
    """Kosongkan album di Cloudinary + database (setelah foto diarsipkan ke Google Drive). Kuota kembali untuk undangan."""
    vCfg = load_config(vDb)
    if vCfg.get("BALBUMUP") == "Y" or vCfg.get("BALBUMVIEW") == "Y":
        raise bad("Tutup unggah foto dan sembunyikan album di aplikasi dulu")
    nCloud = sum(purge_prefix(album_folder(g)) for g in aGROUPS)
    nDb = vDb[col("TXNGPHOTOS")].delete_many({}).deleted_count
    write_audit(vDb, vUser["IUSERID"], "PURGE", "TXNGPHOTOS", 0, {"cloud": nCloud, "db": nDb})
    return {**admin_album(vDb), "Purged": {"Cloud": nCloud, "Db": nDb}}
