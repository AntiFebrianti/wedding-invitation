# =========================
# LAYANAN KONTEN (MYWUDINV004): konfigurasi acara, mempelai, ayat/hadits/kutipan, media, musik
# - MSTCONFIGS hanya 1 dokumen (ICONFIGID = 1)
# - MSTCOUPLES 2 dokumen (VSIDE = BRIDE / GROOM)
# - MSTMUSICS daftar musik latar; yang dipakai = MSTCONFIGS.IMUSICID
# =========================
from core.audit import write_audit
from core.database import col
from core.errors import bad, not_found
from core.mapper import from_req, to_res
from core.sequence import next_seq
from core.timeutil import now_utc
from services.content import content_defaults as dft

iCONFIG_ID = 1
aSIDES = ("BRIDE", "GROOM")
nMAX_COVER = 5
nMAX_BG = 3

aCONFIG_FIELDS = [
    ("hashtag", "VHASHTAG", "s"), ("domain", "VDOMAIN", "s"), ("eventDate", "DEVENTDT", "d"),
    ("akadStart", "VAKADSTART", "s"), ("akadEnd", "VAKADEND", "s"),
    ("resepStart", "VRESEPSTART", "s"), ("resepEnd", "VRESEPEND", "s"),
    ("venueName", "VVENUENM", "s"), ("venueAddr", "VVENUEADDR", "s"),
    ("mapsUrl", "VMAPSURL", "s"), ("liveUrl", "VLIVEURL", "s"),
    ("verseKey", "VVERSEKEY", "s"), ("verseArb", "VVERSEARB", "s"), ("verseArt", "VVERSEART", "s"), ("verseRef", "VVERSEREF", "s"),
    ("quoteKey", "VQUOTEKEY", "s"), ("quoteTxt", "VQUOTETXT", "s"),
    ("hadithOn", "BHADITHON", "b"), ("hadithKey", "VHADITHKEY", "s"),
    ("hadithArb", "VHADITHARB", "s"), ("hadithArt", "VHADITHART", "s"), ("hadithRef", "VHADITHREF", "s"),
    ("coverUrls", "ACOVERURLS", "a"), ("bgUrls", "ABGURLS", "a"),
    ("musicId", "IMUSICID", "i"), ("musicVol", "NMUSICVOL", "i"),
    ("waTpl", "VWATPL", "s"), ("animMode", "VANIMMODE", "s"), ("glassMode", "VGLASSMODE", "s"),
    ("archived", "BARCHIVED", "b"),
    ("roomMode", "BROOMMODE", "b"),   # Mode Interaktif (ruangan Betawi) sebagai pilihan tamu
    ("roomMusicId", "IROOMMUSICID", "i"),   # musik khusus Mode Interaktif; kosong/0 = sama dengan versi biasa
    # Asumsi jumlah orang untuk tamu yang belum konfirmasi (rekap catering)
    ("asmSingle", "NASMSINGLE", "i"), ("asmPartner", "NASMPARTNER", "i"), ("asmFamily", "NASMFAMILY", "i"), ("asmGroup", "NASMGROUP", "i"),
    ("souvRsv", "NSOUVRSV", "i"),   # cadangan souvenir (%)
    ("posterPhoto", "VPOSTERPHOTO", "s"),   # foto berdua untuk undangan cetak/poster (+ #fp titik fokus)
    # Album tamu (MYWUDINV010): unggah dibuka, album terlihat di aplikasi, link folder Google Drive per kelompok
    ("albumUpload", "BALBUMUP", "b"), ("albumView", "BALBUMVIEW", "b"), ("albumFrame", "BALBUMFRAME", "b"),
    ("albumKelUrl", "VALBUMKELURL", "s"), ("albumTmnUrl", "VALBUMTMNURL", "s"),
    ("albumDrive", "VALBUMDRIVE", "s"),   # akses tombol Google Drive: AUTO (H+1 s/d H+30) / OPEN / CLOSED
    ("theme", "VTHEME", "s"),   # tema warna undangan tamu: DEFAULT (biru gelap) / BLUSH (Romantic Blush: ivory & navy)
]
aCOUPLE_FIELDS = [
    ("nickName", "VNICKNM", "s"), ("fullName", "VFULLNM", "s"), ("childOrder", "VCHILDORD", "s"),
    ("fatherName", "VFATHERNM", "s"), ("motherName", "VMOTHERNM", "s"), ("igUrl", "VIGURL", "s"), ("photoUrl", "VPHOTOURL", "s"),
]


