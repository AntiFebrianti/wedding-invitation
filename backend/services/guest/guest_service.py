# =========================
# LAYANAN TAMU (MYWUDINV002)
# - Satu tamu = satu link pribadi (VTOKEN) dan satu nomor WA (VWANO unik di antara tamu aktif)
# - Undangan cetak: BPRINT (ikut dicetak), VPOSTERLANG (EN=WANTED / ID=UNDANGAN), DPRINTED (sudah dicetak)
#   Tamu perorangan TANPA nomor WA = tamu cetak (BPRINT dipaksa Y); tidak masuk antrean WhatsApp
# - Tipe GROUP (grup WhatsApp): tanpa nomor WA; tiap anggota mengisi RSVP sendiri (lihat guest_group.py)
#   IMAXRESP = kuota konfirmasi per grup (mencegah link disebar ke luar grup)
#   NESTPAX  = perkiraan orang yang hadir dari grup (rekap catering & souvenir)
# - Jumlah yang hadir diisi sendiri oleh tamu (tidak dibatasi per tamu, hanya batas wajar 20 per isian).
#   IMAXPAX hanya perkiraan awal dari jenis pendamping (pilihan awal di form RSVP)
# - Hapus = BACTIVE "N" (ucapan tamu tetap tersimpan)
# =========================
from core.audit import write_audit
from core.database import col
from core.errors import AppError, bad, not_found
from core.security import new_guest_token
from core.sequence import next_seq
from core.timeutil import iso, now_utc
from services.guest.guest_group import group_stats
from services.settings.settings_service import norm_phone, valid_phone

aSIDES = ("BRIDE", "GROOM")
aRELIGIONS = ("MUSLIM", "NONMUSLIM")
aCOMPANIONS = ("PARTNER", "FAMILY", "NONE")
vDEFAULT_PAX = {"PARTNER": 2, "FAMILY": 4, "NONE": 1}
vCOMPANION_TEXT = {"PARTNER": "Partner", "FAMILY": "Keluarga", "NONE": ""}
aTYPES = ("PERSON", "GROUP")
nMAX_RESP = 300


def is_group(vGuest: dict) -> bool:
    return vGuest.get("VGUESTTYPE") == "GROUP"


def full_name(vGuest: dict) -> str:
    sBase = (vGuest.get("VDISPNAME") or vGuest.get("VCONTACTNM") or "").strip() or "Tamu Undangan"
    if is_group(vGuest):
        return sBase
    sComp = vCOMPANION_TEXT.get(vGuest.get("VCOMPANION") or "NONE", "")
    return f"{sBase} & {sComp}" if sComp else sBase


def guest_res(vGuest: dict, vStats: dict | None = None) -> dict:
    vGroup = (vStats or {}).get(vGuest["IGUESTID"]) or {"RespCount": 0, "RespAttend": 0, "RespDecline": 0, "RespPax": 0}
    return {
        "GuestId": vGuest["IGUESTID"], "Token": vGuest["VTOKEN"],
        "GuestType": vGuest.get("VGUESTTYPE") or "PERSON", "MaxResp": vGuest.get("IMAXRESP") or 0, "EstPax": vGuest.get("NESTPAX") or 0,
        **({"Group": vGroup} if is_group(vGuest) else {}),
        "ContactName": vGuest.get("VCONTACTNM", ""), "DisplayName": vGuest.get("VDISPNAME", ""),
        "FullName": full_name(vGuest), "Companion": vGuest.get("VCOMPANION", "NONE"), "MaxPax": vGuest.get("IMAXPAX", 1),
        "WaNo": vGuest.get("VWANO", ""), "CategoryId": vGuest.get("ICATID"), "Side": vGuest.get("VSIDE"),
        "Religion": vGuest.get("VRELIGION", "MUSLIM"), "Vip": vGuest.get("BVIP") == "Y",
        "WaStatus": vGuest.get("VWASTAT", "PENDING"), "WaOpenedAt": iso(vGuest.get("DWAOPEN")),
        "WaSentAt": iso(vGuest.get("DWASENT")), "SenderId": vGuest.get("ISENDERID"),
        "RsvpStatus": vGuest.get("VRSVPSTAT"), "RsvpPax": vGuest.get("IRSVPPAX") or 0, "RsvpAt": iso(vGuest.get("DRSVPDT")),
        "InvOpenedAt": iso(vGuest.get("DINVOPEN")),
        "Print": vGuest.get("BPRINT") == "Y", "PosterLang": vGuest.get("VPOSTERLANG") or "EN",
        "PrintedAt": iso(vGuest.get("DPRINTED")),
    }


