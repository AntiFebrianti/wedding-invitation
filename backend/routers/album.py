# =========================
# ENDPOINT ALBUM TAMU (MYWUDINV010): /api/album
# - /public/...  : tanpa login (halaman /album dari QR meja atau link undangan)
# - selain itu   : admin (moderasi)
# =========================
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from core.auth_deps import get_current_user
from core.database import get_db
from core.response import run
from services.album import album_service as svc

router = APIRouter(prefix="/api/album", tags=["album"])


class SignIn(BaseModel):
    group: str = Field(max_length=10)


class PhotoIn(BaseModel):
    group: str = Field(max_length=10)
    token: str = Field(default="", max_length=20)
    name: str = Field(default="", max_length=40)
    publicId: str = Field(max_length=200)
    version: str = Field(max_length=20)
    signature: str = Field(max_length=80)
    format: str = Field(max_length=6)
    width: int = Field(default=0, ge=0, le=20000)
    height: int = Field(default=0, ge=0, le=20000)
    bytes: int = Field(default=0, ge=0, le=60_000_000)


class HiddenIn(BaseModel):
    hidden: bool


@router.get("/public")
def public_album(t: str = "", g: str = "", before: int | None = None):
    return run(lambda: svc.public_album(get_db(), t[:20], g[:10], before))


@router.post("/public/sign")
def sign(vBody: SignIn):
    return run(lambda: svc.sign(get_db(), vBody.group))


@router.post("/public/photos")
def add_photo(vBody: PhotoIn):
    return run(lambda: svc.add_photo(get_db(), vBody.model_dump()), "Foto tersimpan")


@router.get("")
def admin_album(vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.admin_album(get_db()))


@router.patch("/{iPhotoId}")
def set_hidden(iPhotoId: int, vBody: HiddenIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.set_hidden(get_db(), vUser, iPhotoId, vBody.hidden), "Foto disembunyikan" if vBody.hidden else "Foto ditampilkan")


@router.delete("/{iPhotoId}")
def delete_photo(iPhotoId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.delete_photo(get_db(), vUser, iPhotoId), "Foto dihapus")