# =========================
# KONFIGURASI
# =========================
def default_config() -> dict:
    return {
        "ICONFIGID": iCONFIG_ID, "VHASHTAG": "#AntiAsep", "VDOMAIN": "", "DEVENTDT": None,
        "VAKADSTART": "08:00", "VAKADEND": "10:00", "VRESEPSTART": "11:00", "VRESEPEND": "14:00",
        "VVENUENM": "", "VVENUEADDR": "", "VMAPSURL": "", "VLIVEURL": "",
        "VVERSEKEY": dft.sDEFAULT_VERSE, "VVERSEARB": "", "VVERSEART": "", "VVERSEREF": "",
        "VQUOTEKEY": "q1", "VQUOTETXT": "", "BHADITHON": "Y", "VHADITHKEY": "h1",
        "VHADITHARB": "", "VHADITHART": "", "VHADITHREF": "",
        "ACOVERURLS": [], "ABGURLS": [], "IMUSICID": None, "NMUSICVOL": 60,
        "VWATPL": dft.sDEFAULT_TEMPLATE, "VANIMMODE": "SOFT", "VGLASSMODE": "BLUR", "BARCHIVED": "N", "BROOMMODE": "N", "IROOMMUSICID": None,
        "NASMSINGLE": 1, "NASMPARTNER": 2, "NASMFAMILY": 4, "NASMGROUP": 50, "NSOUVRSV": 10, "VPOSTERPHOTO": "",
        "BALBUMUP": "N", "BALBUMVIEW": "N", "BALBUMFRAME": "Y", "VALBUMKELURL": "", "VALBUMTMNURL": "", "VALBUMDRIVE": "AUTO",
        "VTHEME": "DEFAULT",
    }


def load_config(vDb) -> dict:
    vDoc = vDb[col("MSTCONFIGS")].find_one({"ICONFIGID": iCONFIG_ID})
    return {**default_config(), **(vDoc or {})}


def config_out(vDb) -> dict:
    return to_res(load_config(vDb), aCONFIG_FIELDS)


def _check_url(sValue: str, sLabel: str) -> None:
    """Link yang tampil/diklik di undangan wajib http(s): mencegah javascript:/data: dan link setengah jadi."""
    if sValue and not sValue.lower().startswith(("https://", "http://")):
        raise bad(f"{sLabel} harus diawali https://")


