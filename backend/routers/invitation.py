# =========================
# ENDPOINT UNDANGAN TAMU (publik): /api/invitation/{sToken}
# =========================
from fastapi import APIRouter
from pydantic import BaseModel, Field

from core.database import get_db
from core.response import run
from services.invitation import invitation_service as svc

router = APIRouter(prefix="/api/invitation", tags=["invitation"])


class RsvpIn(BaseModel):
    status: str = Field(max_length=12)
    pax: int = Field(default=0, ge=0, le=20)
    wish: str = Field(default="", max_length=400)
    name: str = Field(default="", max_length=60)        # khusus undangan grup
    respKey: str = Field(default="", max_length=40)     # khusus undangan grup: ubah isian sendiri


@router.get("/{sToken}")
def get_invitation(sToken: str, preview: bool = False, rk: str = ""):
    return run(lambda: svc.get_invitation(get_db(), sToken, preview, rk[:40]))


@router.post("/{sToken}/rsvp")
def submit_rsvp(sToken: str, vBody: RsvpIn):
    return run(lambda: svc.submit_rsvp(get_db(), sToken, vBody.model_dump()), "Terima kasih! Konfirmasi tersimpan")
