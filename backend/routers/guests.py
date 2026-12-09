# =========================
# ENDPOINT TAMU (MYWUDINV002): /api/guests
# =========================
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from core.auth_deps import get_current_user
from core.database import get_db
from core.response import run
from services.guest import guest_group as grp
from services.guest import guest_import as imp
from services.guest import guest_service as svc

router = APIRouter(prefix="/api/guests", tags=["guests"])


class GuestIn(BaseModel):
    guestType: str = Field(default="PERSON", max_length=6)
    contactName: str = Field(max_length=80)
    displayName: str = Field(default="", max_length=80)
    waNo: str = Field(default="", max_length=25)
    categoryId: int
    side: str = Field(max_length=5)
    religion: str = Field(default="MUSLIM", max_length=10)
    vip: bool = False
    companion: str = Field(default="NONE", max_length=7)
    maxPax: int | None = Field(default=None, ge=1, le=10)
    maxResp: int | None = Field(default=None, ge=1, le=300)
    estPax: int | None = Field(default=None, ge=1, le=500)
    print: bool = False                                     # ikut dicetak (dipaksa ya bila tanpa nomor WA)
    posterLang: str = Field(default="EN", max_length=2)     # EN = WANTED, ID = UNDANGAN


class IdsIn(BaseModel):
    ids: list[int] = Field(max_length=1000)


class BulkIn(IdsIn):
    categoryId: int | None = None
    vip: bool | None = None
    side: str | None = None
    religion: str | None = None
    companion: str | None = None
    print: bool | None = None
    posterLang: str | None = Field(default=None, max_length=2)


class PrintedIn(IdsIn):
    printed: bool = True


class LangIn(BaseModel):
    posterLang: str = Field(max_length=2)


class ImportRowIn(BaseModel):
    contactName: str = Field(default="", max_length=80)
    displayName: str = Field(default="", max_length=80)
    waNo: str = Field(default="", max_length=25)
    category: str = Field(default="", max_length=40)
    side: str = Field(default="", max_length=40)
    religion: str = Field(default="", max_length=20)
    type: str = Field(default="", max_length=10)
    companion: str = Field(default="", max_length=20)
    maxPax: int | None = Field(default=None, ge=1, le=10)


class ImportIn(BaseModel):
    dryRun: bool = True
    rows: list[ImportRowIn] = Field(max_length=1000)


@router.get("")
def list_guests(vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.list_guests(get_db()))


@router.post("")
def create_guest(vBody: GuestIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.create_guest(get_db(), vUser, vBody.model_dump()), "Tamu ditambahkan")


@router.put("/{iGuestId}")
def update_guest(iGuestId: int, vBody: GuestIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.update_guest(get_db(), vUser, iGuestId, vBody.model_dump()), "Tamu diperbarui")


@router.post("/delete")
def delete_guests(vBody: IdsIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: {"Deleted": svc.delete_guests(get_db(), vUser, vBody.ids)}, "Tamu dihapus")


@router.post("/bulk")
def bulk_update(vBody: BulkIn, vUser: dict = Depends(get_current_user)):
    vSet = vBody.model_dump(exclude_unset=True, exclude={"ids"})
    return run(lambda: {"Updated": svc.bulk_update(get_db(), vUser, vBody.ids, vSet)}, "Tamu diperbarui")


@router.post("/printed")
def mark_printed(vBody: PrintedIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: {"Updated": svc.mark_printed(get_db(), vUser, vBody.ids, vBody.printed)},
               "Ditandai sudah dicetak" if vBody.printed else "Tanda cetak dihapus")


@router.put("/{iGuestId}/poster-lang")
def set_poster_lang(iGuestId: int, vBody: LangIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.set_poster_lang(get_db(), vUser, iGuestId, vBody.posterLang), "Bahasa poster disimpan")


@router.post("/import")
def import_guests(vBody: ImportIn, vUser: dict = Depends(get_current_user)):
    aRows = [v.model_dump() for v in vBody.rows]
    return run(lambda: imp.import_guests(get_db(), vUser, aRows, vBody.dryRun), "Pratinjau impor" if vBody.dryRun else "Impor selesai")


@router.get("/{iGuestId}/responses")
def list_responses(iGuestId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: grp.list_responses(get_db(), iGuestId))


@router.delete("/responses/{iRespId}")
def delete_response(iRespId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: grp.delete_response(get_db(), vUser, iRespId), "Konfirmasi dihapus")
