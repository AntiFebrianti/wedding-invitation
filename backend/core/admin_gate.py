# =========================
# GERBANG ADMIN (perangkat terdaftar)
# - ADMIN_GATE_KEY di Environment Variables (kosong = gerbang mati, mis. di laptop)
# - Perangkat admin membuka sekali: https://domain/admin#k=<ADMIN_GATE_KEY>
#   (#k tidak pernah terkirim di URL/log; frontend mengirimnya lewat POST)
# - Server memasang cookie MUD_GATE (httpOnly). Tanpa cookie ini:
#   halaman /admin tampil seperti halaman biasa, login & semua API admin menjawab 404.
# =========================
import hashlib
import hmac

from fastapi import HTTPException, Request

from core.settings import get_settings

sGATE_COOKIE = "MUD_GATE"
nGATE_DAYS = 400   # batas maksimal umur cookie di browser modern


def gate_enabled() -> bool:
    return bool(get_settings().ADMIN_GATE_KEY)


def _gate_value() -> str:
    vCfg = get_settings()
    # Nilai cookie diturunkan dari kunci + JWT secret: kunci asli tidak disimpan di browser
    return hmac.new(vCfg.JWT_SECRET_KEY.encode(), f"gate|{vCfg.ADMIN_GATE_KEY}".encode(), hashlib.sha256).hexdigest()


def key_matches(sKey: str) -> bool:
    return gate_enabled() and hmac.compare_digest((sKey or "").encode(), get_settings().ADMIN_GATE_KEY.encode())


def gate_open(vRequest: Request) -> bool:
    if not gate_enabled():
        return True
    return hmac.compare_digest((vRequest.cookies.get(sGATE_COOKIE) or "").encode(), _gate_value().encode())


def require_gate(vRequest: Request) -> None:
    """Perangkat tanpa gerbang: jawab 404 (tidak memberi tahu bahwa halaman admin ada)."""
    if not gate_open(vRequest):
        raise HTTPException(status_code=404, detail="Not Found")


def gate_cookie_params() -> dict:
    return {
        "key": sGATE_COOKIE, "value": _gate_value(), "httponly": True,
        "secure": get_settings().APP_ENV == "production", "samesite": "strict", "path": "/",
        "max_age": nGATE_DAYS * 24 * 3600,
    }
