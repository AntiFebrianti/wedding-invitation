# =========================
# ARSIP ALBUM TAMU -> LAPTOP (lalu unggah ke Google Drive)
# Jalankan dari folder backend:
#   python -m scripts.download_album                  -> unduh foto ASLI yang tampil ke ./album_tamu/Keluarga & ./album_tamu/Teman
#   python -m scripts.download_album --out D:\Album   -> folder tujuan lain
#   python -m scripts.download_album --purge          -> SETELAH foto diunggah ke Drive: hapus semua file album di Cloudinary
#                                                        (kuota kembali untuk undangan) + data album di database
# Foto yang disembunyikan admin tidak diunduh. File yang sudah ada dilewati, jadi aman dijalankan ulang.
# Memakai MONGODB_URI / MONGODB_DB / CLOUDINARY_* dari backend/.env (pastikan menunjuk database yang benar).
# =========================
import argparse
import re
import sys
import urllib.request
from pathlib import Path

from core.database import col, get_db
from core.media import destroy_image
from core.settings import get_settings
from core.timeutil import tz_app

vFOLDER = {"KELUARGA": "Keluarga", "TEMAN": "Teman"}


def _safe(sText: str) -> str:
    return re.sub(r"[^A-Za-z0-9 _-]", "", sText or "").strip()[:30] or "tamu"


def download(vDb, vOut: Path) -> int:
    aDocs = list(vDb[col("TXNGPHOTOS")].find({"BHIDDEN": {"$ne": "Y"}}).sort("IGPHOTOID", 1))
    print(f"{len(aDocs)} foto di database {get_settings().MONGODB_DB}")
    nNew = nFail = 0
    for v in aDocs:
        vDir = vOut / vFOLDER.get(v["VGROUP"], "Lainnya")
        vDir.mkdir(parents=True, exist_ok=True)
        sExt = v["VURL"].rsplit(".", 1)[-1].lower()
        sTime = v["DCREATED"].astimezone(tz_app()).strftime("%H%M") if v.get("DCREATED") else "0000"
        vFile = vDir / f"{v['IGPHOTOID']:04d}_{sTime}_{_safe(v.get('VUPNAME'))}.{sExt}"
        if vFile.exists():
            continue
        try:
            with urllib.request.urlopen(v["VURL"], timeout=60) as vRes:
                vFile.write_bytes(vRes.read())
            nNew += 1
            print(f"  ok   {vFile.relative_to(vOut)}")
        except Exception as vError:  # noqa: BLE001 - lanjut ke foto berikutnya, laporkan di akhir
            nFail += 1
            print(f"  GAGAL {v['IGPHOTOID']}: {vError!r}")
    print(f"\nSelesai: {nNew} baru, {nFail} gagal. Folder: {vOut.resolve()}")
    if nFail:
        print("Jalankan ulang perintah yang sama untuk mencoba foto yang gagal.")
    return 1 if nFail else 0


def purge(vDb) -> int:
    vCfg = vDb[col("MSTCONFIGS")].find_one({"ICONFIGID": 1}) or {}
    if vCfg.get("BALBUMUP") == "Y" or vCfg.get("BALBUMVIEW") == "Y":
        print("Tutup dulu 'Unggah foto' dan sembunyikan 'Album terlihat di aplikasi' di menu Album Tamu.")
        return 1
    aDocs = list(vDb[col("TXNGPHOTOS")].find({}))
    print(f"Akan MENGHAPUS {len(aDocs)} file album dari Cloudinary dan databasenya ({get_settings().MONGODB_DB}).")
    print("Pastikan semua foto sudah ada di Google Drive.")
    if input("Ketik HAPUS untuk lanjut: ").strip() != "HAPUS":
        print("Dibatalkan.")
        return 1
    nFail = 0
    for v in aDocs:
        if destroy_image(v["VPUBID"]):
            vDb[col("TXNGPHOTOS")].delete_one({"IGPHOTOID": v["IGPHOTOID"]})
        else:
            nFail += 1
            print(f"  GAGAL hapus {v['VPUBID']}")
    print(f"Selesai. {len(aDocs) - nFail} dihapus, {nFail} gagal (jalankan ulang untuk mencoba lagi).")
    return 1 if nFail else 0


def main() -> int:
    vArg = argparse.ArgumentParser(description="Arsip album foto tamu")
    vArg.add_argument("--out", default="album_tamu", help="Folder tujuan unduhan")
    vArg.add_argument("--purge", action="store_true", help="Hapus file album di Cloudinary (setelah diarsipkan)")
    vOpt = vArg.parse_args()
    vDb = get_db()
    return purge(vDb) if vOpt.purge else download(vDb, Path(vOpt.out))


if __name__ == "__main__":
    sys.exit(main())
