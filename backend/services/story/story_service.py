# =========================
# LAYANAN KISAH & GALERI (MYWUDINV005)
# - Kisah: timeline tahun + judul + cerita
# - Galeri: maks. 15 foto (URL Cloudinary), urutan bisa diatur
# =========================
import re

from core.audit import write_audit
from core.database import col
from core.errors import bad, not_found
from core.sequence import next_seq

nMAX_PHOTOS = 15


def stories_out(vDb) -> list[dict]:
    return [{"StoryId": v["ISTORYID"], "Year": v.get("VYEAR", ""), "Title": v.get("VTITLE", ""), "Desc": v.get("VDESC", ""),
             "SortNo": v.get("ISORTNO", 0)} for v in vDb[col("MSTSTORIES")].find({}).sort([("ISORTNO", 1), ("ISTORYID", 1)])]


def photos_out(vDb) -> list[dict]:
    return [{"PhotoId": v["IPHOTOID"], "Url": v.get("VPHOTOURL", ""), "Caption": v.get("VCAPTION", ""), "SortNo": v.get("ISORTNO", 0)}
            for v in vDb[col("MSTPHOTOS")].find({}).sort([("ISORTNO", 1), ("IPHOTOID", 1)])]


def all_out(vDb) -> dict:
    return {"Stories": stories_out(vDb), "Photos": photos_out(vDb), "MaxPhotos": nMAX_PHOTOS}


def save_story(vDb, vUser: dict, iStoryId: int | None, vBody: dict) -> dict:
    vSet = {"VYEAR": str(vBody.get("year") or "").strip()[:10], "VTITLE": str(vBody.get("title") or "").strip()[:80],
            "VDESC": str(vBody.get("desc") or "").strip()[:600]}
    if not vSet["VTITLE"]:
        raise bad("Judul kisah wajib diisi")
    if iStoryId:
        if not vDb[col("MSTSTORIES")].update_one({"ISTORYID": iStoryId}, {"$set": vSet}).matched_count:
            raise not_found("Kisah")
    else:
        iStoryId = next_seq(vDb, "SE_MSTSTORIES")
        vSet["ISORTNO"] = vDb[col("MSTSTORIES")].count_documents({}) + 1
        vDb[col("MSTSTORIES")].insert_one({"ISTORYID": iStoryId, **vSet})
    write_audit(vDb, vUser["IUSERID"], "SAVE", "MSTSTORIES", iStoryId)
    return all_out(vDb)


def delete_story(vDb, vUser: dict, iStoryId: int) -> dict:
    if not vDb[col("MSTSTORIES")].delete_one({"ISTORYID": iStoryId}).deleted_count:
        raise not_found("Kisah")
    write_audit(vDb, vUser["IUSERID"], "DELETE", "MSTSTORIES", iStoryId)
    return all_out(vDb)


def add_photos(vDb, vUser: dict, aItems: list[dict]) -> dict:
    nHave = vDb[col("MSTPHOTOS")].count_documents({})
    if nHave + len(aItems) > nMAX_PHOTOS:
        raise bad(f"Galeri maksimal {nMAX_PHOTOS} foto (sisa {nMAX_PHOTOS - nHave})")
    for vItem in aItems:
        sUrl = str(vItem.get("url") or "").strip()
        if not sUrl.startswith("https://"):
            raise bad("URL foto harus https://")
        nHave += 1
        iId = next_seq(vDb, "SE_MSTPHOTOS")
        vDb[col("MSTPHOTOS")].insert_one({"IPHOTOID": iId, "VPHOTOURL": sUrl,
                                          "VCAPTION": str(vItem.get("caption") or "").strip()[:80], "ISORTNO": nHave})
    write_audit(vDb, vUser["IUSERID"], "ADD", "MSTPHOTOS", None, {"count": len(aItems)})
    return all_out(vDb)


def _base(sUrl: str) -> str:
    return (sUrl or "").split("#", 1)[0]


def update_photo(vDb, vUser: dict, iPhotoId: int, sCaption: str | None, sUrl: str | None = None) -> dict:
    """Ubah keterangan dan/atau titik fokus (#fp=x,y di akhir URL). File foto tidak boleh diganti lewat sini."""
    vDoc = vDb[col("MSTPHOTOS")].find_one({"IPHOTOID": iPhotoId})
    if not vDoc:
        raise not_found("Foto")
    vSet = {}
    if sCaption is not None:
        vSet["VCAPTION"] = sCaption.strip()[:80]
    if sUrl is not None:
        if _base(sUrl) != _base(vDoc.get("VPHOTOURL", "")) or not re.fullmatch(r"(#fp=\d{1,3},\d{1,3})?", sUrl[len(_base(sUrl)):]):
            raise bad("Titik fokus tidak valid")
        vSet["VPHOTOURL"] = sUrl
    if vSet:
        vDb[col("MSTPHOTOS")].update_one({"IPHOTOID": iPhotoId}, {"$set": vSet})
    return all_out(vDb)


def delete_photo(vDb, vUser: dict, iPhotoId: int) -> dict:
    if not vDb[col("MSTPHOTOS")].delete_one({"IPHOTOID": iPhotoId}).deleted_count:
        raise not_found("Foto")
    write_audit(vDb, vUser["IUSERID"], "DELETE", "MSTPHOTOS", iPhotoId)
    return all_out(vDb)


def reorder(vDb, vUser: dict, sWhat: str, aIds: list[int]) -> dict:
    if sWhat not in ("photos", "stories"):
        raise bad("Jenis urutan harus photos atau stories")
    sCol, sKey = ("MSTPHOTOS", "IPHOTOID") if sWhat == "photos" else ("MSTSTORIES", "ISTORYID")
    for nIdx, iId in enumerate(aIds, start=1):
        vDb[col(sCol)].update_one({sKey: int(iId)}, {"$set": {"ISORTNO": nIdx}})
    write_audit(vDb, vUser["IUSERID"], "REORDER", sCol, None, {"ids": aIds})
    return all_out(vDb)
