# =========================
# LAYANAN SISTEM (MYWUDINV008): kategori tamu, nomor WA pengirim, admin & password
# Kategori/pengirim yang sudah dipakai tamu tidak dihapus permanen, cukup BACTIVE = "N".
# =========================
import re

from core.audit import write_audit
from core.database import col
from core.errors import AppError, bad, not_found
from core.security import check_password_policy, hash_secret, verify_secret
from core.sequence import next_seq
from core.timeutil import iso, now_utc

aSIDES = ("BRIDE", "GROOM")


def norm_phone(sValue) -> str:
    """08xx / +628xx / 8xx -> 628xx (format wa.me)."""
    sDigits = re.sub(r"\D", "", str(sValue or ""))
    if sDigits.startswith("0"):
        sDigits = "62" + sDigits[1:]
    elif sDigits.startswith("8"):
        sDigits = "62" + sDigits
    return sDigits


def valid_phone(sDigits: str) -> bool:
    return sDigits.startswith("62") and 10 <= len(sDigits) <= 15


# =========================
# KATEGORI
# =========================
def categories_out(vDb) -> list[dict]:
    aOut = []
    for v in vDb[col("MSTCATEGRS")].find({"BACTIVE": "Y"}).sort("ISORTNO", 1):
        aOut.append({"CategoryId": v["ICATID"], "Name": v["VCATNM"], "SortNo": v.get("ISORTNO", 0),
                     "GuestCount": vDb[col("MSTGUESTS")].count_documents({"ICATID": v["ICATID"], "BACTIVE": "Y"})})
    return aOut


def save_category(vDb, vUser: dict, iCatId: int | None, sName: str) -> list[dict]:
    sName = (sName or "").strip()
    if not sName or len(sName) > 40:
        raise bad("Nama kategori wajib diisi (maks. 40 karakter)")
    vDup = vDb[col("MSTCATEGRS")].find_one({"VCATNM": {"$regex": f"^{re.escape(sName)}$", "$options": "i"}, "BACTIVE": "Y"})
    if vDup and vDup["ICATID"] != iCatId:
        raise AppError(409, "Kategori sudah ada")
    if iCatId:
        if not vDb[col("MSTCATEGRS")].update_one({"ICATID": iCatId}, {"$set": {"VCATNM": sName}}).matched_count:
            raise not_found("Kategori")
    else:
        iCatId = next_seq(vDb, "SE_MSTCATEGRS")
        nSort = vDb[col("MSTCATEGRS")].count_documents({}) + 1
        vDb[col("MSTCATEGRS")].insert_one({"ICATID": iCatId, "VCATNM": sName, "ISORTNO": nSort, "BACTIVE": "Y"})
    write_audit(vDb, vUser["IUSERID"], "SAVE", "MSTCATEGRS", iCatId, {"name": sName})
    return categories_out(vDb)


def delete_category(vDb, vUser: dict, iCatId: int) -> list[dict]:
    if vDb[col("MSTGUESTS")].count_documents({"ICATID": iCatId, "BACTIVE": "Y"}):
        raise bad("Kategori masih dipakai tamu; pindahkan tamunya dulu")
    if not vDb[col("MSTCATEGRS")].update_one({"ICATID": iCatId}, {"$set": {"BACTIVE": "N"}}).matched_count:
        raise not_found("Kategori")
    write_audit(vDb, vUser["IUSERID"], "DELETE", "MSTCATEGRS", iCatId)
    return categories_out(vDb)


# =========================
# NOMOR WA PENGIRIM
# =========================
def senders_out(vDb) -> list[dict]:
    return [{"SenderId": v["ISENDERID"], "Label": v["VLABEL"], "Side": v["VSIDE"], "WaNo": v["VWANO"]}
            for v in vDb[col("MSTSENDERS")].find({"BACTIVE": "Y"}).sort("ISENDERID", 1)]


def save_sender(vDb, vUser: dict, iSenderId: int | None, vBody: dict) -> list[dict]:
    sLabel = str(vBody.get("label") or "").strip()
    sSide = str(vBody.get("side") or "").upper()
    sWa = norm_phone(vBody.get("waNo"))
    if not sLabel:
        raise bad("Label pengirim wajib diisi")
    if sSide not in aSIDES:
        raise bad("Pihak harus BRIDE atau GROOM")
    if not valid_phone(sWa):
        raise bad("Nomor WA tidak valid")
    vSet = {"VLABEL": sLabel, "VSIDE": sSide, "VWANO": sWa}
    if iSenderId:
        if not vDb[col("MSTSENDERS")].update_one({"ISENDERID": iSenderId}, {"$set": vSet}).matched_count:
            raise not_found("Pengirim")
    else:
        iSenderId = next_seq(vDb, "SE_MSTSENDERS")
        vDb[col("MSTSENDERS")].insert_one({"ISENDERID": iSenderId, **vSet, "BACTIVE": "Y"})
    write_audit(vDb, vUser["IUSERID"], "SAVE", "MSTSENDERS", iSenderId, vSet)
    return senders_out(vDb)


def delete_sender(vDb, vUser: dict, iSenderId: int) -> list[dict]:
    if not vDb[col("MSTSENDERS")].update_one({"ISENDERID": iSenderId}, {"$set": {"BACTIVE": "N"}}).matched_count:
        raise not_found("Pengirim")
    write_audit(vDb, vUser["IUSERID"], "DELETE", "MSTSENDERS", iSenderId)
    return senders_out(vDb)


# =========================
# ADMIN
# =========================
def users_out(vDb) -> list[dict]:
    return [{"UserId": v["IUSERID"], "Username": v["VUSERNAME"], "DisplayName": v.get("VDISPNAME", ""),
             "LastActive": iso(v.get("DLASTACTV"))}
            for v in vDb[col("MSTUSERS")].find({"BACTIVE": "Y"}).sort("IUSERID", 1)]


def change_password(vDb, vUser: dict, sOld: str, sNew: str) -> None:
    if not verify_secret(sOld or "", vUser.get("VPASSHASH")):
        raise bad("Password lama salah")
    aErr = check_password_policy(sNew or "")
    if aErr:
        raise bad(aErr[0])
    if sOld == sNew:
        raise bad("Password baru harus berbeda")
    # Sesi di perangkat lain dicabut: kalau password bocor, perangkat penyusup ikut keluar
    aKeep = [vUser["_sJti"]] if vUser.get("_sJti") else []
    vDb[col("MSTUSERS")].update_one({"IUSERID": vUser["IUSERID"]},
                                    {"$set": {"VPASSHASH": hash_secret(sNew), "DPWCHANGED": now_utc(), "AACTIVEJTI": aKeep}})
    write_audit(vDb, vUser["IUSERID"], "CHANGE_PASSWORD", "MSTUSERS", vUser["IUSERID"])


def settings_out(vDb) -> dict:
    return {"Categories": categories_out(vDb), "Senders": senders_out(vDb), "Users": users_out(vDb)}
