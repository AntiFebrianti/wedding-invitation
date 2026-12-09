# =========================
# IMPOR TAMU MASSAL (Excel / vCard / Contact Picker)
# Frontend membaca file -> mengirim baris JSON. Backend memeriksa tiap baris:
#   OK        : siap disimpan
#   DUPLICATE : nomor WA sudah ada di daftar tamu (dilewati)
#   DUP_FILE  : nomor WA muncul lebih dari sekali di file (baris berikutnya dilewati)
#   INVALID   : data salah (alasan di Message)
# dryRun = true hanya memeriksa (pratinjau); false menyimpan baris OK.
# =========================
from core.audit import write_audit
from core.database import col
from core.errors import AppError, bad
from services.guest.guest_service import clean_guest, insert_guest
from services.settings.settings_service import norm_phone

nMAX_ROWS = 1000

vSIDE_WORDS = {"bride": "BRIDE", "wanita": "BRIDE", "perempuan": "BRIDE", "groom": "GROOM", "pria": "GROOM", "laki-laki": "GROOM"}
vCOMP_WORDS = {"partner": "PARTNER", "pasangan": "PARTNER", "family": "FAMILY", "keluarga": "FAMILY",
               "tanpa": "NONE", "none": "NONE", "sendiri": "NONE", "": "NONE"}


def _side(sValue: str, vNick: dict) -> str:
    sKey = (sValue or "").strip().lower()
    if sKey in vNick:
        return vNick[sKey]
    return vSIDE_WORDS.get(sKey, sKey.upper())


def _religion(sValue: str) -> str:
    sKey = (sValue or "Muslim").strip().lower().replace("-", "").replace(" ", "")
    return "NONMUSLIM" if sKey in ("nonmuslim", "non", "nonislam") else "MUSLIM" if sKey in ("muslim", "islam", "") else sKey.upper()


def import_guests(vDb, vUser: dict, aRows: list[dict], bDryRun: bool) -> dict:
    if not aRows:
        raise bad("Tidak ada baris untuk diimpor")
    if len(aRows) > nMAX_ROWS:
        raise bad(f"Maksimal {nMAX_ROWS} baris sekali impor")

    vCats = {v["VCATNM"].strip().lower(): v["ICATID"] for v in vDb[col("MSTCATEGRS")].find({"BACTIVE": "Y"})}
    vNick = {}
    for v in vDb[col("MSTCOUPLES")].find({}):
        if v.get("VNICKNM"):
            vNick[v["VNICKNM"].strip().lower()] = v["VSIDE"]
    vExisting = {v["VWANO"] for v in vDb[col("MSTGUESTS")].find({"BACTIVE": "Y"}, {"VWANO": 1}) if v.get("VWANO")}

    aResult, vSeen, nSaved = [], set(), 0
    for nIdx, vRow in enumerate(aRows, start=1):
        sWa = norm_phone(vRow.get("waNo"))
        vOut = {"Row": nIdx, "ContactName": str(vRow.get("contactName") or "").strip(), "WaNo": sWa}
        if sWa and sWa in vSeen:
            aResult.append({**vOut, "Status": "DUP_FILE", "Message": "Nomor muncul lebih dari sekali di file"})
            continue
        if sWa and sWa in vExisting:
            aResult.append({**vOut, "Status": "DUPLICATE", "Message": "Nomor sudah ada di daftar tamu"})
            continue
        sCat = str(vRow.get("category") or "").strip().lower()
        iCat = vCats.get(sCat) if sCat else next(iter(vCats.values()), None)
        if iCat is None:
            aResult.append({**vOut, "Status": "INVALID", "Message": f"Kategori '{vRow.get('category')}' belum ada di aplikasi"})
            continue
        sComp = vCOMP_WORDS.get(str(vRow.get("companion") or "").strip().lower(), "INVALID")
        vBody = {
            "contactName": vRow.get("contactName"), "displayName": vRow.get("displayName"), "waNo": sWa,
            "categoryId": iCat, "side": _side(vRow.get("side"), vNick), "religion": _religion(vRow.get("religion")),
            "vip": str(vRow.get("type") or "").strip().upper() == "VIP", "companion": sComp,
            "maxPax": vRow.get("maxPax") or None,
        }
        try:
            vFields = clean_guest(vDb, vBody, bNeedWa=True)
        except AppError as vError:
            aResult.append({**vOut, "Status": "INVALID", "Message": vError.sMessage})
            continue
        vSeen.add(sWa)
        if not bDryRun:
            insert_guest(vDb, vFields)
            vExisting.add(sWa)
            nSaved += 1
        aResult.append({**vOut, "Status": "OK", "Message": "Disimpan" if not bDryRun else "Siap diimpor"})

    if not bDryRun and nSaved:
        write_audit(vDb, vUser["IUSERID"], "IMPORT", "MSTGUESTS", None, {"saved": nSaved, "rows": len(aRows)})
    vCount = {}
    for v in aResult:
        vCount[v["Status"]] = vCount.get(v["Status"], 0) + 1
    return {"DryRun": bDryRun, "Saved": nSaved, "Count": vCount, "Rows": aResult}
