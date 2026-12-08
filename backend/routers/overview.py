# =========================
# ENDPOINT RINGKASAN (MYWUDINV001): /api/overview
# =========================
from fastapi import APIRouter, Depends

from core.auth_deps import get_current_user
from core.database import get_db
from core.response import run
from services.overview import overview_service as svc

router = APIRouter(prefix="/api", tags=["overview"])


@router.get("/overview")
def overview(vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.overview(get_db()))
