# =========================
# SEQUENCE (SE_<IDENT>), disimpan di MYWUDINV_MSTSEQS: { VSEQNM: "SE_MSTGUESTS", ISEQVAL: 5 }
# =========================
from pymongo import ReturnDocument
from pymongo.database import Database

from core.database import col


def next_seq(vDb: Database, sSeqName: str) -> int:
    # Atomik: aman walaupun dua request mengambil nomor bersamaan
    vDoc = vDb[col("MSTSEQS")].find_one_and_update(
        {"VSEQNM": sSeqName},
        {"$inc": {"ISEQVAL": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return int(vDoc["ISEQVAL"])
