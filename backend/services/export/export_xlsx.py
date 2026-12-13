# =========================
# EKSPOR: rekap tamu (.xlsx), template impor (.xlsx), cadangan (.json)
# File dibuat di memori (BytesIO) karena Vercel tidak punya disk tetap.
# =========================
import io
import json

import xlsxwriter

from core.database import col
from core.timeutil import now_wib, to_wib_text
from services.guest.guest_group import group_stats
from services.guest.guest_service import full_name

# Kolom template impor (urutan baku, sama dengan pembaca di frontend). '*' = wajib.
aIMPORT_COLS = [
    ("Nama Kontak*", "Bedul SB", "Nama seperti di kontak HP"),
    ("Nama di Undangan", "Bedul", "Kosong = pakai Nama Kontak"),
    ("Nomor WhatsApp*", "081234567801", "Boleh 08…, 628…, atau +62…"),
    ("Kategori", "Teman", "Harus sama dengan kategori di aplikasi"),
    ("Pihak", "Asep", "Nama panggilan mempelai (atau Pria / Wanita)"),
    ("Agama", "Muslim", "Muslim / Non-Muslim"),
    ("Tipe Tamu", "Regular", "Regular / VIP"),
    ("Pendamping", "Partner", "Partner / Keluarga / Tanpa"),
]
vSTATUS_TEXT = {"PENDING": "Belum dikirim", "OPENED": "Dibuka, belum dikonfirmasi", "SENT": "Terkirim"}
vRSVP_TEXT = {"HADIR": "Hadir", "TIDAK_HADIR": "Tidak hadir", None: "Belum konfirmasi"}


def _book() -> tuple[io.BytesIO, xlsxwriter.Workbook, dict]:
    vBuf = io.BytesIO()
    # strings_to_formulas=False: teks dari tamu (mis. ucapan "=HYPERLINK(...)") tidak boleh menjadi rumus Excel
    vBook = xlsxwriter.Workbook(vBuf, {"in_memory": True, "strings_to_formulas": False, "strings_to_urls": False})
    vFmt = {
        "head": vBook.add_format({"bold": True, "bg_color": "#0F172A", "font_color": "#FFFFFF", "border": 1}),
        "note": vBook.add_format({"italic": True, "font_color": "#64748B", "text_wrap": True}),
        "text": vBook.add_format({"num_format": "@"}),
    }
    return vBuf, vBook, vFmt


def import_template(vDb) -> bytes:
    vBuf, vBook, vFmt = _book()
    vSheet = vBook.add_worksheet("Tamu")
    aCats = [v["VCATNM"] for v in vDb[col("MSTCATEGRS")].find({"BACTIVE": "Y"}).sort("ISORTNO", 1)]
    aNicks = [v["VNICKNM"] for v in vDb[col("MSTCOUPLES")].find({}) if v.get("VNICKNM")]
    for nCol, (sHead, sEx, _) in enumerate(aIMPORT_COLS):
        vSheet.write(0, nCol, sHead, vFmt["head"])
        vSheet.write_string(1, nCol, sEx, vFmt["text"])
        vSheet.set_column(nCol, nCol, 22, vFmt["text"] if nCol == 2 else None)
    vSheet.freeze_panes(1, 0)
    # Pilihan dropdown agar tidak salah ketik (baris 2-1000)
    vLists = {3: aCats, 4: aNicks + ["Pria", "Wanita"], 5: ["Muslim", "Non-Muslim"], 6: ["Regular", "VIP"],
              7: ["Partner", "Keluarga", "Tanpa"]}
    for nCol, aVals in vLists.items():
        if aVals:
            vSheet.data_validation(1, nCol, 999, nCol, {"validate": "list", "source": aVals[:30]})
    vNote = vBook.add_worksheet("Petunjuk")
    vNote.set_column(0, 0, 22)
    vNote.set_column(1, 1, 60)
    vNote.write_row(0, 0, ["Kolom", "Keterangan"], vFmt["head"])
    for nRow, (sHead, _, sTip) in enumerate(aIMPORT_COLS, start=1):
        vNote.write_row(nRow, 0, [sHead, sTip])
    vNote.write(len(aIMPORT_COLS) + 2, 0, "Jangan ubah urutan atau nama kolom di sheet Tamu. Hapus baris contoh sebelum mengisi.",
                vFmt["note"])
    vBook.close()
    return vBuf.getvalue()


