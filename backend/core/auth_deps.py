# =========================
# DEPENDENCY: ADMIN YANG SEDANG LOGIN
# - Baca cookie MUD_SESSION -> decode JWT -> cek JTI masih aktif di MYWUDINV_MSTUSERS
# - Sliding session: token > 5 menit diperbarui (cookie baru dipasang middleware di app.py)
# =========================
from fastapi import HTTPException, Request

from core.admin_gate import require_gate
from core.database import col, get_db
from core.security import create_session_token, decode_session_token, nRENEW_AFTER_SECONDS, sCOOKIE_NAME
from core.timeutil import now_utc


def get_current_user(vRequest: Request) -> dict:
    require_gate(vRequest)   # perangkat belum terdaftar -> 404
    sToken = vRequest.cookies.get(sCOOKIE_NAME)
    if not sToken:
        raise HTTPException(status_code=401, detail="Belum login")

    vPayload, sErr = decode_session_token(sToken)
    if sErr:
        vRequest.state.bClearCookie = True
        raise HTTPException(status_code=401, detail=sErr)

    vDb = get_db()
    vUser = vDb[col("MSTUSERS")].find_one({"IUSERID": int(vPayload["sub"]), "BACTIVE": "Y"})
    sJti = vPayload.get("jti")
    if not vUser or not sJti or sJti not in (vUser.get("AACTIVEJTI") or []):
        vRequest.state.bClearCookie = True
        raise HTTPException(status_code=401, detail="Sesi sudah tidak berlaku")

    # Sliding session
    nAge = int(now_utc().timestamp()) - int(vPayload.get("iat", 0))
    if nAge > nRENEW_AFTER_SECONDS:
        vRequest.state.sNewToken = create_session_token(vUser["IUSERID"], sJti)
        vDb[col("MSTUSERS")].update_one({"IUSERID": vUser["IUSERID"]}, {"$set": {"DLASTACTV": now_utc()}})

    vRequest.state.sJti = sJti
    vUser["_sJti"] = sJti   # dipakai saat ganti password (sesi lain dicabut)
    return vUser
