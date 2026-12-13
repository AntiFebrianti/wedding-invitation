# =========================
# ENDPOINT EKSPOR: /api/export/{guests|template|backup|giftlog}
# =========================
from fastapi import APIRouter, Depends
from fastapi.responses import Response

from core.auth_deps import get_current_user
from core.audit import write_audit
from core.database import get_db
from core.response import res
from services.export import export_xlsx as svc
from services.giftlog.giftlog_xlsx import giftlog_report

router = APIRouter(prefix="/api/export", tags=["export"])
sXLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def _file(bData: bytes, sName: str, sType: str) -> Response:
    return Response(content=bData, media_type=sType, headers={"Content-Disposition": f'attachment; filename="{sName}"'})


@router.get("/{sWhat}")
def export(sWhat: str, vUser: dict = Depends(get_current_user)):
    vDb = get_db()
    if sWhat == "guests":
        vOut = _file(svc.guests_report(vDb), svc.file_name("Rekap_Tamu", "xlsx"), sXLSX)
    elif sWhat == "template":
        vOut = _file(svc.import_template(vDb), "Template_Impor_Tamu.xlsx", sXLSX)
    elif sWhat == "giftlog":
        vOut = _file(giftlog_report(vDb), svc.file_name("Daftar_Kado", "xlsx"), sXLSX)
    elif sWhat == "backup":
        vOut = _file(svc.backup_json(vDb), svc.file_name("Cadangan_Undangan", "json"), "application/json")
    else:
        return res(0, "Jenis ekspor tidak dikenal", None, 404)
    write_audit(vDb, vUser["IUSERID"], "EXPORT", sWhat.upper(), None)
    return vOut
