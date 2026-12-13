# =========================
# LAYANAN DAFTAR KADO & AMPLOP (MYWUDINV011) - dicatat setelah acara
# - Baris otomatis = semua tamu aktif dari Tamu & Kontak (tanpa tombol generate, tidak pernah dobel)
#   + tamu manual (datang tapi tidak ada di daftar undangan).
# - Isian kado disimpan per tamu di TXNGIFTRECS (IGUESTID) / per baris manual (IGUESTID = None).
# - Tamu yang dihapus dari Tamu & Kontak tetap tampil bila kadonya sudah dicatat (data tidak hilang).
# =========================
from core.audit import write_audit
from core.database import col
from core.errors import bad, not_found
from core.sequence import next_seq
from core.timeutil import iso, now_utc
from services.guest.guest_service import full_name

aTYPES = ("UANG", "TRANSFER", "KADO", "UANG_KADO")
vTYPE_TEXT = {"UANG": "Uang (amplop)", "TRANSFER": "Transfer", "KADO": "Kado (barang)", "UANG_KADO": "Uang + Kado", "": ""}


def _has_gift(v: dict | None) -> bool:
    return bool(v and (v.get("VGIFTTYPE") or v.get("NAMOUNT") or v.get("VGIFTDESC")))


def _gift(v: dict | None) -> dict:
    v = v or {}
    return {"Type": v.get("VGIFTTYPE") or "", "Amount": v.get("NAMOUNT") or 0, "Desc": v.get("VGIFTDESC") or "",
            "UpdatedAt": iso(v.get("DUPDATED"))}


def gift_rows(vDb) -> list[dict]:
    vCats = {v["ICATID"]: v["VCATNM"] for v in vDb[col("MSTCATEGRS")].find({})}
    aRecs = list(vDb[col("TXNGIFTRECS")].find({"BACTIVE": "Y"}))
    vByGuest = {v["IGUESTID"]: v for v in aRecs if v.get("IGUESTID") is not None}
    aGuests = list(vDb[col("MSTGUESTS")].find({"$or": [{"BACTIVE": "Y"}, {"IGUESTID": {"$in": list(vByGuest)}}]}).sort("IGUESTID", 1))
    aRows = []
    for g in aGuests:
        vRec = vByGuest.get(g["IGUESTID"])
        if g.get("BACTIVE") != "Y" and not _has_gift(vRec):
            continue
        aRows.append({"Key": f"G{g['IGUESTID']}", "GuestId": g["IGUESTID"], "RecId": None, "Manual": False,
                      "Name": full_name(g), "CatId": g.get("ICATID"), "Category": vCats.get(g.get("ICATID"), ""),
                      "IsGroup": g.get("VGUESTTYPE") == "GROUP", "Removed": g.get("BACTIVE") != "Y", **_gift(vRec)})
    for v in sorted((x for x in aRecs if x.get("IGUESTID") is None), key=lambda x: x["IGIFTRECID"]):
        aRows.append({"Key": f"M{v['IGIFTRECID']}", "GuestId": None, "RecId": v["IGIFTRECID"], "Manual": True,
                      "Name": v.get("VNAME", ""), "CatId": v.get("ICATID"), "Category": vCats.get(v.get("ICATID"), ""),
                      "IsGroup": False, "Removed": False, **_gift(v)})
    return aRows


def summary(aRows: list[dict]) -> dict:
    aDone = [r for r in aRows if r["Type"] or r["Amount"] or r["Desc"]]
    return {"Rows": len(aRows), "Recorded": len(aDone), "TotalAmount": sum(r["Amount"] for r in aRows),
            "Cash": sum(1 for r in aRows if r["Type"] in ("UANG", "UANG_KADO")),
            "Transfer": sum(1 for r in aRows if r["Type"] == "TRANSFER"),
            "Gifts": sum(1 for r in aRows if r["Type"] in ("KADO", "UANG_KADO"))}


def gift_list(vDb) -> dict:
    aRows = gift_rows(vDb)
    aCats = [{"CatId": v["ICATID"], "Name": v["VCATNM"]} for v in vDb[col("MSTCATEGRS")].find({"BACTIVE": "Y"}).sort("ISORTNO", 1)]
    return {"Rows": aRows, "Summary": summary(aRows), "Categories": aCats}


def _clean_gift(vBody: dict) -> dict:
    sType = str(vBody.get("type") or "").upper()
    if sType and sType not in aTYPES:
        raise bad("Jenis kado tidak dikenal")
    nAmount = int(vBody.get("amount") or 0)
    if nAmount < 0 or nAmount > 10_000_000_000:
        raise bad("Nominal tidak valid")
    return {"VGIFTTYPE": sType, "NAMOUNT": nAmount, "VGIFTDESC": str(vBody.get("desc") or "").strip()[:150]}


