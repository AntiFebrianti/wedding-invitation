# =========================
# ENDPOINT KISAH & GALERI (MYWUDINV005): /api/stories
# =========================
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from core.auth_deps import get_current_user
from core.database import get_db
from core.response import run
from services.story import story_service as svc

router = APIRouter(prefix="/api/stories", tags=["stories"])


class StoryIn(BaseModel):
    year: str = Field(default="", max_length=10)
    title: str = Field(max_length=80)
    desc: str = Field(default="", max_length=600)


class PhotoItemIn(BaseModel):
    url: str = Field(max_length=500)
    caption: str = Field(default="", max_length=80)


class PhotosIn(BaseModel):
    items: list[PhotoItemIn] = Field(max_length=15)


class PhotoUpdIn(BaseModel):
    caption: str | None = Field(default=None, max_length=80)   # kosong/None = tidak diubah
    url: str | None = Field(default=None, max_length=600)      # URL sama + #fp=x,y (titik fokus)


class OrderIn(BaseModel):
    ids: list[int] = Field(max_length=50)


@router.get("")
def get_all(vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.all_out(get_db()))


@router.post("")
def add_story(vBody: StoryIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_story(get_db(), vUser, None, vBody.model_dump()), "Kisah ditambahkan")


@router.put("/{iStoryId}")
def update_story(iStoryId: int, vBody: StoryIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.save_story(get_db(), vUser, iStoryId, vBody.model_dump()), "Kisah disimpan")


@router.delete("/{iStoryId}")
def delete_story(iStoryId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.delete_story(get_db(), vUser, iStoryId), "Kisah dihapus")


@router.post("/photos")
def add_photos(vBody: PhotosIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.add_photos(get_db(), vUser, [v.model_dump() for v in vBody.items]), "Foto ditambahkan")


@router.put("/photos/{iPhotoId}")
def update_photo(iPhotoId: int, vBody: PhotoUpdIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.update_photo(get_db(), vUser, iPhotoId, vBody.caption, vBody.url), "Foto disimpan")


@router.delete("/photos/{iPhotoId}")
def delete_photo(iPhotoId: int, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.delete_photo(get_db(), vUser, iPhotoId), "Foto dihapus")


@router.put("/order/{sWhat}")
def reorder(sWhat: str, vBody: OrderIn, vUser: dict = Depends(get_current_user)):
    return run(lambda: svc.reorder(get_db(), vUser, sWhat, vBody.ids), "Urutan disimpan")