def list_guests(vDb) -> list[dict]:
    aGuests = list(vDb[col("MSTGUESTS")].find({"BACTIVE": "Y"}).sort("IGUESTID", 1))
    vStats = group_stats(vDb, [v["IGUESTID"] for v in aGuests if is_group(v)])
    return [guest_res(v, vStats) for v in aGuests]


def one_guest(vDb, iGuestId: int) -> dict:
    vGuest = vDb[col("MSTGUESTS")].find_one({"IGUESTID": iGuestId})
    return guest_res(vGuest, group_stats(vDb, [iGuestId]) if is_group(vGuest) else None)


def _active_cat_ids(vDb) -> set[int]:
    return {v["ICATID"] for v in vDb[col("MSTCATEGRS")].find({"BACTIVE": "Y"}, {"ICATID": 1})}


aPOSTER_LANGS = ("EN", "ID")


def _print_fields(vBody: dict, bForce: bool = False) -> dict:
    sLang = str(vBody.get("posterLang") or "EN").upper()
    if sLang not in aPOSTER_LANGS:
        raise bad("Bahasa poster harus EN atau ID")
    return {"BPRINT": "Y" if (bForce or vBody.get("print")) else "N", "VPOSTERLANG": sLang}


def clean_guest(vDb, vBody: dict, iSelfId: int | None = None, bNeedWa: bool = False) -> dict:
    """Validasi input tamu -> field database. Impor massal memanggil dengan bNeedWa=True (nomor wajib)."""
    sType = str(vBody.get("guestType") or "PERSON").upper()
    if sType not in aTYPES:
        raise bad("Tipe tamu harus PERSON atau GROUP")
    if sType == "GROUP":
        return {**_clean_group(vDb, vBody), **_print_fields(vBody)}
    sContact = str(vBody.get("contactName") or "").strip()
    sDisplay = str(vBody.get("displayName") or "").strip()
    sWa = norm_phone(vBody.get("waNo"))
    sComp = str(vBody.get("companion") or "NONE").upper()
    sSide = str(vBody.get("side") or "").upper()
    sRel = str(vBody.get("religion") or "MUSLIM").upper().replace("-", "").replace(" ", "")
    if not sContact:
        raise bad("Nama kontak wajib diisi")
    if len(sContact) > 80 or len(sDisplay) > 80:
        raise bad("Nama maksimal 80 karakter")
    bNoWa = not str(vBody.get("waNo") or "").strip() and not bNeedWa   # kosong = tamu undangan cetak
    if not bNoWa and not valid_phone(sWa):
        raise bad("Nomor WhatsApp tidak valid")
    if sComp not in aCOMPANIONS:
        raise bad("Pendamping harus PARTNER, FAMILY, atau NONE")
    if sSide not in aSIDES:
        raise bad("Pihak harus BRIDE atau GROOM")
    if sRel not in aRELIGIONS:
        raise bad("Agama harus MUSLIM atau NONMUSLIM")
    iCat = vBody.get("categoryId")
    if iCat is None or int(iCat) not in _active_cat_ids(vDb):
        raise bad("Kategori tidak dikenal")
    nPax = vDEFAULT_PAX[sComp]
    if not bNoWa:
        vDup = vDb[col("MSTGUESTS")].find_one({"VWANO": sWa, "BACTIVE": "Y"}, {"IGUESTID": 1, "VCONTACTNM": 1})
        if vDup and vDup["IGUESTID"] != iSelfId:
            raise AppError(409, f"Nomor WA sudah dipakai tamu {vDup.get('VCONTACTNM', '')}")
    return {"VGUESTTYPE": "PERSON", "VCONTACTNM": sContact, "VDISPNAME": sDisplay, **({} if bNoWa else {"VWANO": sWa}),
            "VCOMPANION": sComp, "IMAXPAX": nPax, "ICATID": int(iCat), "VSIDE": sSide, "VRELIGION": sRel,
            "BVIP": "Y" if vBody.get("vip") else "N", **_print_fields(vBody, bForce=bNoWa)}


