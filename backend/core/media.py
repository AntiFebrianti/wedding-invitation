# =========================
# CLOUDINARY: tanda tangan unggah langsung dari browser
# File tidak lewat backend (batas body Vercel 4,5 MB); backend hanya memberi signature.
# Dokumentasi: https://cloudinary.com/documentation/upload_images#generating_authentication_signatures
# =========================
import base64
import hashlib
import hmac
import json
import urllib.parse
import urllib.request

from core.errors import AppError
from core.settings import get_settings
from core.timeutil import now_utc

# Jenis media -> (subfolder, resource_type Cloudinary). Audio diunggah sebagai "video" (aturan Cloudinary).
vKINDS = {
    "photo": ("photos", "image"),
    "music": ("music", "video"),
}


def sign_upload(sKind: str) -> dict:
    vCfg = get_settings()
    if not (vCfg.CLOUDINARY_CLOUD_NAME and vCfg.CLOUDINARY_API_KEY and vCfg.CLOUDINARY_API_SECRET):
        raise AppError(503, "Cloudinary belum diatur di Environment Variables")
    if sKind not in vKINDS:
        raise AppError(400, "Jenis media tidak dikenal")
    sSub, sResource = vKINDS[sKind]
    nTs = int(now_utc().timestamp())
    sFolder = f"{vCfg.CLOUDINARY_FOLDER}/{sSub}"
    # Parameter yang ditandatangani diurutkan alfabetis, lalu ditambah API secret, di-hash SHA-1
    sToSign = f"folder={sFolder}&timestamp={nTs}{vCfg.CLOUDINARY_API_SECRET}"
    return {
        "CloudName": vCfg.CLOUDINARY_CLOUD_NAME,
        "ApiKey": vCfg.CLOUDINARY_API_KEY,
        "Timestamp": nTs,
        "Folder": sFolder,
        "ResourceType": sResource,
        "Signature": hashlib.sha1(sToSign.encode("utf-8")).hexdigest(),
    }


# =========================
# ALBUM TAMU: foto dari HP tamu (tanpa login), file asli tidak diperkecil
# - allowed_formats ikut ditandatangani: Cloudinary menolak video / file lain
# - Balasan unggahan diverifikasi (signature public_id + version) sebelum dicatat di database
# Dokumentasi: https://cloudinary.com/documentation/signatures
# =========================
sALBUM_FORMATS = "jpg,jpeg,png,webp,heic,heif"


def _need_cfg():
    vCfg = get_settings()
    if not (vCfg.CLOUDINARY_CLOUD_NAME and vCfg.CLOUDINARY_API_KEY and vCfg.CLOUDINARY_API_SECRET):
        raise AppError(503, "Cloudinary belum diatur di Environment Variables")
    return vCfg


def album_folder(sGroup: str) -> str:
    return f"{get_settings().CLOUDINARY_FOLDER}/album/{sGroup.lower()}"


def sign_album(sGroup: str) -> dict:
    vCfg = _need_cfg()
    nTs = int(now_utc().timestamp())
    sFolder = album_folder(sGroup)
    sToSign = f"allowed_formats={sALBUM_FORMATS}&folder={sFolder}&timestamp={nTs}{vCfg.CLOUDINARY_API_SECRET}"
    return {
        "CloudName": vCfg.CLOUDINARY_CLOUD_NAME, "ApiKey": vCfg.CLOUDINARY_API_KEY, "Timestamp": nTs,
        "Folder": sFolder, "AllowedFormats": sALBUM_FORMATS,
        "Signature": hashlib.sha1(sToSign.encode("utf-8")).hexdigest(),
    }


def verify_upload(sPublicId: str, sVersion: str, sSignature: str) -> bool:
    """Balasan asli Cloudinary membawa signature = sha1('public_id=..&version=..' + secret)."""
    vCfg = _need_cfg()
    sExpect = hashlib.sha1(f"public_id={sPublicId}&version={sVersion}{vCfg.CLOUDINARY_API_SECRET}".encode("utf-8")).hexdigest()
    return hmac.compare_digest(sExpect, str(sSignature or ""))


def image_url(sPublicId: str, sVersion: str, sFormat: str) -> str:
    return f"https://res.cloudinary.com/{get_settings().CLOUDINARY_CLOUD_NAME}/image/upload/v{sVersion}/{sPublicId}.{sFormat}"


def destroy_image(sPublicId: str) -> bool:
    """Hapus file di Cloudinary (best effort). False bila gagal; data di database tetap boleh dihapus."""
    vCfg = _need_cfg()
    nTs = int(now_utc().timestamp())
    sSign = hashlib.sha1(f"public_id={sPublicId}&timestamp={nTs}{vCfg.CLOUDINARY_API_SECRET}".encode("utf-8")).hexdigest()
    bBody = urllib.parse.urlencode({"public_id": sPublicId, "timestamp": nTs, "api_key": vCfg.CLOUDINARY_API_KEY, "signature": sSign}).encode()
    try:
        with urllib.request.urlopen(f"https://api.cloudinary.com/v1_1/{vCfg.CLOUDINARY_CLOUD_NAME}/image/destroy", data=bBody, timeout=8) as vRes:
            return vRes.status == 200
    except Exception:  # noqa: BLE001 - jaringan / Cloudinary menolak: cukup dilaporkan False
        return False


def purge_prefix(sPrefix: str) -> int:
    """Hapus SEMUA foto di folder Cloudinary (Admin API, maks 1000 per panggilan). Mengembalikan jumlah terhapus."""
    vCfg = _need_cfg()
    sAuth = base64.b64encode(f"{vCfg.CLOUDINARY_API_KEY}:{vCfg.CLOUDINARY_API_SECRET}".encode()).decode()
    sBase = f"https://api.cloudinary.com/v1_1/{vCfg.CLOUDINARY_CLOUD_NAME}/resources/image/upload?"
    nDel = 0
    sCursor = ""
    for _ in range(10):   # "partial": true -> masih ada sisa, panggil lagi (dengan next_cursor)
        vQuery = {"prefix": sPrefix + "/", **({"next_cursor": sCursor} if sCursor else {})}
        vReq = urllib.request.Request(sBase + urllib.parse.urlencode(vQuery), method="DELETE", headers={"Authorization": f"Basic {sAuth}"})
        try:
            with urllib.request.urlopen(vReq, timeout=25) as vRes:
                vJson = json.loads(vRes.read().decode())
        except Exception as vError:  # noqa: BLE001
            raise AppError(502, f"Cloudinary menolak penghapusan: {vError}") from vError
        nDel += sum(1 for s in (vJson.get("deleted") or {}).values() if s == "deleted")
        sCursor = vJson.get("next_cursor") or ""
        if not vJson.get("partial"):
            break
    return nDel