def update_config(vDb, vUser: dict, vBody: dict) -> dict:
    vSet = from_req(vBody, aCONFIG_FIELDS)
    for sKey, sLabel in (("VMAPSURL", "Link Google Maps"), ("VLIVEURL", "Link live streaming"), ("VPOSTERPHOTO", "Foto poster"),
                         ("VALBUMKELURL", "Link Drive Keluarga"), ("VALBUMTMNURL", "Link Drive Teman")):
        if sKey in vSet:
            _check_url(vSet[sKey], sLabel)
    for sKey in ("ACOVERURLS", "ABGURLS"):
        for sUrl in vSet.get(sKey) or []:
            _check_url(sUrl, "Link foto")
    if "ACOVERURLS" in vSet and len(vSet["ACOVERURLS"]) > nMAX_COVER:
        raise bad(f"Foto sampul maksimal {nMAX_COVER}")
    if "ABGURLS" in vSet and len(vSet["ABGURLS"]) > nMAX_BG:
        raise bad(f"Foto latar maksimal {nMAX_BG}")
    if "VANIMMODE" in vSet and vSet["VANIMMODE"] not in ("SOFT", "OFF"):
        raise bad("animMode harus SOFT atau OFF")
    if "VALBUMDRIVE" in vSet and vSet["VALBUMDRIVE"] not in ("AUTO", "OPEN", "CLOSED"):
        raise bad("albumDrive harus AUTO, OPEN atau CLOSED")
    if "VTHEME" in vSet and vSet["VTHEME"] not in ("DEFAULT", "BLUSH"):
        raise bad("theme harus DEFAULT atau BLUSH")
    if "VGLASSMODE" in vSet and vSet["VGLASSMODE"] not in ("BLUR", "FLAT"):
        raise bad("glassMode harus BLUR atau FLAT")
    if "VVERSEKEY" in vSet and vSet["VVERSEKEY"] not in (*dft.vVERSES, "custom"):
        raise bad("Ayat tidak dikenal")
    if "VHADITHKEY" in vSet and vSet["VHADITHKEY"] not in (*dft.vHADITHS, "custom"):
        raise bad("Hadits tidak dikenal")
    for sKey, nMax in (("NASMSINGLE", 20), ("NASMPARTNER", 20), ("NASMFAMILY", 20), ("NASMGROUP", 500), ("NSOUVRSV", 50)):
        if sKey in vSet and not 0 <= (vSet[sKey] or 0) <= nMax:
            raise bad(f"Asumsi / cadangan harus 0-{nMax}")
    if "NMUSICVOL" in vSet:
        vSet["NMUSICVOL"] = max(0, min(100, vSet["NMUSICVOL"] or 0))
    for sKey in ("IMUSICID", "IROOMMUSICID"):
        if vSet.get(sKey) and not vDb[col("MSTMUSICS")].find_one({"IMUSICID": vSet[sKey], "BACTIVE": "Y"}):
            raise not_found("Musik")
    for sKey in ("VAKADSTART", "VAKADEND", "VRESEPSTART", "VRESEPEND"):
        if sKey in vSet and vSet[sKey] and not _is_hhmm(vSet[sKey]):
            raise bad("Jam harus berformat HH:MM")
    vSet["DUPDATED"] = now_utc()
    vDb[col("MSTCONFIGS")].update_one(
        {"ICONFIGID": iCONFIG_ID},
        {"$set": vSet, "$setOnInsert": {k: v for k, v in default_config().items() if k not in vSet}},
        upsert=True,
    )
    write_audit(vDb, vUser["IUSERID"], "UPDATE", "MSTCONFIGS", iCONFIG_ID, sorted(vSet))
    return config_out(vDb)


def _is_hhmm(sValue: str) -> bool:
    aPart = sValue.split(":")
    return len(aPart) == 2 and all(x.isdigit() for x in aPart) and int(aPart[0]) < 24 and int(aPart[1]) < 60


# =========================
# MEMPELAI
# =========================
def couples_out(vDb) -> dict:
    vOut = {}
    for sSide in aSIDES:
        vDoc = vDb[col("MSTCOUPLES")].find_one({"VSIDE": sSide}) or {}
        vOut[sSide] = {"Side": sSide, **to_res(vDoc, aCOUPLE_FIELDS)}
    return vOut


def update_couple(vDb, vUser: dict, sSide: str, vBody: dict) -> dict:
    sSide = sSide.upper()
    if sSide not in aSIDES:
        raise bad("Pihak harus BRIDE atau GROOM")
    vSet = from_req(vBody, aCOUPLE_FIELDS)
    if "VNICKNM" in vSet and not vSet["VNICKNM"]:
        raise bad("Nama panggilan wajib diisi")
    if "VPHOTOURL" in vSet:
        _check_url(vSet["VPHOTOURL"], "Link foto")
    vCur = vDb[col("MSTCOUPLES")].find_one({"VSIDE": sSide})
    if vCur:
        vDb[col("MSTCOUPLES")].update_one({"VSIDE": sSide}, {"$set": vSet})
        iId = vCur["ICOUPLEID"]
    else:
        iId = next_seq(vDb, "SE_MSTCOUPLES")
        vDb[col("MSTCOUPLES")].insert_one({"ICOUPLEID": iId, "VSIDE": sSide, **from_req({}, aCOUPLE_FIELDS, False), **vSet})
    write_audit(vDb, vUser["IUSERID"], "UPDATE", "MSTCOUPLES", iId, sorted(vSet))
    return couples_out(vDb)


# =========================
# MUSIK LATAR
# =========================
# NSTARTSEC / NENDSEC = bagian lagu yang diputar (detik). Kosong = dari awal / sampai habis.
nMAX_TRACK_SEC = 1800


