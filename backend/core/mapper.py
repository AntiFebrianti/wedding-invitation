# =========================
# PEMETAAN FIELD: request camelCase <-> field database <-> respons PascalCase
# aFIELDS = [("hashtag", "VHASHTAG", "s"), ...]
# Tipe: s = teks, b = boolean (disimpan "Y"/"N"), i = integer, a = array teks, d = tanggal (YYYY-MM-DD, 00:00 WIB)
# =========================
from datetime import date, datetime, time

from core.errors import bad
from core.timeutil import tz_app


def pascal(sKey: str) -> str:
    return sKey[:1].upper() + sKey[1:]


def to_res(vDoc: dict | None, aFields: list[tuple]) -> dict:
    vDoc = vDoc or {}
    vOut = {}
    for sReq, sDb, sType in aFields:
        vVal = vDoc.get(sDb)
        if sType == "b":
            vVal = vVal == "Y"
        elif sType == "a":
            vVal = list(vVal or [])
        elif sType == "d":
            vVal = vVal.astimezone(tz_app()).date().isoformat() if isinstance(vVal, datetime) else None
        elif sType == "s":
            vVal = vVal or ""
        vOut[pascal(sReq)] = vVal
    return vOut


def from_req(vBody: dict, aFields: list[tuple], bPartial: bool = True) -> dict:
    """Ambil field yang dikirim saja (bPartial) lalu ubah ke bentuk database."""
    vSet = {}
    for sReq, sDb, sType in aFields:
        if sReq not in vBody:
            if bPartial:
                continue
            vVal = None
        else:
            vVal = vBody[sReq]
        if sType == "s":
            vSet[sDb] = str(vVal or "").strip()
        elif sType == "b":
            vSet[sDb] = "Y" if vVal else "N"
        elif sType == "i":
            vSet[sDb] = int(vVal) if vVal not in (None, "") else None
        elif sType == "a":
            vSet[sDb] = [str(x) for x in (vVal or []) if str(x).strip()]
        elif sType == "d":
            vSet[sDb] = parse_date(vVal)
    return vSet


def parse_date(vVal) -> datetime | None:
    if not vVal:
        return None
    try:
        dDate = date.fromisoformat(str(vVal)[:10])
    except ValueError as vError:
        raise bad("Format tanggal harus YYYY-MM-DD") from vError
    return datetime.combine(dDate, time.min, tzinfo=tz_app())
