# =========================
# WAKTU (WIB)
# Database menyimpan UTC; tampilan & perhitungan bisnis memakai WIB (Asia/Jakarta).
# Paket "tzdata" wajib ada agar ZoneInfo berjalan di Windows.
# =========================
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from core.settings import get_settings


def tz_app() -> ZoneInfo:
    return ZoneInfo(get_settings().APP_TIMEZONE)


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def now_wib() -> datetime:
    return datetime.now(tz_app())


def iso(dValue: datetime | None) -> str | None:
    """Datetime dari database -> teks ISO UTC untuk frontend (null tetap null)."""
    if dValue is None:
        return None
    if dValue.tzinfo is None:
        dValue = dValue.replace(tzinfo=timezone.utc)
    return dValue.astimezone(timezone.utc).isoformat()


def to_wib_text(dValue: datetime | None) -> str:
    """Untuk Excel: '08-12-2026 21:05' (WIB) atau kosong."""
    if dValue is None:
        return ""
    if dValue.tzinfo is None:
        dValue = dValue.replace(tzinfo=timezone.utc)
    return dValue.astimezone(tz_app()).strftime("%d-%m-%Y %H:%M")
