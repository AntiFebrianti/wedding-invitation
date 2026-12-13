# =========================
# ENDPOINT DAFTAR KADO & AMPLOP (MYWUDINV011): /api/giftlog  (admin)
# =========================
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from core.auth_deps import get_current_user
from core.database import get_db
from core.errors import bad
from core.response import run
from services.giftlog import giftlog_service as svc

router = APIRouter(prefix="/api/giftlog", tags=["giftlog"])


class GiftIn(BaseModel):
    type: str = Field(default="", max_length=10)
    amount: int = Field(default=0, ge=0, le=10_000_000_000)
    desc: str = Field(default="", max_length=150)


class ResetIn(BaseModel):
    confirm: str = Field(max_length=10)


class ManualIn(GiftIn):
    name: str = Field(max_length=80)
    catId: int | None = None


@router.get("")
def gift_list(vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.gift_list(get_db()))


@router.put("/guest/{iGuestId}")
def set_guest_gift(iGuestId: int, vBody: GiftIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.set_guest_gift(get_db(), vUser, iGuestId, vBody.model_dump()))


@router.delete("/guest/{iGuestId}")
def clear_guest_gift(iGuestId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.clear_guest_gift(get_db(), vUser, iGuestId), "Catatan kado dikosongkan")


@router.post("/reset")
def reset_all(vBody: ResetIn, vUser: dict = Depends(get_current_user)):
    def _go():
        if vBody.confirm != "RESET":
            raise bad("Ketik RESET untuk konfirmasi")
        return svc.reset_all(get_db(), vUser)
    return run(_go, "Semua catatan kado dikosongkan")


@router.post("/manual")
def add_manual(vBody: ManualIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.add_manual(get_db(), vUser, vBody.model_dump()), "Tamu ditambahkan")


@router.put("/manual/{iRecId}")
def update_manual(iRecId: int, vBody: ManualIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.update_manual(get_db(), vUser, iRecId, vBody.model_dump()))


@router.delete("/manual/{iRecId}")
def delete_manual(iRecId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.delete_manual(get_db(), vUser, iRecId), "Tamu manual dihapus")