def _music_res(vDoc: dict) -> dict:
    return {"MusicId": vDoc["IMUSICID"], "Title": vDoc.get("VTITLE", ""), "AudioUrl": vDoc.get("VAUDIOURL", ""),
            "SortNo": vDoc.get("ISORTNO", 0), "StartSec": vDoc.get("NSTARTSEC") or 0, "EndSec": vDoc.get("NENDSEC")}


def music_out(vDb) -> list[dict]:
    return [_music_res(v) for v in vDb[col("MSTMUSICS")].find({"BACTIVE": "Y"}).sort("ISORTNO", 1)]


def save_music(vDb, vUser: dict, iMusicId: int | None, vBody: dict) -> list[dict]:
    sTitle = str(vBody.get("title") or "").strip()
    sUrl = str(vBody.get("audioUrl") or "").strip()
    if not sTitle:
        raise bad("Judul musik wajib diisi")
    if sUrl and not sUrl.startswith("https://"):
        raise bad("Link audio harus https://")
    if iMusicId:
        vOld = vDb[col("MSTMUSICS")].find_one({"IMUSICID": iMusicId, "BACTIVE": "Y"})
        if not vOld:
            raise not_found("Musik")
        vOps = {"$set": {"VTITLE": sTitle, "VAUDIOURL": sUrl}}
        if sUrl != vOld.get("VAUDIOURL", ""):
            vOps["$unset"] = {"NSTARTSEC": "", "NENDSEC": ""}   # file baru -> potongan lama tidak berlaku
        vDb[col("MSTMUSICS")].update_one({"IMUSICID": iMusicId}, vOps)
    else:
        iMusicId = next_seq(vDb, "SE_MSTMUSICS")
        nSort = vDb[col("MSTMUSICS")].count_documents({}) + 1
        vDb[col("MSTMUSICS")].insert_one({"IMUSICID": iMusicId, "VTITLE": sTitle, "VAUDIOURL": sUrl, "ISORTNO": nSort, "BACTIVE": "Y"})
    write_audit(vDb, vUser["IUSERID"], "SAVE", "MSTMUSICS", iMusicId, {"title": sTitle})
    return music_out(vDb)


def set_music_range(vDb, vUser: dict, iMusicId: int, nStart: float | None, nEnd: float | None) -> list[dict]:
    """Atur bagian lagu yang diputar di undangan. File asli tidak dipotong."""
    nStart = round(float(nStart or 0), 1)
    nEnd = round(float(nEnd), 1) if nEnd not in (None, "") else None
    if not 0 <= nStart < nMAX_TRACK_SEC or (nEnd is not None and not nStart + 5 <= nEnd <= nMAX_TRACK_SEC):
        raise bad("Bagian lagu tidak valid (minimal 5 detik)")
    vOps = {"$set": {"NSTARTSEC": nStart}}
    if nEnd is None:
        vOps["$unset"] = {"NENDSEC": ""}
    else:
        vOps["$set"]["NENDSEC"] = nEnd
    if not vDb[col("MSTMUSICS")].update_one({"IMUSICID": iMusicId, "BACTIVE": "Y"}, vOps).matched_count:
        raise not_found("Musik")
    write_audit(vDb, vUser["IUSERID"], "SAVE", "MSTMUSICS", iMusicId, {"start": nStart, "end": nEnd})
    return music_out(vDb)


def delete_music(vDb, vUser: dict, iMusicId: int) -> list[dict]:
    vRes = vDb[col("MSTMUSICS")].update_one({"IMUSICID": iMusicId}, {"$set": {"BACTIVE": "N"}})
    if not vRes.matched_count:
        raise not_found("Musik")
    vDb[col("MSTCONFIGS")].update_one({"ICONFIGID": iCONFIG_ID, "IMUSICID": iMusicId}, {"$set": {"IMUSICID": None}})
    write_audit(vDb, vUser["IUSERID"], "DELETE", "MSTMUSICS", iMusicId)
    return music_out(vDb)


# =========================
# SEMUA KONTEN UNTUK HALAMAN ADMIN
# =========================
def content_out(vDb) -> dict:
    return {
        "Config": config_out(vDb),
        "Couples": couples_out(vDb),
        "Music": music_out(vDb),
        "Library": {"Verses": dft.vVERSES, "Hadiths": dft.vHADITHS, "Quotes": dft.vQUOTES, "DefaultTemplate": dft.sDEFAULT_TEMPLATE},
    }
