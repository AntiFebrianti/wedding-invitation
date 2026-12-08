# =========================
# LAYANAN UCAPAN (MYWUDINV007): moderasi ucapan & doa dari tamu
# - Satu ucapan per tamu (perorangan) / per pengisi (grup): ucapan baru MENGGANTI ucapan lama (save_own_wish)
# - Label Hadir/Tidak Hadir selalu mengikuti konfirmasi terakhir, bukan saat ucapan ditulis
# =========================
from core.audit import write_audit
from core.database import col
from core.errors import bad, not_found
from core.sequence import next_seq
from core.timeutil import iso, now_utc


def wish_res(vWish: dict, sStatus: str | None) -> dict:
    return {"WishId": vWish["IWISHID"], "GuestId": vWish.get("IGUESTID"), "Name": vWish.get("VWISHNM", ""),
            "Text": vWish.get("VWISHTXT", ""), "Hidden": vWish.get("BHIDDEN") == "Y",
            "CreatedAt": iso(vWish.get("DUPDATED") or vWish.get("DCREATED")), "RsvpStatus": sStatus}


def _owner_key(vWish: dict) -> tuple:
    return ("R", vWish["IGRSVPID"]) if vWish.get("IGRSVPID") else ("G", vWish.get("IGUESTID") or vWish["IWISHID"])


def list_wishes(vDb, bIncludeHidden: bool) -> list[dict]:
    vQuery = {} if bIncludeHidden else {"BHIDDEN": {"$ne": "Y"}}
    aWishes = sorted(vDb[col("TXNWISHES")].find(vQuery), key=lambda v: v.get("DUPDATED") or v.get("DCREATED"), reverse=True)
    # Data lama bisa berisi beberapa ucapan dari tamu yang sama: undangan hanya menampilkan yang terbaru
    if not bIncludeHidden:
        vSeen, aUnique = set(), []
        for v in aWishes:
            if _owner_key(v) not in vSeen:
                vSeen.add(_owner_key(v))
                aUnique.append(v)
        aWishes = aUnique
    aGuestIds = list({v.get("IGUESTID") for v in aWishes if v.get("IGUESTID")})
    aRespIds = list({v.get("IGRSVPID") for v in aWishes if v.get("IGRSVPID")})
    vGuest = {v["IGUESTID"]: v.get("VRSVPSTAT") for v in vDb[col("MSTGUESTS")].find({"IGUESTID": {"$in": aGuestIds}}, {"IGUESTID": 1, "VRSVPSTAT": 1})}
    vResp = {v["IGRSVPID"]: v.get("VRSVPSTAT") for v in vDb[col("TXNGRSVPS")].find({"IGRSVPID": {"$in": aRespIds}}, {"IGRSVPID": 1, "VRSVPSTAT": 1})}
    return [wish_res(v, vResp.get(v["IGRSVPID"]) if v.get("IGRSVPID") else vGuest.get(v.get("IGUESTID"))) for v in aWishes]


def own_wish(vDb, iGuestId: int, iRespId: int | None = None) -> dict | None:
    """Ucapan terbaru milik tamu (perorangan) atau pengisi grup."""
    vQuery = {"IGRSVPID": iRespId} if iRespId else {"IGUESTID": iGuestId, "IGRSVPID": {"$exists": False}}
    aOwn = sorted(vDb[col("TXNWISHES")].find(vQuery), key=lambda v: v.get("DUPDATED") or v.get("DCREATED"), reverse=True)
    return aOwn[0] if aOwn else None


def save_own_wish(vDb, iGuestId: int, sName: str, sText: str, iRespId: int | None = None) -> None:
    """Tulis/ganti ucapan milik tamu. Teks kosong = hapus ucapannya. Ucapan yang disembunyikan admin tetap tersembunyi."""
    vQuery = {"IGRSVPID": iRespId} if iRespId else {"IGUESTID": iGuestId, "IGRSVPID": {"$exists": False}}
    vCur = own_wish(vDb, iGuestId, iRespId)
    if not sText:
        if vCur:
            vDb[col("TXNWISHES")].delete_many(vQuery)
        return
    if vCur:
        vDb[col("TXNWISHES")].update_one({"IWISHID": vCur["IWISHID"]}, {"$set": {"VWISHTXT": sText, "VWISHNM": sName, "DUPDATED": now_utc()}})
        vDb[col("TXNWISHES")].delete_many({**vQuery, "IWISHID": {"$ne": vCur["IWISHID"]}})   # rapikan duplikat lama
        return
    vDoc = {"IWISHID": next_seq(vDb, "SE_TXNWISHES"), "IGUESTID": iGuestId, "VWISHNM": sName, "VWISHTXT": sText,
            "BHIDDEN": "N", "DCREATED": now_utc()}
    if iRespId:
        vDoc["IGRSVPID"] = iRespId
    vDb[col("TXNWISHES")].insert_one(vDoc)


def set_hidden(vDb, vUser: dict, iWishId: int, bHidden: bool) -> list[dict]:
    if not vDb[col("TXNWISHES")].update_one({"IWISHID": iWishId}, {"$set": {"BHIDDEN": "Y" if bHidden else "N"}}).matched_count:
        raise not_found("Ucapan")
    write_audit(vDb, vUser["IUSERID"], "HIDE" if bHidden else "SHOW", "TXNWISHES", iWishId)
    return list_wishes(vDb, True)


def delete_wish(vDb, vUser: dict, iWishId: int) -> list[dict]:
    vWish = vDb[col("TXNWISHES")].find_one({"IWISHID": iWishId})
    if not vWish:
        raise not_found("Ucapan")
    if vWish.get("BHIDDEN") != "Y":
        raise bad("Sembunyikan ucapan dulu sebelum dihapus permanen")
    vDb[col("TXNWISHES")].delete_one({"IWISHID": iWishId})
    write_audit(vDb, vUser["IUSERID"], "DELETE", "TXNWISHES", iWishId, {"text": vWish.get("VWISHTXT")})
    return list_wishes(vDb, True)
