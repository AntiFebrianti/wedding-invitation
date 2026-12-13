# =========================
# MONITOR KAPASITAS & PERFORMA (MYWUDINV008 - Sistem)
# - MongoDB Atlas M0: batas 512 MB untuk SATU cluster (DVMYWINV + DBMYWINV + database lain di cluster yang sama)
# - Cloudinary: kuota kredit bulanan (penyimpanan + bandwidth + transformasi) lewat Admin API /usage
# Dipanggil hanya saat admin menekan "Cek sekarang" (Admin API Cloudinary dibatasi per jam).
# =========================
import base64
import json
import logging
import os
import time
import urllib.error
import urllib.request

from core.database import col, get_client
from core.settings import get_settings
from core.timeutil import iso, now_utc

vLog = logging.getLogger("mywudinv")
nATLAS_FREE_MB = 512
aSKIP_DB = ("admin", "local", "config")
dINSTANCE_START = now_utc()   # dipakai untuk tahu instance Vercel baru menyala (cold start) atau sudah lama aktif

vCOL_LABEL = {
    "MSTGUESTS": "Tamu", "TXNGRSVPS": "Konfirmasi grup", "TXNWISHES": "Ucapan", "MSTPHOTOS": "Galeri", "TXNGPHOTOS": "Album tamu", "TXNGIFTRECS": "Kado & amplop",
    "MSTSTORIES": "Kisah", "MSTMUSICS": "Musik", "MSTGIFTACCS": "Rekening", "MSTADDRS": "Alamat kado",
    "MSTCATEGRS": "Kategori", "MSTSENDERS": "Pengirim WA", "MSTCOUPLES": "Mempelai", "MSTCONFIGS": "Konfigurasi",
    "MSTUSERS": "Admin", "LOGAUDITS": "Log aktivitas", "MSTSEQS": "Nomor urut",
}


def _mb(nBytes) -> float:
    return round((nBytes or 0) / 1024 / 1024, 2)


# =========================
# MONGODB
# =========================
def _db_info() -> dict:
    vCfg = get_settings()
    vClient = get_client()
    vDb = vClient[vCfg.MONGODB_DB]

    aPing = []
    for _ in range(3):
        nStart = time.perf_counter()
        vDb.command("ping")
        aPing.append((time.perf_counter() - nStart) * 1000)

    try:
        vStats = vDb.command("dbStats")
    except Exception as vError:   # beberapa perintah statistik bisa dibatasi di Atlas gratis
        vLog.warning(f"Monitor | dbStats | {vError!r}")
        vStats = {}
    aCols = []
    for sIdent, sLabel in vCOL_LABEL.items():
        sName = col(sIdent)
        vRow = {"Name": sLabel, "Collection": sName, "Docs": vDb[sName].estimated_document_count(), "SizeMb": None}
        try:
            vCs = next(vDb[sName].aggregate([{"$collStats": {"storageStats": {}}}]), {}).get("storageStats", {})
            vRow["SizeMb"] = _mb((vCs.get("storageSize") or 0) + (vCs.get("totalIndexSize") or 0))
        except Exception:   # koleksi belum ada / hak akses kurang -> cukup jumlah dokumen
            pass
        aCols.append(vRow)
    aCols.sort(key=lambda r: (r["SizeMb"] or 0, r["Docs"]), reverse=True)

    # Total cluster (batas 512 MB berlaku untuk semua database di cluster)
    aDbs, nClusterMb = [], None
    try:
        for vD in vClient.list_databases():
            if vD["name"] in aSKIP_DB:
                continue
            aDbs.append({"Name": vD["name"], "SizeMb": _mb(vD.get("sizeOnDisk"))})
        nClusterMb = round(sum(d["SizeMb"] for d in aDbs), 2)
    except Exception as vError:
        vLog.warning(f"Monitor | list_databases | {vError!r}")

    nThisMb = _mb((vStats.get("storageSize") or 0) + (vStats.get("indexSize") or 0))
    nUsedMb = nClusterMb if nClusterMb is not None else nThisMb
    return {
        "Status": "connected", "Db": vCfg.MONGODB_DB,
        "PingMs": round(min(aPing), 1), "PingAvgMs": round(sum(aPing) / len(aPing), 1),
        "ThisDbMb": nThisMb, "DataMb": _mb(vStats.get("dataSize")), "IndexMb": _mb(vStats.get("indexSize")),
        "Objects": vStats.get("objects", 0),
        "ClusterMb": nUsedMb, "LimitMb": nATLAS_FREE_MB, "UsedPct": round(nUsedMb / nATLAS_FREE_MB * 100, 1),
        "Databases": sorted(aDbs, key=lambda d: d["SizeMb"], reverse=True),
        "Collections": aCols,
    }


