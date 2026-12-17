# =========================
# ENDPOINT KONTEN & MEDIA (MYWUDINV004): /api/content
# =========================
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from core.auth_deps import get_current_user
from core.database import get_db
from core.media import sign_upload
from core.response import run
from services.content import content_service as svc


class ConfigIn(BaseModel):
    # Semua opsional: hanya field yang dikirim yang diubah
    hashtag: str | None = Field(default=None, max_length=40)
    domain: str | None = Field(default=None, max_length=80)
    eventDate: str | None = Field(default=None, max_length=10)
    akadStart: str | None = Field(default=None, max_length=5)
    akadEnd: str | None = Field(default=None, max_length=5)
    resepStart: str | None = Field(default=None, max_length=5)
    resepEnd: str | None = Field(default=None, max_length=5)
    venueName: str | None = Field(default=None, max_length=120)
    venueAddr: str | None = Field(default=None, max_length=300)
    mapsUrl: str | None = Field(default=None, max_length=500)
    liveUrl: str | None = Field(default=None, max_length=500)
    verseKey: str | None = Field(default=None, max_length=20)
    verseArb: str | None = Field(default=None, max_length=2000)
    verseArt: str | None = Field(default=None, max_length=2000)
    verseRef: str | None = Field(default=None, max_length=80)
    quoteKey: str | None = Field(default=None, max_length=20)
    quoteTxt: str | None = Field(default=None, max_length=600)
    hadithOn: bool | None = None
    hadithKey: str | None = Field(default=None, max_length=20)
    hadithArb: str | None = Field(default=None, max_length=2000)
    hadithArt: str | None = Field(default=None, max_length=2000)
    hadithRef: str | None = Field(default=None, max_length=80)
    coverUrls: list[str] | None = Field(default=None, max_length=5)
    bgUrls: list[str] | None = Field(default=None, max_length=3)
    musicId: int | None = None
    musicVol: int | None = Field(default=None, ge=0, le=100)
    waTpl: str | None = Field(default=None, max_length=3000)
    animMode: str | None = Field(default=None, max_length=4)
    glassMode: str | None = Field(default=None, max_length=5)
    archived: bool | None = None
    roomMode: bool | None = None
    roomMusicId: int | None = None
    asmSingle: int | None = Field(default=None, ge=0, le=20)
    asmPartner: int | None = Field(default=None, ge=0, le=20)
    asmFamily: int | None = Field(default=None, ge=0, le=20)
    asmGroup: int | None = Field(default=None, ge=0, le=500)
    souvRsv: int | None = Field(default=None, ge=0, le=50)
    posterPhoto: str | None = Field(default=None, max_length=600)
    albumUpload: bool | None = None
    albumView: bool | None = None
    albumFrame: bool | None = None
    albumKelUrl: str | None = Field(default=None, max_length=300)
    albumTmnUrl: str | None = Field(default=None, max_length=300)
    albumDrive: str | None = Field(default=None, max_length=10)
    theme: str | None = Field(default=None, max_length=10)


class CoupleIn(BaseModel):
    nickName: str | None = Field(default=None, max_length=30)
    fullName: str | None = Field(default=None, max_length=120)
    childOrder: str | None = Field(default=None, max_length=40)
    fatherName: str | None = Field(default=None, max_length=80)
    motherName: str | None = Field(default=None, max_length=80)
    igUrl: str | None = Field(default=None, max_length=200)
    photoUrl: str | None = Field(default=None, max_length=500)


class MusicIn(BaseModel):
    title: str = Field(max_length=100)
    audioUrl: str = Field(default="", max_length=500)


class MusicRangeIn(BaseModel):
    startSec: float = Field(default=0, ge=0, le=1800)
    endSec: float | None = Field(default=None, ge=0, le=1800)   # None = sampai habis


class SignIn(BaseModel):
    kind: str = Field(max_length=10)


router = APIRouter(prefix="/api/content", tags=["content"])


@router.get("")
def get_content(vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.content_out(get_db()))


@router.put("/config")
def update_config(vBody: ConfigIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.update_config(get_db(), vUser, vBody.model_dump(exclude_unset=True)), "Pengaturan disimpan")


@router.put("/couples/{sSide}")
def update_couple(sSide: str, vBody: CoupleIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.update_couple(get_db(), vUser, sSide, vBody.model_dump(exclude_unset=True)), "Data mempelai disimpan")


@router.post("/music")
def add_music(vBody: MusicIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_music(get_db(), vUser, None, vBody.model_dump()), "Musik ditambahkan")


@router.put("/music/{iMusicId}")
def update_music(iMusicId: int, vBody: MusicIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_music(get_db(), vUser, iMusicId, vBody.model_dump()), "Musik disimpan")


@router.put("/music/{iMusicId}/range")
def music_range(iMusicId: int, vBody: MusicRangeIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.set_music_range(get_db(), vUser, iMusicId, vBody.startSec, vBody.endSec), "Bagian lagu disimpan")


@router.delete("/music/{iMusicId}")
def delete_music(iMusicId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.delete_music(get_db(), vUser, iMusicId), "Musik dihapus")


@router.post("/media-sign")
def media_sign(vBody: SignIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: sign_upload(vBody.kind))
