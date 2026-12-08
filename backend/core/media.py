# =========================
# CLOUDINARY: tanda tangan unggah langsung dari browser
# File tidak lewat backend (batas body Vercel 4,5 MB); backend hanya memberi signature.
# Dokumentasi: https://cloudinary.com/documentation/upload_images#generating_authentication_signatures
# =========================
import hashlib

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