# =========================
# CLOUDINARY (Admin API: GET /usage, Basic Auth api_key:api_secret, hanya dari server)
# =========================
def _cloud_info() -> dict:
    vCfg = get_settings()
    if not (vCfg.CLOUDINARY_CLOUD_NAME and vCfg.CLOUDINARY_API_KEY and vCfg.CLOUDINARY_API_SECRET):
        return {"Status": "not_configured", "Message": "Cloudinary belum diatur"}
    sAuth = base64.b64encode(f"{vCfg.CLOUDINARY_API_KEY}:{vCfg.CLOUDINARY_API_SECRET}".encode()).decode()
    vReq = urllib.request.Request(f"https://api.cloudinary.com/v1_1/{vCfg.CLOUDINARY_CLOUD_NAME}/usage",
                                  headers={"Authorization": f"Basic {sAuth}"})
    nStart = time.perf_counter()
    try:
        with urllib.request.urlopen(vReq, timeout=8) as vResp:
            vRaw = json.loads(vResp.read().decode("utf-8"))
    except urllib.error.HTTPError as vError:
        vLog.warning(f"Monitor | Cloudinary usage | HTTP {vError.code}")
        sMsg = "API key/secret ditolak" if vError.code in (401, 403) else f"Cloudinary membalas HTTP {vError.code}"
        return {"Status": "error", "Message": sMsg}
    except Exception as vError:
        vLog.warning(f"Monitor | Cloudinary usage | {vError!r}")
        return {"Status": "error", "Message": "Cloudinary tidak bisa dihubungi"}

    vCredits = vRaw.get("credits") or {}
    return {
        "Status": "ok", "LatencyMs": round((time.perf_counter() - nStart) * 1000),
        "Plan": vRaw.get("plan"), "LastUpdated": vRaw.get("last_updated"),
        "CreditsUsed": vCredits.get("usage"), "CreditsLimit": vCredits.get("limit"), "UsedPct": vCredits.get("used_percent"),
        "StorageMb": _mb((vRaw.get("storage") or {}).get("usage")),
        "BandwidthMb": _mb((vRaw.get("bandwidth") or {}).get("usage")),
        "Transformations": (vRaw.get("transformations") or {}).get("usage"),
        "Files": vRaw.get("resources"), "DerivedFiles": vRaw.get("derived_resources"),
    }


def monitor() -> dict:
    nStart = time.perf_counter()
    try:
        vDbInfo = _db_info()
    except Exception as vError:
        vLog.error(f"Monitor | DB | {vError!r}")
        vDbInfo = {"Status": "error", "Message": "Database tidak bisa dihubungi"}
    vCloud = _cloud_info()
    return {
        "CheckedAt": iso(now_utc()),
        "Server": {
            "Env": get_settings().APP_ENV, "Region": os.environ.get("VERCEL_REGION") or "lokal",
            "InstanceStart": iso(dINSTANCE_START), "ServerMs": round((time.perf_counter() - nStart) * 1000),
        },
        "Db": vDbInfo,
        "Cloud": vCloud,
    }
