# =========================
# LAYANAN UNDANGAN TAMU (publik, tanpa login) - /inv/:token
# - Hanya data tamu pemilik token (tamu lain tidak pernah dikirim)
# - Tamu Muslim: ayat + hadits; Non-Muslim: kutipan
# - Pertama kali dibuka -> DINVOPEN dicatat (kecuali pratinjau admin)
# - Tamu GROUP: RSVP per anggota grup (services/guest/guest_group.py)
# =========================
from core.database import col
from core.errors import AppError, bad, not_found
from core.mapper import to_res
from core.timeutil import now_utc
from services.album.album_service import drive_info, group_of_guest
from services.content import content_defaults as dft
from services.content.content_service import couples_out, load_config
from services.gift.gift_service import accounts_out, addresses_out
from services.guest.guest_group import check_pax, group_stats, my_response, save_response
from services.guest.guest_service import full_name, is_group
from services.story.story_service import photos_out, stories_out
from services.wish.wish_service import list_wishes, own_wish, save_own_wish


aPUBLIC_CONFIG = [
    ("hashtag", "VHASHTAG", "s"), ("eventDate", "DEVENTDT", "d"),
    ("akadStart", "VAKADSTART", "s"), ("akadEnd", "VAKADEND", "s"),
    ("resepStart", "VRESEPSTART", "s"), ("resepEnd", "VRESEPEND", "s"),
    ("venueName", "VVENUENM", "s"), ("venueAddr", "VVENUEADDR", "s"),
    ("mapsUrl", "VMAPSURL", "s"), ("liveUrl", "VLIVEURL", "s"),
    ("coverUrls", "ACOVERURLS", "a"), ("bgUrls", "ABGURLS", "a"), ("musicVol", "NMUSICVOL", "i"),
    ("animMode", "VANIMMODE", "s"), ("glassMode", "VGLASSMODE", "s"), ("archived", "BARCHIVED", "b"),
    ("roomMode", "BROOMMODE", "b"), ("theme", "VTHEME", "s"),
    ("albumUpload", "BALBUMUP", "b"), ("albumView", "BALBUMVIEW", "b"),   # tombol Drive per tamu: Guest.AlbumDrive
]


def _find_guest(vDb, sToken: str) -> dict:
    sToken = (sToken or "").strip().lower()
    if not sToken or len(sToken) > 20:
        raise not_found("Undangan")
    vGuest = vDb[col("MSTGUESTS")].find_one({"VTOKEN": sToken, "BACTIVE": "Y"})
    if not vGuest:
        raise not_found("Undangan")
    return vGuest


def _verse(vCfg: dict) -> dict:
    if vCfg.get("VVERSEKEY") == "custom":
        return {"Arab": vCfg.get("VVERSEARB", ""), "Arti": vCfg.get("VVERSEART", ""), "Ref": vCfg.get("VVERSEREF", "")}
    v = dft.vVERSES.get(vCfg.get("VVERSEKEY")) or dft.vVERSES[dft.sDEFAULT_VERSE]
    return {"Arab": v["arab"], "Arti": v["arti"], "Ref": v["ref"]}


def _hadith(vCfg: dict) -> dict | None:
    if vCfg.get("BHADITHON") != "Y":
        return None
    if vCfg.get("VHADITHKEY") == "custom":
        vOut = {"Arab": vCfg.get("VHADITHARB", ""), "Arti": vCfg.get("VHADITHART", ""), "Ref": vCfg.get("VHADITHREF", "")}
        return vOut if (vOut["Arab"] or vOut["Arti"]) else None
    v = dft.vHADITHS.get(vCfg.get("VHADITHKEY")) or dft.vHADITHS["h1"]
    return {"Arab": v["arab"], "Arti": v["arti"], "Ref": v["ref"]}


def _quote(vCfg: dict) -> str:
    if vCfg.get("VQUOTEKEY") == "custom":
        return vCfg.get("VQUOTETXT", "")
    return dft.vQUOTES.get(vCfg.get("VQUOTEKEY")) or dft.vQUOTES["q1"]


def _guest_public(vDb, vGuest: dict, sRespKey: str = "") -> dict:
    vOut = {"FullName": full_name(vGuest), "Vip": vGuest.get("BVIP") == "Y", "Religion": vGuest.get("VRELIGION", "MUSLIM"),
            "MaxPax": vGuest.get("IMAXPAX", 1), "RsvpStatus": vGuest.get("VRSVPSTAT"), "RsvpPax": vGuest.get("IRSVPPAX") or 0,
            "IsGroup": is_group(vGuest), "AlbumGroup": group_of_guest(vDb, vGuest)}
    vOut["AlbumDrive"] = drive_info(load_config(vDb), vOut["AlbumGroup"])   # hanya folder kelompok tamu ini
    if vOut["IsGroup"]:
        vStat = group_stats(vDb, [vGuest["IGUESTID"]])[vGuest["IGUESTID"]]
        vMine = my_response(vDb, vGuest, sRespKey)
        vOut.update({"RsvpStatus": None, "RsvpPax": 0, "RespCount": vStat["RespCount"], "RespAttend": vStat["RespAttend"],
                     "MaxResp": vGuest.get("IMAXRESP") or 50, "MyResponse": vMine})
        vWish = own_wish(vDb, vGuest["IGUESTID"], vMine["RespId"]) if vMine else None
    else:
        vWish = own_wish(vDb, vGuest["IGUESTID"])
    vOut["MyWish"] = (vWish or {}).get("VWISHTXT", "")   # ucapan sendiri, untuk diisi ulang saat "Ubah konfirmasi"
    return vOut


