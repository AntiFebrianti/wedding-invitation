# =========================
# FORMAT RESPONS STANDAR
# { "Status": 1|0, "Message": "...", "Data": ... }
# =========================
from typing import Any

from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse

from core.errors import AppError


def res(nStatus: int, sMessage: str, aData: Any = None, nHttp: int = 200) -> JSONResponse:
    return JSONResponse(
        status_code=nHttp,
        content=jsonable_encoder({"Status": nStatus, "Message": sMessage, "Data": aData}),
    )


def run(fnAction, sOk: str = "OK") -> JSONResponse:
    """Jalankan aksi service; AppError -> {Status:0} dengan kode HTTP-nya."""
    try:
        vData = fnAction()
    except AppError as vError:
        return res(0, vError.sMessage, None, vError.nHttp)
    return res(1, sOk, vData)
