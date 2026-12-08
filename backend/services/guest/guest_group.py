# =========================
# UNDANGAN GRUP WHATSAPP (tamu bertipe GROUP)
# - Satu link untuk satu grup; setiap anggota mengisi RSVP sendiri -> MYWUDINV_TXNGRSVPS
# - Isian bisa diubah oleh pengisi yang sama lewat VRESPKEY (disimpan di browser pengisi)
# - Kuota konfirmasi per grup = IMAXRESP; jumlah yang hadir diisi bebas oleh pengisi (batas wajar nRSVP_MAX_PAX)
# =========================
import secrets

from core.audit import write_audit
from core.database import col
from core.errors import AppError, bad, not_found
from core.sequence import next_seq
from core.timeutil import iso, now_utc

nRSVP_MAX_PAX = 20   # batas wajar per isian (mencegah salah ketik, mis. 200)


def check_pax(sStatus: str, nPax: int) -> None:
    if sStatus == "HADIR" and not 1 <= nPax <= nRSVP_MAX_PAX:
        raise bad(f"Jumlah yang hadir 1-{nRSVP_MAX_PAX} orang. Untuk rombongan lebih besar, mohon hubungi mempelai.")


def group_stats(vDb, aGuestIds: list[int]) -> dict:
    """{IGUESTID: {RespCount, RespAttend, RespDecline, RespPax}} untuk grup yang diminta."""
    vOut = {i: {"RespCount": 0, "RespAttend": 0, "RespDecline": 0, "RespPax": 0} for i in aGuestIds}
    if not aGuestIds:
        return vOut
    for v in vDb[col("TXNGRSVPS")].find({"IGUESTID": {"$in": aGuestIds}}, {"IGUESTID": 1, "VRSVPSTAT": 1, "IRSVPPAX": 1}):
        vS = vOut[v["IGUESTID"]]
        vS["RespCount"] += 1
        if v.get("VRSVPSTAT") == "HADIR":
            vS["RespAttend"] += 1
            vS["RespPax"] += v.get("IRSVPPAX") or 0
        else:
            vS["RespDecline"] += 1
    return vOut


def resp_res(v: dict, bWithKey: bool = False) -> dict:
    vOut = {"RespId": v["IGRSVPID"], "Name": v.get("VRESPNM", ""), "Status": v.get("VRSVPSTAT"),
            "Pax": v.get("IRSVPPAX") or 0, "At": iso(v.get("DUPDATED") or v.get("DCREATED"))}
    if bWithKey:
        vOut["Key"] = v.get("VRESPKEY")
    return vOut


def list_responses(vDb, iGuestId: int) -> list[dict]:
    return [resp_res(v) for v in vDb[col("TXNGRSVPS")].find({"IGUESTID": iGuestId}).sort("DCREATED", 1)]


def delete_response(vDb, vUser: dict, iRespId: int) -> list[dict]:
    vResp = vDb[col("TXNGRSVPS")].find_one({"IGRSVPID": iRespId})
    if not vResp:
        raise not_found("Konfirmasi")
    vDb[col("TXNGRSVPS")].delete_one({"IGRSVPID": iRespId})
    vDb[col("TXNWISHES")].delete_many({"IGRSVPID": iRespId})   # ucapan pengisi ikut terhapus
    write_audit(vDb, vUser["IUSERID"], "DELETE", "TXNGRSVPS", iRespId, {"name": vResp.get("VRESPNM")})
    return list_responses(vDb, vResp["IGUESTID"])


def my_response(vDb, vGuest: dict, sKey: str) -> dict | None:
    if not sKey:
        return None
    v = vDb[col("TXNGRSVPS")].find_one({"IGUESTID": vGuest["IGUESTID"], "VRESPKEY": sKey[:40]})
    return resp_res(v, True) if v else None


def save_response(vDb, vGuest: dict, sName: str, sStatus: str, nPax: int, sKey: str) -> dict:
    """Simpan isian anggota grup. Kunci cocok -> ubah isian lama; tidak cocok -> isian baru (cek kuota)."""
    sName = (sName or "").strip()
    if not 2 <= len(sName) <= 60:
        raise bad("Nama pengisi wajib diisi (2-60 karakter)")
    check_pax(sStatus, nPax)
    dNow = now_utc()
    vSet = {"VRESPNM": sName, "VRSVPSTAT": sStatus, "IRSVPPAX": nPax if sStatus == "HADIR" else 0, "DUPDATED": dNow}
    vCur = vDb[col("TXNGRSVPS")].find_one({"IGUESTID": vGuest["IGUESTID"], "VRESPKEY": (sKey or "")[:40]}) if sKey else None
    if vCur:
        vDb[col("TXNGRSVPS")].update_one({"IGRSVPID": vCur["IGRSVPID"]}, {"$set": vSet})
        return resp_res({**vCur, **vSet}, True)
    if vDb[col("TXNGRSVPS")].count_documents({"IGUESTID": vGuest["IGUESTID"]}) >= (vGuest.get("IMAXRESP") or 50):
        raise AppError(409, "Kuota konfirmasi untuk grup ini sudah penuh. Silakan hubungi mempelai.")
    vDoc = {"IGRSVPID": next_seq(vDb, "SE_TXNGRSVPS"), "IGUESTID": vGuest["IGUESTID"], "VRESPKEY": secrets.token_urlsafe(16),
            "DCREATED": dNow, **vSet}
    vDb[col("TXNGRSVPS")].insert_one(vDoc)
    return resp_res(vDoc, True)
