# =========================
# ENDPOINT LOGIN ADMIN (/api/auth)
# =========================
from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field

from core.auth_deps import get_current_user
from core.database import get_db
from core.errors import AppError
from core.response import res
from core.security import cookie_params, sCOOKIE_NAME
from services.auth import auth_service as svc

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginIn(BaseModel):
    username: str = Field(max_length=40)
    password: str = Field(max_length=64)


@router.post("/login")
def login(vBody: LoginIn):
    try:
        vMe, sToken = svc.login(get_db(), vBody.username, vBody.password)
    except AppError as vError:
        return res(0, vError.sMessage, None, vError.nHttp)
    vResponse = res(1, "Login berhasil", vMe)
    vResponse.set_cookie(value=sToken, **cookie_params())
    return vResponse


@router.get("/me")
def me(vUser: dict = Depends(get_current_user)):
    return res(1, "OK", svc.me_out(vUser))


@router.post("/logout")
def logout(vRequest: Request, vUser: dict = Depends(get_current_user)):
    svc.logout(get_db(), vUser, getattr(vRequest.state, "sJti", ""))
    vRequest.state.sNewToken = None
    vResponse = res(1, "Logout berhasil")
    vResponse.delete_cookie(sCOOKIE_NAME, path="/")
    return vResponse