def guests_report(vDb) -> bytes:
    vBuf, vBook, vFmt = _book()
    vSheet = vBook.add_worksheet("Rekap Tamu")
    vCats = {v["ICATID"]: v["VCATNM"] for v in vDb[col("MSTCATEGRS")].find({})}
    vSenders = {v["ISENDERID"]: v["VLABEL"] for v in vDb[col("MSTSENDERS")].find({})}
    vNick = {v["VSIDE"]: v.get("VNICKNM") or v["VSIDE"] for v in vDb[col("MSTCOUPLES")].find({})}
    aGuests = list(vDb[col("MSTGUESTS")].find({"BACTIVE": "Y"}).sort("IGUESTID", 1))
    vGroup = group_stats(vDb, [v["IGUESTID"] for v in aGuests if v.get("VGUESTTYPE") == "GROUP"])
    aHead = ["No", "Tipe", "Nama di Undangan", "Nama Kontak / Grup", "Nomor WA", "Kategori", "Pihak", "Agama", "VIP",
             "Status WA", "Dikirim via", "Waktu Terkirim", "Link Dibuka", "RSVP", "Jumlah Hadir", "Waktu RSVP", "Token"]
    vSheet.write_row(0, 0, aHead, vFmt["head"])
    nLast = 0
    for nRow, v in enumerate(aGuests, start=1):
        vG = vGroup.get(v["IGUESTID"])
        sRsvp = f"Grup: {vG['RespCount']} konfirmasi, {vG['RespAttend']} hadir" if vG else vRSVP_TEXT.get(v.get("VRSVPSTAT"), "")
        vSheet.write_row(nRow, 0, [
            nRow, "Grup" if vG else "Perorangan", full_name(v), v.get("VCONTACTNM", ""), v.get("VWANO", ""), vCats.get(v.get("ICATID"), ""),
            vNick.get(v.get("VSIDE"), ""), "Muslim" if v.get("VRELIGION") == "MUSLIM" else "Non-Muslim",
            "Ya" if v.get("BVIP") == "Y" else "", vSTATUS_TEXT.get(v.get("VWASTAT"), ""),
            vSenders.get(v.get("ISENDERID"), ""), to_wib_text(v.get("DWASENT")), to_wib_text(v.get("DINVOPEN")),
            sRsvp, vG["RespPax"] if vG else v.get("IRSVPPAX") or 0, to_wib_text(v.get("DRSVPDT")), v.get("VTOKEN", ""),
        ])
        nLast = nRow
    vSheet.set_column(0, 0, 5)
    vSheet.set_column(1, 16, 18)
    vSheet.freeze_panes(1, 2)
    vSheet.autofilter(0, 0, max(1, nLast), len(aHead) - 1)

    vGrp = vBook.add_worksheet("RSVP Grup")
    vGrp.write_row(0, 0, ["Grup", "Nama Pengisi", "Status", "Jumlah Orang", "Waktu"], vFmt["head"])
    vNames = {v["IGUESTID"]: full_name(v) for v in aGuests}
    for nRow, v in enumerate(vDb[col("TXNGRSVPS")].find({"IGUESTID": {"$in": list(vGroup)}}).sort([("IGUESTID", 1), ("DCREATED", 1)]), start=1):
        vGrp.write_row(nRow, 0, [vNames.get(v["IGUESTID"], ""), v.get("VRESPNM", ""), vRSVP_TEXT.get(v.get("VRSVPSTAT"), ""),
                                 v.get("IRSVPPAX") or 0, to_wib_text(v.get("DUPDATED") or v.get("DCREATED"))])
    vGrp.set_column(0, 1, 28)
    vGrp.set_column(2, 4, 16)

    _catering_sheet(vBook, vFmt, vDb)

    vWish = vBook.add_worksheet("Ucapan")
    vWish.write_row(0, 0, ["Nama", "Ucapan", "Disembunyikan", "Waktu"], vFmt["head"])
    for nRow, v in enumerate(vDb[col("TXNWISHES")].find({}).sort("DCREATED", 1), start=1):
        vWish.write_row(nRow, 0, [v.get("VWISHNM", ""), v.get("VWISHTXT", ""), "Ya" if v.get("BHIDDEN") == "Y" else "",
                                  to_wib_text(v.get("DCREATED"))])
    vWish.set_column(0, 0, 28)
    vWish.set_column(1, 1, 70)
    vWish.set_column(2, 3, 18)
    vBook.close()
    return vBuf.getvalue()


