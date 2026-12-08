# =========================
# LAYANAN WEDDING GIFT (MYWUDINV006): rekening/e-wallet per mempelai + alamat kirim kado
# =========================
from core.audit import write_audit
from core.database import col
from core.errors import bad, not_found
from core.sequence import next_seq

aSIDES = ("BRIDE", "GROOM")


def accounts_out(vDb) -> list[dict]:
    return [{"AccId": v["IACCID"], "Side": v["VSIDE"], "BankName": v.get("VBANKNM", ""), "AccNo": v.get("VACCNO", ""),
             "HolderName": v.get("VHOLDERNM", ""), "QrUrl": v.get("VQRURL", ""), "SortNo": v.get("ISORTNO", 0)}
            for v in vDb[col("MSTGIFTACCS")].find({}).sort([("VSIDE", 1), ("ISORTNO", 1)])]


def addresses_out(vDb) -> dict:
    vOut = {}
    for sSide in aSIDES:
        v = vDb[col("MSTADDRS")].find_one({"VSIDE": sSide}) or {}
        vOut[sSide] = {"Side": sSide, "ReceiverName": v.get("VRECVNM", ""), "Phone": v.get("VPHONE", ""), "Address": v.get("VADDRESS", "")}
    return vOut


def all_out(vDb) -> dict:
    return {"Accounts": accounts_out(vDb), "Addresses": addresses_out(vDb)}


def _side(sValue) -> str:
    sSide = str(sValue or "").upper()
    if sSide not in aSIDES:
        raise bad("Pihak harus BRIDE atau GROOM")
    return sSide


def save_account(vDb, vUser: dict, iAccId: int | None, vBody: dict) -> dict:
    vSet = {"VSIDE": _side(vBody.get("side")), "VBANKNM": str(vBody.get("bankName") or "").strip()[:40],
            "VACCNO": str(vBody.get("accNo") or "").strip()[:40], "VHOLDERNM": str(vBody.get("holderName") or "").strip()[:80],
            "VQRURL": str(vBody.get("qrUrl") or "").strip()}
    if not vSet["VBANKNM"] or not vSet["VACCNO"] or not vSet["VHOLDERNM"]:
        raise bad("Bank, nomor, dan atas nama wajib diisi")
    if vSet["VQRURL"] and not vSet["VQRURL"].startswith("https://"):
        raise bad("URL QR harus https://")
    if iAccId:
        if not vDb[col("MSTGIFTACCS")].update_one({"IACCID": iAccId}, {"$set": vSet}).matched_count:
            raise not_found("Rekening")
    else:
        iAccId = next_seq(vDb, "SE_MSTGIFTACCS")
        vSet["ISORTNO"] = vDb[col("MSTGIFTACCS")].count_documents({"VSIDE": vSet["VSIDE"]}) + 1
        vDb[col("MSTGIFTACCS")].insert_one({"IACCID": iAccId, **vSet})
    write_audit(vDb, vUser["IUSERID"], "SAVE", "MSTGIFTACCS", iAccId)
    return all_out(vDb)


def delete_account(vDb, vUser: dict, iAccId: int) -> dict:
    if not vDb[col("MSTGIFTACCS")].delete_one({"IACCID": iAccId}).deleted_count:
        raise not_found("Rekening")
    write_audit(vDb, vUser["IUSERID"], "DELETE", "MSTGIFTACCS", iAccId)
    return all_out(vDb)


def save_address(vDb, vUser: dict, sSide: str, vBody: dict) -> dict:
    sSide = _side(sSide)
    vSet = {"VRECVNM": str(vBody.get("receiverName") or "").strip()[:80], "VPHONE": str(vBody.get("phone") or "").strip()[:20],
            "VADDRESS": str(vBody.get("address") or "").strip()[:400]}
    vCur = vDb[col("MSTADDRS")].find_one({"VSIDE": sSide})
    if vCur:
        vDb[col("MSTADDRS")].update_one({"VSIDE": sSide}, {"$set": vSet})
    else:
        vDb[col("MSTADDRS")].insert_one({"IADDRID": next_seq(vDb, "SE_MSTADDRS"), "VSIDE": sSide, **vSet})
    write_audit(vDb, vUser["IUSERID"], "SAVE", "MSTADDRS", None, {"side": sSide})
    return all_out(vDb)
