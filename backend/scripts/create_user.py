# =========================
# BUAT / RESET AKUN ADMIN
# Jalankan dari folder backend:  python -m scripts.create_user
# Password diketik (tidak tampil di layar) dan disimpan sebagai hash bcrypt.
# =========================
import getpass
import sys

from core.database import col, get_db
from core.security import check_password_policy, hash_secret, sALLOWED_SYMBOLS
from core.sequence import next_seq
from core.timeutil import now_utc


def main() -> int:
    vDb = get_db()
    sUser = input("Username (huruf kecil, mis. asep): ").strip().lower()
    if not sUser.isalnum():
        print("Username hanya huruf dan angka")
        return 1
    sName = input("Nama tampilan (mis. Asep): ").strip() or sUser.title()
    print(f"Password: min. 8 karakter, huruf + angka + 1 simbol dari {sALLOWED_SYMBOLS}")
    sPass = getpass.getpass("Password: ")
    aErr = check_password_policy(sPass)
    if aErr:
        print("Password ditolak: " + "; ".join(aErr))
        return 1
    if getpass.getpass("Ulangi password: ") != sPass:
        print("Password tidak sama")
        return 1

    vCur = vDb[col("MSTUSERS")].find_one({"VUSERNAME": sUser})
    if vCur:
        vDb[col("MSTUSERS")].update_one({"IUSERID": vCur["IUSERID"]}, {"$set": {
            "VDISPNAME": sName, "VPASSHASH": hash_secret(sPass), "BACTIVE": "Y", "IFAILCNT": 0, "DLOCKUNTIL": None, "AACTIVEJTI": []}})
        print(f"Akun '{sUser}' diperbarui (password direset, semua sesi dikeluarkan)")
    else:
        vDb[col("MSTUSERS")].insert_one({
            "IUSERID": next_seq(vDb, "SE_MSTUSERS"), "VUSERNAME": sUser, "VDISPNAME": sName, "VPASSHASH": hash_secret(sPass),
            "IFAILCNT": 0, "DLOCKUNTIL": None, "AACTIVEJTI": [], "BACTIVE": "Y", "DCREATED": now_utc(), "DLASTACTV": None})
        print(f"Akun '{sUser}' dibuat")
    return 0


if __name__ == "__main__":
    sys.exit(main())
