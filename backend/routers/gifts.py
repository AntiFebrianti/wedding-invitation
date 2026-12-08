# =========================
# ENDPOINT WEDDING GIFT (MYWUDINV006): /api/gifts
# =========================
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from core.auth_deps import get_current_user
from core.database import get_db
from core.response import run
from services.gift import gift_service as svc

router = APIRouter(prefix="/api/gifts", tags=["gifts"])


class AccountIn(BaseModel):
    side: str = Field(max_length=5)
    bankName: str = Field(max_length=40)
    accNo: str = Field(max_length=40)
    holderName: str = Field(max_length=80)
    qrUrl: str = Field(default="", max_length=500)


class AddressIn(BaseModel):
    receiverName: str = Field(default="", max_length=80)
    phone: str = Field(default="", max_length=20)
    address: str = Field(default="", max_length=400)


@router.get("")
def get_all(vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.all_out(get_db()))


@router.post("/accounts")
def add_account(vBody: AccountIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_account(get_db(), vUser, None, vBody.model_dump()), "Rekening ditambahkan")


@router.put("/accounts/{iAccId}")
def update_account(iAccId: int, vBody: AccountIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_account(get_db(), vUser, iAccId, vBody.model_dump()), "Rekening disimpan")


@router.delete("/accounts/{iAccId}")
def delete_account(iAccId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.delete_account(get_db(), vUser, iAccId), "Rekening dihapus")


@router.put("/addresses/{sSide}")
def save_address(sSide: str, vBody: AddressIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_address(get_db(), vUser, sSide, vBody.model_dump()), "Alamat disimpan")