def _clean_group(vDb, vBody: dict) -> dict:
    """Grup WhatsApp: nama grup, nama di undangan, batas orang per pengisi & jumlah pengisi. Tanpa nomor WA."""
    sName = str(vBody.get("contactName") or "").strip()
    sDisplay = str(vBody.get("displayName") or "").strip()
    sSide = str(vBody.get("side") or "").upper()
    sRel = str(vBody.get("religion") or "MUSLIM").upper().replace("-", "").replace(" ", "")
    if not sName:
        raise bad("Nama grup wajib diisi")
    if len(sName) > 80 or len(sDisplay) > 80:
        raise bad("Nama maksimal 80 karakter")
    if sSide not in aSIDES:
        raise bad("Pihak harus BRIDE atau GROOM")
    if sRel not in aRELIGIONS:
        raise bad("Agama harus MUSLIM atau NONMUSLIM")
    iCat = vBody.get("categoryId")
    if iCat is None or int(iCat) not in _active_cat_ids(vDb):
        raise bad("Kategori tidak dikenal")
    nResp = int(vBody.get("maxResp") or 50)
    if not 1 <= nResp <= nMAX_RESP:
        raise bad(f"Kuota konfirmasi harus 1-{nMAX_RESP}")
    nEst = int(vBody.get("estPax") or 0)   # 0 / kosong = selalu ikut asumsi grup default (tidak disimpan)
    if nEst and not 1 <= nEst <= 500:
        raise bad("Perkiraan yang hadir harus 1-500 orang")
    return {"VGUESTTYPE": "GROUP", "VCONTACTNM": sName, "VDISPNAME": sDisplay, "VCOMPANION": "NONE", "IMAXPAX": 1,
            "IMAXRESP": nResp, **({"NESTPAX": nEst} if nEst else {}), "ICATID": int(iCat), "VSIDE": sSide, "VRELIGION": sRel, "BVIP": "Y" if vBody.get("vip") else "N"}


def _unique_token(vDb) -> str:
    for _ in range(10):
        sToken = new_guest_token()
        if not vDb[col("MSTGUESTS")].find_one({"VTOKEN": sToken}, {"_id": 1}):
            return sToken
    raise AppError(500, "Gagal membuat token unik, coba lagi")


def insert_guest(vDb, vFields: dict) -> int:
    iId = next_seq(vDb, "SE_MSTGUESTS")
    vDb[col("MSTGUESTS")].insert_one({
        "IGUESTID": iId, "VTOKEN": _unique_token(vDb), **vFields,
        "VWASTAT": "PENDING", "DWAOPEN": None, "DWASENT": None, "ISENDERID": None,
        "VRSVPSTAT": None, "IRSVPPAX": 0, "DRSVPDT": None, "DINVOPEN": None,
        "BACTIVE": "Y", "DCREATED": now_utc(),
    })
    return iId


def create_guest(vDb, vUser: dict, vBody: dict) -> dict:
    iId = insert_guest(vDb, clean_guest(vDb, vBody))
    write_audit(vDb, vUser["IUSERID"], "CREATE", "MSTGUESTS", iId)
    return one_guest(vDb, iId)


def update_guest(vDb, vUser: dict, iGuestId: int, vBody: dict) -> dict:
    vCur = vDb[col("MSTGUESTS")].find_one({"IGUESTID": iGuestId, "BACTIVE": "Y"})
    if not vCur:
        raise not_found("Tamu")
    vSet = clean_guest(vDb, vBody, iGuestId)
    # Grup tidak punya nomor WA (field dihapus agar index unik nomor tidak bentrok)
    if vSet["VGUESTTYPE"] == "GROUP":
        vUnset = {"VWANO": ""} if "NESTPAX" in vSet else {"VWANO": "", "NESTPAX": ""}   # perkiraan dikosongkan = ikut default
    else:
        vUnset = {"IMAXRESP": "", "NESTPAX": "", **({} if "VWANO" in vSet else {"VWANO": ""})}   # tanpa WA = tamu cetak
    vOps = {"$set": vSet, "$unset": vUnset}
    vDb[col("MSTGUESTS")].update_one({"IGUESTID": iGuestId}, vOps)
    write_audit(vDb, vUser["IUSERID"], "UPDATE", "MSTGUESTS", iGuestId)
    return one_guest(vDb, iGuestId)


