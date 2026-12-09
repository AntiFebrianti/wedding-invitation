# =========================
# RINGKASAN (MYWUDINV001): rekap tamu, pengiriman WA, RSVP, per kategori & per pihak
# Undangan grup: kehadiran dihitung dari isian anggota grup (TXNGRSVPS)
# =========================
from core.database import col
from services.content.content_service import load_config
from core.mapper import to_res
from services.guest.guest_group import group_stats


def overview(vDb) -> dict:
    aGuests = list(vDb[col("MSTGUESTS")].find({"BACTIVE": "Y"}))
    vCats = {v["ICATID"]: v["VCATNM"] for v in vDb[col("MSTCATEGRS")].find({"BACTIVE": "Y"})}

    vGroup = group_stats(vDb, [v["IGUESTID"] for v in aGuests if v.get("VGUESTTYPE") == "GROUP"])

    def summarize(aList: list[dict]) -> dict:
        aPerson = [v for v in aList if v.get("VGUESTTYPE") != "GROUP"]
        aGroupStat = [vGroup[v["IGUESTID"]] for v in aList if v.get("VGUESTTYPE") == "GROUP"]
        nAttend = [v for v in aPerson if v.get("VRSVPSTAT") == "HADIR"]
        aWa = [v for v in aList if v.get("VGUESTTYPE") == "GROUP" or v.get("VWANO")]   # tamu cetak (tanpa WA) tidak dikirim WA
        aPrint = [v for v in aList if v.get("BPRINT") == "Y"]
        return {
            "Total": len(aList),
            "Vip": sum(1 for v in aList if v.get("BVIP") == "Y"),
            "WaTotal": len(aWa),
            "WaPending": sum(1 for v in aWa if v.get("VWASTAT", "PENDING") == "PENDING"),
            "WaOpened": sum(1 for v in aWa if v.get("VWASTAT") == "OPENED"),
            "WaSent": sum(1 for v in aWa if v.get("VWASTAT") == "SENT"),
            "PrintTotal": len(aPrint),
            "Printed": sum(1 for v in aPrint if v.get("DPRINTED")),
            "InvOpened": sum(1 for v in aList if v.get("DINVOPEN")),
            "RsvpAttend": len(nAttend) + sum(g["RespAttend"] for g in aGroupStat),
            "RsvpDecline": sum(1 for v in aPerson if v.get("VRSVPSTAT") == "TIDAK_HADIR") + sum(g["RespDecline"] for g in aGroupStat),
            "RsvpNone": sum(1 for v in aPerson if not v.get("VRSVPSTAT")),
            "PaxAttend": sum(v.get("IRSVPPAX") or 0 for v in nAttend) + sum(g["RespPax"] for g in aGroupStat),
            "PaxInvited": sum(v.get("IMAXPAX") or 1 for v in aPerson),
            "Groups": len(aGroupStat),
            "GroupResp": sum(g["RespCount"] for g in aGroupStat),
        }

    aByCat = []
    for iCat, sName in vCats.items():
        aByCat.append({"CategoryId": iCat, "Name": sName, **summarize([v for v in aGuests if v.get("ICATID") == iCat])})
    aBySide = [{"Side": s, **summarize([v for v in aGuests if v.get("VSIDE") == s])} for s in ("BRIDE", "GROOM")]

    vCfg = load_config(vDb)
    return {
        "All": summarize(aGuests),
        "ByCategory": aByCat,
        "BySide": aBySide,
        "Wishes": vDb[col("TXNWISHES")].count_documents({"BHIDDEN": {"$ne": "Y"}}),
        "Event": to_res(vCfg, [("eventDate", "DEVENTDT", "d"), ("venueName", "VVENUENM", "s"), ("archived", "BARCHIVED", "b")]),
        "Catering": catering(aGuests, vGroup, vCfg),
    }


def catering(aGuests: list[dict], vGroup: dict, vCfg: dict) -> dict:
    """Perkiraan jumlah hadir untuk catering.
    - Perorangan belum konfirmasi  -> asumsi sesuai pendamping (Tanpa / Partner / Keluarga)
    - Perorangan konfirmasi hadir  -> jumlah yang diisi tamu; tidak hadir -> 0
    - Grup -> maks(jumlah hadir yang sudah dikonfirmasi anggota, perkiraan grup tsb): angka tidak turun drastis
      selama banyak anggota grup belum mengisi. Perkiraan per grup = NESTPAX (diisi saat tambah grup),
      grup lama tanpa NESTPAX memakai asumsi grup default.
    Souvenir: 1 per undangan perorangan yang tidak menolak + 1 per orang dari perkiraan grup, + cadangan %.
    """
    vAsm = {"NONE": vCfg.get("NASMSINGLE", 1), "PARTNER": vCfg.get("NASMPARTNER", 2), "FAMILY": vCfg.get("NASMFAMILY", 4)}
    nGroupAsm = vCfg.get("NASMGROUP", 50)
    vOut = {"Invitations": len(aGuests), "Persons": 0, "Groups": 0, "ConfirmedPax": 0, "Declined": 0,
            "Pending": 0, "PendingPax": 0, "GroupPax": 0, "EstimatedPax": 0, "SouvenirBase": 0,
            "Assumption": {"Single": vAsm["NONE"], "Partner": vAsm["PARTNER"], "Family": vAsm["FAMILY"], "Group": nGroupAsm}, "SouvenirReserve": vCfg.get("NSOUVRSV", 10)}
    for v in aGuests:
        if v.get("VGUESTTYPE") == "GROUP":
            vS = vGroup.get(v["IGUESTID"]) or {"RespCount": 0, "RespPax": 0, "RespDecline": 0}
            vOut["Groups"] += 1
            vOut["ConfirmedPax"] += vS["RespPax"]
            vOut["Declined"] += vS["RespDecline"]
            nGroupPax = max(vS["RespPax"], v.get("NESTPAX") or nGroupAsm)
            vOut["GroupPax"] += nGroupPax
            vOut["SouvenirBase"] += nGroupPax
            if not vS["RespCount"]:
                vOut["Pending"] += 1
            continue
        vOut["Persons"] += 1
        if v.get("VRSVPSTAT") != "TIDAK_HADIR":
            vOut["SouvenirBase"] += 1
        if v.get("VRSVPSTAT") == "HADIR":
            vOut["ConfirmedPax"] += v.get("IRSVPPAX") or 0
        elif v.get("VRSVPSTAT") == "TIDAK_HADIR":
            vOut["Declined"] += 1
        else:
            vOut["Pending"] += 1
            vOut["PendingPax"] += vAsm.get(v.get("VCOMPANION") or "NONE", 1)
    nPersonConfirmed = sum(v.get("IRSVPPAX") or 0 for v in aGuests if v.get("VGUESTTYPE") != "GROUP" and v.get("VRSVPSTAT") == "HADIR")
    vOut["EstimatedPax"] = nPersonConfirmed + vOut["PendingPax"] + vOut["GroupPax"]
    vOut["Souvenir"] = -(-vOut["SouvenirBase"] * (100 + vOut["SouvenirReserve"]) // 100)   # bulatkan ke atas
    return vOut
