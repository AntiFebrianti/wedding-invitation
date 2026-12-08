# =========================
# ENDPOINT UCAPAN (MYWUDINV007): /api/wishes
# =========================
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from core.auth_deps import get_current_user
from core.database import get_db
from core.response import run
from services.wish import wish_service as svc

router = APIRouter(prefix="/api/wishes", tags=["wishes"])


class HiddenIn(BaseModel):
    hidden: bool


@router.get("")
def list_wishes(vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.list_wishes(get_db(), True))


@router.patch("/{iWishId}")
def set_hidden(iWishId: int, vBody: HiddenIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.set_hidden(get_db(), vUser, iWishId, vBody.hidden), "Ucapan disembunyikan" if vBody.hidden else "Ucapan ditampilkan")


@router.delete("/{iWishId}")
def delete_wish(iWishId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.delete_wish(get_db(), vUser, iWishId), "Ucapan dihapus")