def _catering_sheet(vBook, vFmt: dict, vDb) -> None:
    """Rekap catering: konfirmasi diganti angka asli, yang belum konfirmasi memakai asumsi per jenis undangan."""
    from services.overview.overview_service import overview   # impor di sini agar tidak saling impor saat start
    c = overview(vDb)["Catering"]
    a = c["Assumption"]
    vSheet = vBook.add_worksheet("Rekap Catering")
    vSheet.set_column(0, 0, 52)
    vSheet.set_column(1, 1, 14)
    vSheet.write_row(0, 0, ["Keterangan", "Jumlah"], vFmt["head"])
    aRows = [
        ("Jumlah undangan (perorangan + grup)", c["Invitations"]),
        ("   Perorangan", c["Persons"]),
        ("   Grup WhatsApp", c["Groups"]),
        ("Orang sudah konfirmasi hadir", c["ConfirmedPax"]),
        ("Konfirmasi tidak hadir", c["Declined"]),
        ("Undangan belum konfirmasi", c["Pending"]),
        ("Asumsi orang dari perorangan yang belum konfirmasi", c["PendingPax"]),
        ("Perkiraan dari grup (maks. konfirmasi / perkiraan grup)", c["GroupPax"]),
        ("PERKIRAAN TOTAL HADIR", c["EstimatedPax"]),
        ("", ""),
        ("Souvenir: undangan perorangan (kecuali tidak hadir) + orang dari grup", c["SouvenirBase"]),
        (f"PERKIRAAN SOUVENIR (+ cadangan {c['SouvenirReserve']}%)", c["Souvenir"]),
    ]
    for nRow, (sLabel, nVal) in enumerate(aRows, start=1):
        vSheet.write_row(nRow, 0, [sLabel, nVal])
    vSheet.write(len(aRows) + 2, 0, f"Asumsi belum konfirmasi: Tanpa pendamping {a['Single']}, Partner {a['Partner']}, "
                 f"Keluarga {a['Family']}, Grup default {a['Group']} orang (grup yang punya perkiraan sendiri memakai angkanya). Belum termasuk cadangan dari vendor catering.", vFmt["note"])


aBACKUP_COLS = ["MSTCONFIGS", "MSTCOUPLES", "MSTCATEGRS", "MSTSENDERS", "MSTGUESTS", "TXNGRSVPS", "TXNWISHES", "MSTSTORIES",
                "MSTPHOTOS", "MSTGIFTACCS", "MSTADDRS", "MSTMUSICS", "TXNGPHOTOS", "TXNGIFTRECS"]


def backup_json(vDb) -> bytes:
    """Cadangan semua data (tanpa akun admin & password). Simpan file ini di tempat aman: berisi nomor WA tamu."""
    vOut = {"App": "MYWUDINV", "CreatedAtWib": now_wib().isoformat(), "Collections": {}}
    for sIdent in aBACKUP_COLS:
        vOut["Collections"][sIdent] = [{k: val for k, val in v.items() if k != "_id"} for v in vDb[col(sIdent)].find({})]
    return json.dumps(vOut, default=str, ensure_ascii=False, indent=1).encode("utf-8")


def file_name(sBase: str, sExt: str) -> str:
    return f"{sBase}_{now_wib().strftime('%Y%m%d_%H%M')}.{sExt}"
