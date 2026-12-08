# =========================
# KEAMANAN: password policy, bcrypt, JWT sesi, cookie, token undangan
# =========================
import re
import secrets
import uuid
from datetime import timedelta

import bcrypt
import jwt

from core.settings import get_settings
from core.timeutil import now_utc

sCOOKIE_NAME = "MUD_SESSION"
sCLIENT_HEADER = "X-MUD-Client"   # wajib ada di request yang mengubah data (proteksi CSRF)
nSESSION_MINUTES = 30             # idle timeout
nRENEW_AFTER_SECONDS = 300        # token diperbarui jika umurnya > 5 menit (sliding session)
nMAX_DEVICES = 3                  # maksimal 3 perangkat aktif per admin
nMAX_FAIL = 5                     # gagal login 5x -> dikunci
nLOCK_SECONDS = 60

# =========================
# PASSWORD POLICY (BRD): min. 8, wajib huruf + angka + 1 simbol dari daftar
# =========================
sALLOWED_SYMBOLS = ".@#!$%?-_+=~^"
_reALLOWED = re.compile(r"^[A-Za-z0-9.@#!$%?\-_+=~^]+$")


def check_password_policy(sPassword: str) -> list[str]:
    """Mengembalikan daftar pelanggaran (kosong = valid)."""
    aErrors = []
    if len(sPassword) < 8:
        aErrors.append("Password minimal 8 karakter")
    if len(sPassword) > 64:
        aErrors.append("Password maksimal 64 karakter")
    if not re.search(r"[A-Za-z]", sPassword) or not re.search(r"[0-9]", sPassword):
        aErrors.append("Password wajib berisi huruf dan angka")
    if not any(sChar in sALLOWED_SYMBOLS for sChar in sPassword):
        aErrors.append(f"Password wajib berisi minimal 1 simbol: {sALLOWED_SYMBOLS}")
    if sPassword and not _reALLOWED.match(sPassword):
        aErrors.append(f"Hanya huruf, angka, dan simbol {sALLOWED_SYMBOLS} yang diizinkan")
    return aErrors


def hash_secret(sPlain: str) -> str:
    return bcrypt.hashpw(sPlain.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


def verify_secret(sPlain: str, sHash: str | None) -> bool:
    if not sHash:
        return False
    try:
        return bcrypt.checkpw(sPlain.encode("utf-8"), sHash.encode("utf-8"))
    except ValueError:
        return False


# =========================
# TOKEN LINK UNDANGAN: 8 karakter tanpa huruf/angka yang mirip (0/o, 1/l/i)
# =========================
sTOKEN_CHARS = "abcdefghjkmnpqrstuvwxyz23456789"


def new_guest_token() -> str:
    return "".join(secrets.choice(sTOKEN_CHARS) for _ in range(8))


# =========================
# JWT SESI
# =========================
def new_jti() -> str:
    return str(uuid.uuid4())


def create_session_token(iUserId: int, sJti: str) -> str:
    dNow = now_utc()
    vPayload = {
        "sub": str(iUserId),
        "jti": sJti,
        "iat": int(dNow.timestamp()),
        "exp": int((dNow + timedelta(minutes=nSESSION_MINUTES)).timestamp()),
    }
    return jwt.encode(vPayload, get_settings().JWT_SECRET_KEY, algorithm="HS256")


def decode_session_token(sToken: str) -> tuple[dict | None, str | None]:
    try:
        return jwt.decode(sToken, get_settings().JWT_SECRET_KEY, algorithms=["HS256"]), None
    except jwt.ExpiredSignatureError:
        return None, "Sesi habis, silakan login lagi"
    except jwt.InvalidTokenError:
        return None, "Sesi tidak valid"


def cookie_params() -> dict:
    bIsProd = get_settings().APP_ENV == "production"
    return {
        "key": sCOOKIE_NAME,
        "httponly": True,
        "secure": bIsProd,
        "samesite": "strict",
        "path": "/",
        "max_age": nSESSION_MINUTES * 60,
    }
