# =========================
# ENDPOINT KIRIM WHATSAPP (MYWUDINV003): /api/sending
# =========================
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from core.auth_deps import get_current_user
from core.database import get_db
from core.response import run
from services.sending import sending_service as svc

router = APIRouter(prefix="/api/sending", tags=["sending"])


class StatusIn(BaseModel):
    status: str = Field(max_length=10)
    senderId: int | None = None


@router.patch("/{iGuestId}")
def set_status(iGuestId: int, vBody: StatusIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.set_status(get_db(), vUser, iGuestId, vBody.status, vBody.senderId), "Status diperbarui")
