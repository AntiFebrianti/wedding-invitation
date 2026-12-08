# =========================
# LAYANAN LOGIN ADMIN
# - Username huruf kecil; gagal 5x -> akun dikunci 60 detik (BRD)
# - Maks. 3 perangkat aktif (JTI tertua dibuang)
# =========================
from datetime import timedelta
from functools import lru_cache

from core.audit import write_audit
from core.database import col
from core.errors import AppError
from core.security import create_session_token, nLOCK_SECONDS, nMAX_DEVICES, nMAX_FAIL, hash_secret, new_jti, verify_secret
from core.timeutil import now_utc



@lru_cache
def _dummy_hash() -> str:
    """Hash bcrypt palsu agar waktu respons sama untuk username yang tidak ada (mencegah tebak username)."""
    return hash_secret("dummy-password-1!")


def me_out(vUser: dict) -> dict:
    return {"UserId": vUser["IUSERID"], "Username": vUser["VUSERNAME"], "DisplayName": vUser.get("VDISPNAME", "")}


def login(vDb, sUsername: str, sPassword: str) -> tuple[dict, str]:
    sUsername = (sUsername or "").strip().lower()
    vUser = vDb[col("MSTUSERS")].find_one({"VUSERNAME": sUsername, "BACTIVE": "Y"})
    dNow = now_utc()

    if vUser and vUser.get("DLOCKUNTIL") and vUser["DLOCKUNTIL"] > dNow:
        nWait = int((vUser["DLOCKUNTIL"] - dNow).total_seconds()) + 1
        raise AppError(429, f"Terlalu banyak percobaan. Coba lagi dalam {nWait} detik")

    if not vUser or not verify_secret(sPassword or "", vUser.get("VPASSHASH") if vUser else _dummy_hash()):
        if vUser:
            nFail = int(vUser.get("IFAILCNT") or 0) + 1
            vSet = {"IFAILCNT": nFail}
            if nFail >= nMAX_FAIL:
                vSet = {"IFAILCNT": 0, "DLOCKUNTIL": dNow + timedelta(seconds=nLOCK_SECONDS)}
            vDb[col("MSTUSERS")].update_one({"IUSERID": vUser["IUSERID"]}, {"$set": vSet})
            write_audit(vDb, vUser["IUSERID"], "LOGIN_FAIL", "MSTUSERS", vUser["IUSERID"])
        raise AppError(401, "Username atau password salah")

    sJti = new_jti()
    aJti = (vUser.get("AACTIVEJTI") or [])[-(nMAX_DEVICES - 1):] + [sJti]
    vDb[col("MSTUSERS")].update_one({"IUSERID": vUser["IUSERID"]},
                                    {"$set": {"IFAILCNT": 0, "DLOCKUNTIL": None, "AACTIVEJTI": aJti, "DLASTACTV": dNow}})
    write_audit(vDb, vUser["IUSERID"], "LOGIN", "MSTUSERS", vUser["IUSERID"])
    return me_out(vUser), create_session_token(vUser["IUSERID"], sJti)


def logout(vDb, vUser: dict, sJti: str) -> None:
    vDb[col("MSTUSERS")].update_one({"IUSERID": vUser["IUSERID"]}, {"$pull": {"AACTIVEJTI": sJti}})
    write_audit(vDb, vUser["IUSERID"], "LOGOUT", "MSTUSERS", vUser["IUSERID"])
