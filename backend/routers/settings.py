# =========================
# ENDPOINT SISTEM (MYWUDINV008): /api/settings
# =========================
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from core.auth_deps import get_current_user
from core.database import get_db
from core.response import run
from services.settings import monitor_service, settings_service as svc

router = APIRouter(prefix="/api/settings", tags=["settings"])


class CategoryIn(BaseModel):
    name: str = Field(max_length=40)


class SenderIn(BaseModel):
    label: str = Field(max_length=40)
    side: str = Field(max_length=5)
    waNo: str = Field(max_length=25)


class PasswordIn(BaseModel):
    oldPassword: str = Field(max_length=64)
    newPassword: str = Field(max_length=64)


@router.get("")
def get_all(vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.settings_out(get_db()))


@router.post("/categories")
def add_category(vBody: CategoryIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_category(get_db(), vUser, None, vBody.name), "Kategori ditambahkan")


@router.put("/categories/{iCatId}")
def update_category(iCatId: int, vBody: CategoryIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_category(get_db(), vUser, iCatId, vBody.name), "Kategori disimpan")


@router.delete("/categories/{iCatId}")
def delete_category(iCatId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.delete_category(get_db(), vUser, iCatId), "Kategori dihapus")


@router.post("/senders")
def add_sender(vBody: SenderIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_sender(get_db(), vUser, None, vBody.model_dump()), "Pengirim ditambahkan")


@router.put("/senders/{iSenderId}")
def update_sender(iSenderId: int, vBody: SenderIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_sender(get_db(), vUser, iSenderId, vBody.model_dump()), "Pengirim disimpan")


@router.delete("/senders/{iSenderId}")
def delete_sender(iSenderId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.delete_sender(get_db(), vUser, iSenderId), "Pengirim dihapus")


@router.post("/password")
def change_password(vBody: PasswordIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.change_password(get_db(), vUser, vBody.oldPassword, vBody.newPassword), "Password diganti")


@router.get("/monitor")
def get_monitor(vUser: dict = Depends(get_current_user)):
    """Kapasitas MongoDB & Cloudinary + waktu respons (dipanggil saat admin menekan Cek sekarang)."""
    return run(monitor_service.monitor)
