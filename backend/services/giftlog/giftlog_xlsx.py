# =========================
# EKSPOR DAFTAR KADO & AMPLOP (.xlsx): sheet "Daftar Kado" + "Ringkasan"
# =========================
from services.export.export_xlsx import _book
from services.giftlog.giftlog_service import gift_rows, summary, vTYPE_TEXT


def giftlog_report(vDb) -> bytes:
    vBuf, vBook, vFmt = _book()
    vMoney = vBook.add_format({"num_format": "#,##0"})
    vBold = vBook.add_format({"bold": True})
    vBoldMoney = vBook.add_format({"bold": True, "num_format": "#,##0"})
    aRows = gift_rows(vDb)
    vSheet = vBook.add_worksheet("Daftar Kado")
    aHead = ["No", "Nama", "Kategori", "Sumber", "Jenis", "Nominal (Rp)", "Keterangan Kado"]
    vSheet.write_row(0, 0, aHead, vFmt["head"])
    for nRow, r in enumerate(aRows, start=1):
        sSrc = "Tamu manual" if r["Manual"] else ("Dihapus dari daftar tamu" if r["Removed"] else ("Grup" if r["IsGroup"] else "Daftar undangan"))
        vSheet.write_row(nRow, 0, [nRow, r["Name"], r["Category"], sSrc, vTYPE_TEXT.get(r["Type"], "")])
        vSheet.write_number(nRow, 5, r["Amount"], vMoney)
        vSheet.write_string(nRow, 6, r["Desc"])
    nLast = len(aRows)
    vSheet.write(nLast + 1, 4, "Total", vBold)
    vSheet.write_formula(nLast + 1, 5, f"=SUM(F2:F{nLast + 1})", vBoldMoney, sum(r["Amount"] for r in aRows))
    vSheet.set_column(0, 0, 5)
    vSheet.set_column(1, 1, 34)
    vSheet.set_column(2, 4, 18)
    vSheet.set_column(5, 5, 16)
    vSheet.set_column(6, 6, 40)
    vSheet.freeze_panes(1, 2)
    vSheet.autofilter(0, 0, max(1, nLast), len(aHead) - 1)

    v = summary(aRows)
    vSum = vBook.add_worksheet("Ringkasan")
    vSum.set_column(0, 0, 32)
    vSum.set_column(1, 1, 18)
    for nRow, (sLabel, nVal, bMoney) in enumerate([
        ("Total uang (amplop + transfer)", v["TotalAmount"], True), ("Amplop uang", v["Cash"], False),
        ("Transfer", v["Transfer"], False), ("Kado barang", v["Gifts"], False),
        ("Tamu tercatat", v["Recorded"], False), ("Total baris", v["Rows"], False)]):
        vSum.write(nRow, 0, sLabel, vBold)
        vSum.write_number(nRow, 1, nVal, vMoney if bMoney else None)
    vBook.close()
    return vBuf.getvalue()