def _public_wishes(vDb) -> list[dict]:
    # Tamu lain hanya melihat nama di undangan, teks, waktu, dan status hadir (tanpa nomor/ID)
    return [{"WishId": v["WishId"], "Name": v["Name"], "Text": v["Text"], "CreatedAt": v["CreatedAt"], "RsvpStatus": v["RsvpStatus"]}
            for v in list_wishes(vDb, False)]


def _music(vDb, iMusicId) -> dict | None:
    """Lagu aktif + bagian yang diputar; None bila belum dipilih / file kosong."""
    if not iMusicId:
        return None
    vDoc = vDb[col("MSTMUSICS")].find_one({"IMUSICID": iMusicId, "BACTIVE": "Y"})
    if not vDoc or not vDoc.get("VAUDIOURL"):
        return None
    return {"Title": vDoc.get("VTITLE", ""), "Url": vDoc["VAUDIOURL"], "StartSec": vDoc.get("NSTARTSEC") or 0, "EndSec": vDoc.get("NENDSEC")}


def get_invitation(vDb, sToken: str, bPreview: bool, sRespKey: str = "") -> dict:
    vGuest = _find_guest(vDb, sToken)
    if not bPreview and not vGuest.get("DINVOPEN"):
        vDb[col("MSTGUESTS")].update_one({"IGUESTID": vGuest["IGUESTID"], "DINVOPEN": None}, {"$set": {"DINVOPEN": now_utc()}})

    vCfg = load_config(vDb)
    bMuslim = vGuest.get("VRELIGION", "MUSLIM") == "MUSLIM"

    return {
        "Guest": _guest_public(vDb, vGuest, sRespKey),
        "Config": to_res(vCfg, aPUBLIC_CONFIG),
        "Couples": couples_out(vDb),
        "Verse": _verse(vCfg) if bMuslim else None,
        "Quote": None if bMuslim else _quote(vCfg),
        "Hadith": _hadith(vCfg) if bMuslim else None,
        "Music": _music(vDb, vCfg.get("IMUSICID")),
        "RoomMusic": _music(vDb, vCfg.get("IROOMMUSICID")) if vCfg.get("BROOMMODE") == "Y" else None,
        "Stories": stories_out(vDb),
        "Photos": photos_out(vDb),
        "Gifts": {"Accounts": accounts_out(vDb), "Addresses": addresses_out(vDb)},
        "Wishes": _public_wishes(vDb),
    }


def submit_rsvp(vDb, sToken: str, vBody: dict) -> dict:
    vGuest = _find_guest(vDb, sToken)
    if load_config(vDb).get("BARCHIVED") == "Y":
        raise AppError(403, "Konfirmasi kehadiran sudah ditutup")
    sStatus = str(vBody.get("status") or "").upper()
    if sStatus not in ("HADIR", "TIDAK_HADIR"):
        raise bad("Status harus HADIR atau TIDAK_HADIR")
    nPax = int(vBody.get("pax") or 0) if sStatus == "HADIR" else 0
    check_pax(sStatus, nPax)
    sWish = str(vBody.get("wish") or "").strip()
    if len(sWish) > 400:
        raise bad("Ucapan maksimal 400 karakter")
    if is_group(vGuest):
        return _submit_group(vDb, vGuest, sStatus, int(vBody.get("pax") or 0), sWish, vBody)

    dNow = now_utc()
    vDb[col("MSTGUESTS")].update_one({"IGUESTID": vGuest["IGUESTID"]},
                                     {"$set": {"VRSVPSTAT": sStatus, "IRSVPPAX": nPax, "DRSVPDT": dNow}})
    save_own_wish(vDb, vGuest["IGUESTID"], full_name(vGuest), sWish)
    vGuest = vDb[col("MSTGUESTS")].find_one({"IGUESTID": vGuest["IGUESTID"]})
    return {"Guest": _guest_public(vDb, vGuest), "Wishes": _public_wishes(vDb)}


def _submit_group(vDb, vGuest: dict, sStatus: str, nPax: int, sWish: str, vBody: dict) -> dict:
    """Isian anggota grup: nama pengisi wajib; satu ucapan per pengisi (ganti jika diubah)."""
    vResp = save_response(vDb, vGuest, str(vBody.get("name") or ""), sStatus, nPax, str(vBody.get("respKey") or ""))
    save_own_wish(vDb, vGuest["IGUESTID"], vResp["Name"], sWish, vResp["RespId"])
    return {"Guest": _guest_public(vDb, vGuest, vResp["Key"]), "Wishes": _public_wishes(vDb)}
