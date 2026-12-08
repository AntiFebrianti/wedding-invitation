# =========================
# ENDPOINT: HEALTH CHECK
# GET /api/health -> cek API hidup + ping MongoDB (bisa dipakai cron-job.org agar Atlas tetap aktif)
# =========================
import logging

from fastapi import APIRouter

from core.database import get_db
from core.response import res
from core.settings import get_settings
from core.timeutil import now_wib

router = APIRouter(prefix="/api", tags=["health"])
vLog = logging.getLogger("mywudinv")


@router.get("/health")
def health():
    vCfg = get_settings()
    try:
        get_db().command("ping")
    except Exception as vError:
        vLog.error(f"Health | DB ping failed | {vError!r}")
        aData = {"Db": vCfg.MONGODB_DB, "Error": type(vError).__name__}
        if vCfg.APP_ENV != "production":
            aData["Detail"] = str(vError)[:300]
        return res(0, "Database unreachable", aData, 503)
    return res(1, "Running", {"App": "MYWUDINV", "Env": vCfg.APP_ENV, "Db": vCfg.MONGODB_DB,
                              "DbStatus": "connected", "ServerTimeWib": now_wib().isoformat()})