def _clean_manual(vDb, vBody: dict) -> dict:
    sName = str(vBody.get("name") or "").strip()
    if not sName:
        raise bad("Nama tamu wajib diisi")
    iCat = vBody.get("catId")
    if iCat is not None and not vDb[col("MSTCATEGRS")].find_one({"ICATID": iCat, "BACTIVE": "Y"}, {"_id": 1}):
        raise bad("Kategori tidak ditemukan")
    return {"VNAME": sName[:80], "ICATID": iCat}


def set_guest_gift(vDb, vUser: dict, iGuestId: int, vBody: dict) -> dict:
    if not vDb[col("MSTGUESTS")].find_one({"IGUESTID": iGuestId}, {"_id": 1}):
        raise not_found("Tamu")
    vSet = {**_clean_gift(vBody), "DUPDATED": now_utc(), "IUPDBY": vUser["IUSERID"]}
    vCol = vDb[col("TXNGIFTRECS")]
    if not vCol.update_one({"IGUESTID": iGuestId, "BACTIVE": "Y"}, {"$set": vSet}).matched_count:
        vCol.insert_one({"IGIFTRECID": next_seq(vDb, "SE_TXNGIFTRECS"), "IGUESTID": iGuestId, "BACTIVE": "Y",
                         "DCREATED": now_utc(), **vSet})
    return _row(vDb, f"G{iGuestId}")


def add_manual(vDb, vUser: dict, vBody: dict) -> dict:
    iId = next_seq(vDb, "SE_TXNGIFTRECS")
    vDb[col("TXNGIFTRECS")].insert_one({"IGIFTRECID": iId, "IGUESTID": None, "BACTIVE": "Y", "DCREATED": now_utc(),
                                         "DUPDATED": now_utc(), "IUPDBY": vUser["IUSERID"],
                                         **_clean_manual(vDb, vBody), **_clean_gift(vBody)})
    write_audit(vDb, vUser["IUSERID"], "CREATE", "TXNGIFTRECS", iId)
    return _row(vDb, f"M{iId}")


def update_manual(vDb, vUser: dict, iRecId: int, vBody: dict) -> dict:
    vSet = {**_clean_gift(vBody), "DUPDATED": now_utc(), "IUPDBY": vUser["IUSERID"]}
    if "name" in vBody:
        vSet.update(_clean_manual(vDb, vBody))
    if not vDb[col("TXNGIFTRECS")].update_one({"IGIFTRECID": iRecId, "IGUESTID": None, "BACTIVE": "Y"}, {"$set": vSet}).matched_count:
        raise not_found("Tamu manual")
    return _row(vDb, f"M{iRecId}")


def delete_manual(vDb, vUser: dict, iRecId: int) -> dict:
    if not vDb[col("TXNGIFTRECS")].update_one({"IGIFTRECID": iRecId, "IGUESTID": None, "BACTIVE": "Y"},
                                              {"$set": {"BACTIVE": "N", "DUPDATED": now_utc()}}).matched_count:
        raise not_found("Tamu manual")
    write_audit(vDb, vUser["IUSERID"], "DELETE", "TXNGIFTRECS", iRecId)
    return gift_list(vDb)


def clear_guest_gift(vDb, vUser: dict, iGuestId: int) -> dict:
    """Kosongkan catatan kado satu tamu undangan (tamu tetap ada di daftar)."""
    vDb[col("TXNGIFTRECS")].update_many({"IGUESTID": iGuestId, "BACTIVE": "Y"}, {"$set": {"BACTIVE": "N", "DUPDATED": now_utc()}})
    write_audit(vDb, vUser["IUSERID"], "CLEAR", "TXNGIFTRECS", iGuestId)
    return _row(vDb, f"G{iGuestId}")


def reset_all(vDb, vUser: dict) -> dict:
    """Kosongkan SEMUA catatan kado + hapus semua tamu manual (data uji coba)."""
    nDone = vDb[col("TXNGIFTRECS")].update_many({"BACTIVE": "Y"}, {"$set": {"BACTIVE": "N", "DUPDATED": now_utc()}}).modified_count
    write_audit(vDb, vUser["IUSERID"], "RESET", "TXNGIFTRECS", 0, {"rows": nDone})
    return gift_list(vDb)


def _row(vDb, sKey: str) -> dict:
    """Baris yang baru disimpan + ringkasan terbaru (frontend cukup mengganti satu baris)."""
    aRows = gift_rows(vDb)
    vRow = next((r for r in aRows if r["Key"] == sKey), None)
    return {"Row": vRow, "Summary": summary(aRows)}
