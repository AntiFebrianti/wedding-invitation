# =========================
# INISIALISASI DATABASE UNDANGAN (MYWUDINV)
# Membuat collection, index (penamaan BRD), konfigurasi awal, kategori, mempelai, dan daftar judul musik.
# Aman dijalankan berulang kali (idempotent): yang sudah ada tidak diubah.
# Jalankan dari folder backend:  python -m scripts.init_db
# =========================
import sys

from pymongo import ASCENDING, IndexModel
from pymongo.errors import CollectionInvalid, OperationFailure, PyMongoError

from core.database import col, get_db
from core.sequence import next_seq
from core.settings import get_settings
from services.content import content_defaults as dft
from services.content.content_service import default_config


def _ix(sName: str, aFields: list[str], **vOpts) -> IndexModel:
    return IndexModel([(sField, ASCENDING) for sField in aFields], name=sName, **vOpts)


bACTIVE = {"BACTIVE": "Y"}
# (identifikasi, field PK, nama index PK, index tambahan)
aSCHEMA = [
    ("MSTUSERS", "IUSERID", "MUDUSER_PK", [_ix("MUDUSER_UK_1", ["VUSERNAME"], unique=True)]),
    ("MSTCONFIGS", "ICONFIGID", "MUDCONFG_PK", []),
    ("MSTCOUPLES", "ICOUPLEID", "MUDCOUPL_PK", [_ix("MUDCOUPL_UK_1", ["VSIDE"], unique=True)]),
    ("MSTCATEGRS", "ICATID", "MUDCATEG_PK", [_ix("MUDCATEG_UK_1", ["VCATNM"], unique=True, partialFilterExpression=bACTIVE)]),
    ("MSTSENDERS", "ISENDERID", "MUDSENDR_PK", []),
    ("MSTGUESTS", "IGUESTID", "MUDGUEST_PK", [
        _ix("MUDGUEST_UK_1", ["VTOKEN"], unique=True),
        # Grup WhatsApp tidak punya VWANO -> hanya dokumen bernomor yang dicek unik
        _ix("MUDGUEST_UK_2", ["VWANO"], unique=True, partialFilterExpression={"BACTIVE": "Y", "VWANO": {"$type": "string"}}),
        _ix("IX_MSTGUESTS_UDINV_1", ["ICATID", "VWASTAT"]),
        _ix("IX_MSTGUESTS_UDINV_2", ["VSIDE"]),
    ]),
    ("TXNGRSVPS", "IGRSVPID", "XUDGRSVP_PK", [
        _ix("IX_TXNGRSVPS_UDINV_1", ["IGUESTID"]),
        _ix("XUDGRSVP_UK_1", ["VRESPKEY"], unique=True),
    ]),
    ("TXNWISHES", "IWISHID", "XUDWISH_PK", [_ix("IX_TXNWISHES_UDINV_1", ["IGUESTID"]), _ix("IX_TXNWISHES_UDINV_2", ["DCREATED"])]),
    ("MSTSTORIES", "ISTORYID", "MUDSTORY_PK", []),
    ("MSTPHOTOS", "IPHOTOID", "MUDPHOTO_PK", []),
    ("MSTGIFTACCS", "IACCID", "MUDGFACC_PK", []),
    ("MSTADDRS", "IADDRID", "MUDADDR_PK", [_ix("MUDADDR_UK_1", ["VSIDE"], unique=True)]),
    ("MSTMUSICS", "IMUSICID", "MUDMUSIC_PK", []),
    # Album foto tamu (MYWUDINV010) & daftar kado (MYWUDINV011)
    ("TXNGPHOTOS", "IGPHOTOID", "XUDGPHOT_PK", [
        _ix("XUDGPHOT_UK_1", ["VPUBID"], unique=True),
        _ix("IX_TXNGPHOTOS_UDINV_1", ["VGROUP", "BHIDDEN", "IGPHOTOID"]),
    ]),
    ("TXNGIFTRECS", "IGIFTRECID", "XUDGFREC_PK", [_ix("IX_TXNGIFTRECS_UDINV_1", ["IGUESTID", "BACTIVE"])]),
    ("LOGAUDITS", "IAUDITID", "LUDAUDIT_PK", [_ix("IX_LOGAUDITS_UDINV_1", ["DLOGDT"])]),
    ("MSTSEQS", "VSEQNM", "MUDSEQ_PK", []),
]


def _ensure_index(vCol, vIdx: IndexModel) -> None:
    """Buat index; jika index bernama sama sudah ada dengan aturan lama (versi sebelumnya), hapus lalu buat ulang."""
    try:
        vCol.create_indexes([vIdx])
    except OperationFailure as vError:
        if vError.code not in (85, 86):   # IndexOptionsConflict / IndexKeySpecsConflict
            raise
        vCol.drop_index(vIdx.document["name"])
        vCol.create_indexes([vIdx])
        print(f"      index {vIdx.document['name']} diperbarui")


def main() -> int:
    vCfg = get_settings()
    vDb = get_db()
    print(f"Database: {vCfg.MONGODB_DB} ({vCfg.APP_ENV})")
    try:
        aExisting = set(vDb.list_collection_names())
        for sIdent, sPk, sPkName, aIdx in aSCHEMA:
            sName = col(sIdent)
            if sName not in aExisting:
                try:
                    vDb.create_collection(sName)
                except CollectionInvalid:
                    pass
            for vIdx in [_ix(sPkName, [sPk], unique=True), *aIdx]:
                _ensure_index(vDb[sName], vIdx)
            print(f"  OK  {sName}")

        # Konfigurasi awal (1 dokumen)
        if not vDb[col("MSTCONFIGS")].find_one({"ICONFIGID": 1}):
            vDb[col("MSTCONFIGS")].insert_one(default_config())
            print("  + konfigurasi awal")
        # Mempelai
        for sSide, sNick in (("BRIDE", "Anti"), ("GROOM", "Asep")):
            if not vDb[col("MSTCOUPLES")].find_one({"VSIDE": sSide}):
                vDb[col("MSTCOUPLES")].insert_one({
                    "ICOUPLEID": next_seq(vDb, "SE_MSTCOUPLES"), "VSIDE": sSide, "VNICKNM": sNick, "VFULLNM": sNick,
                    "VCHILDORD": "", "VFATHERNM": "", "VMOTHERNM": "", "VIGURL": "", "VPHOTOURL": ""})
                print(f"  + mempelai {sNick}")
        # Kategori
        if not vDb[col("MSTCATEGRS")].count_documents({}):
            for nIdx, sName in enumerate(dft.aDEFAULT_CATEGORIES, start=1):
                vDb[col("MSTCATEGRS")].insert_one({"ICATID": next_seq(vDb, "SE_MSTCATEGRS"), "VCATNM": sName, "ISORTNO": nIdx, "BACTIVE": "Y"})
            print("  + kategori awal")
        # Judul musik (file audio diunggah dari admin)
        if not vDb[col("MSTMUSICS")].count_documents({}):
            for nIdx, sTitle in enumerate(dft.aDEFAULT_MUSIC, start=1):
                vDb[col("MSTMUSICS")].insert_one({"IMUSICID": next_seq(vDb, "SE_MSTMUSICS"), "VTITLE": sTitle, "VAUDIOURL": "",
                                                  "ISORTNO": nIdx, "BACTIVE": "Y"})
            print("  + daftar judul musik")
    except PyMongoError as vError:
        print(f"GAGAL: {vError}")
        return 1
    print("Selesai. Buat akun admin: python -m scripts.create_user")
    return 0


if __name__ == "__main__":
    sys.exit(main())