def mark_printed(vDb, vUser: dict, aIds: list[int], bPrinted: bool) -> int:
    """Tandai poster tamu sudah/belum dicetak (untuk rekap kertas & mencegah cetak ganda)."""
    if not aIds:
        raise bad("Pilih tamu")
    nDone = vDb[col("MSTGUESTS")].update_many({"IGUESTID": {"$in": aIds}, "BACTIVE": "Y"},
                                              {"$set": {"DPRINTED": now_utc() if bPrinted else None}}).modified_count
    write_audit(vDb, vUser["IUSERID"], "PRINTED" if bPrinted else "UNPRINTED", "MSTGUESTS", None, {"ids": aIds[:200]})
    return nDone


def set_poster_lang(vDb, vUser: dict, iGuestId: int, sLang: str) -> dict:
    sLang = (sLang or "").upper()
    if sLang not in aPOSTER_LANGS:
        raise bad("Bahasa poster harus EN atau ID")
    if not vDb[col("MSTGUESTS")].update_one({"IGUESTID": iGuestId, "BACTIVE": "Y"}, {"$set": {"VPOSTERLANG": sLang}}).matched_count:
        raise not_found("Tamu")
    return one_guest(vDb, iGuestId)


def delete_guests(vDb, vUser: dict, aIds: list[int]) -> int:
    if not aIds:
        raise bad("Pilih tamu yang akan dihapus")
    nDone = vDb[col("MSTGUESTS")].update_many({"IGUESTID": {"$in": aIds}, "BACTIVE": "Y"},
                                              {"$set": {"BACTIVE": "N", "DDELETED": now_utc()}}).modified_count
    write_audit(vDb, vUser["IUSERID"], "DELETE", "MSTGUESTS", None, {"ids": aIds})
    return nDone


def bulk_update(vDb, vUser: dict, aIds: list[int], vBody: dict) -> int:
    """Ubah massal: kategori / VIP / pihak / agama / pendamping / ikut dicetak / bahasa poster untuk tamu terpilih."""
    vSet = {}
    if "categoryId" in vBody:
        if int(vBody["categoryId"]) not in _active_cat_ids(vDb):
            raise bad("Kategori tidak dikenal")
        vSet["ICATID"] = int(vBody["categoryId"])
    if "vip" in vBody:
        vSet["BVIP"] = "Y" if vBody["vip"] else "N"
    if "side" in vBody:
        if str(vBody["side"]).upper() not in aSIDES:
            raise bad("Pihak harus BRIDE atau GROOM")
        vSet["VSIDE"] = str(vBody["side"]).upper()
    if "religion" in vBody:
        if str(vBody["religion"]).upper() not in aRELIGIONS:
            raise bad("Agama harus MUSLIM atau NONMUSLIM")
        vSet["VRELIGION"] = str(vBody["religion"]).upper()
    if "companion" in vBody:
        sComp = str(vBody["companion"]).upper()
        if sComp not in aCOMPANIONS:
            raise bad("Pendamping harus PARTNER, FAMILY, atau NONE")
        vSet["VCOMPANION"] = sComp
        vSet["IMAXPAX"] = vDEFAULT_PAX[sComp]   # perkiraan awal ikut jenis pendamping
    if "posterLang" in vBody:
        if str(vBody["posterLang"]).upper() not in aPOSTER_LANGS:
            raise bad("Bahasa poster harus EN atau ID")
        vSet["VPOSTERLANG"] = str(vBody["posterLang"]).upper()
    if "print" in vBody:
        vSet["BPRINT"] = "Y" if vBody["print"] else "N"
    if not aIds or not vSet:
        raise bad("Tidak ada perubahan")
    vQuery = {"IGUESTID": {"$in": aIds}, "BACTIVE": "Y"}
    if "VCOMPANION" in vSet:   # pendamping hanya untuk tamu perorangan
        vQuery["VGUESTTYPE"] = {"$ne": "GROUP"}
    nDone = vDb[col("MSTGUESTS")].update_many(vQuery, {"$set": vSet}).modified_count
    if vSet.get("BPRINT") == "N":   # tamu perorangan tanpa WA tetap harus dicetak
        vDb[col("MSTGUESTS")].update_many({**vQuery, "VGUESTTYPE": {"$ne": "GROUP"}, "VWANO": {"$exists": False}}, {"$set": {"BPRINT": "Y"}})
    write_audit(vDb, vUser["IUSERID"], "BULK_UPDATE", "MSTGUESTS", None, {"ids": aIds, "set": sorted(vSet)})
    return nDone
