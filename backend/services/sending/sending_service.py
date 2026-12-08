# =========================
# LAYANAN KIRIM WHATSAPP (MYWUDINV003)
# Antrean semi-otomatis lewat wa.me (gratis, tanpa API resmi):
#   PENDING --buka wa.me--> OPENED --admin konfirmasi "Sudah terkirim"--> SENT
#   OPENED/SENT --batalkan--> PENDING (mis. ternyata belum terkirim)
# Teks pesan dirakit di frontend dari template (VWATPL) agar admin bisa melihat pratinjau.
# =========================
from core.audit import write_audit
from core.database import col
from core.errors import bad, not_found
from core.timeutil import now_utc
from services.guest.guest_service import one_guest

aSTATUS = ("PENDING", "OPENED", "SENT")


def set_status(vDb, vUser: dict, iGuestId: int, sStatus: str, iSenderId: int | None) -> dict:
    sStatus = (sStatus or "").upper()
    if sStatus not in aSTATUS:
        raise bad("Status harus PENDING, OPENED, atau SENT")
    vGuest = vDb[col("MSTGUESTS")].find_one({"IGUESTID": iGuestId, "BACTIVE": "Y"})
    if not vGuest:
        raise not_found("Tamu")
    if iSenderId is not None and not vDb[col("MSTSENDERS")].find_one({"ISENDERID": iSenderId, "BACTIVE": "Y"}):
        raise not_found("Pengirim")

    dNow = now_utc()
    if sStatus == "PENDING":
        vSet = {"VWASTAT": "PENDING", "DWAOPEN": None, "DWASENT": None, "ISENDERID": None}
    elif sStatus == "OPENED":
        vSet = {"VWASTAT": "OPENED", "DWAOPEN": dNow, "ISENDERID": iSenderId or vGuest.get("ISENDERID")}
        if vGuest.get("VWASTAT") == "SENT":   # buka ulang tamu yang sudah terkirim: status tetap SENT
            vSet["VWASTAT"] = "SENT"
    else:
        vSet = {"VWASTAT": "SENT", "DWASENT": dNow, "ISENDERID": iSenderId or vGuest.get("ISENDERID")}
        if not vGuest.get("DWAOPEN"):
            vSet["DWAOPEN"] = dNow
    vDb[col("MSTGUESTS")].update_one({"IGUESTID": iGuestId}, {"$set": vSet})
    write_audit(vDb, vUser["IUSERID"], f"WA_{sStatus}", "MSTGUESTS", iGuestId, {"sender": vSet.get("ISENDERID")})
    return one_guest(vDb, iGuestId)
