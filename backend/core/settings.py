# =========================
# SETTINGS (dibaca dari .env di laptop / Environment Variables di Vercel)
# =========================
from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

aALLOWED_DB = ("DVMYWINV", "DBMYWINV")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_ENV: str = "development"
    MONGODB_URI: str
    MONGODB_DB: str = "DVMYWINV"
    JWT_SECRET_KEY: str
    FRONTEND_ORIGIN: str = "http://localhost:5173"
    APP_TIMEZONE: str = "Asia/Jakarta"
    # Cloudinary (unggah foto & musik langsung dari browser, ditandatangani backend)
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""
    CLOUDINARY_FOLDER: str = "undangan-anti-asep"
    # Kunci gerbang admin (kosong = tanpa gerbang). Lihat core/admin_gate.py
    ADMIN_GATE_KEY: str = ""

    # =========================
    # VALIDASI
    # =========================
    @field_validator("APP_ENV")
    @classmethod
    def _check_env(cls, sValue: str) -> str:
        if sValue not in ("development", "production"):
            raise ValueError("APP_ENV must be 'development' or 'production'")
        return sValue

    @field_validator("MONGODB_DB")
    @classmethod
    def _check_db(cls, sValue: str) -> str:
        if sValue not in aALLOWED_DB:
            raise ValueError(f"MONGODB_DB must be one of {aALLOWED_DB}")
        return sValue

    @field_validator("ADMIN_GATE_KEY")
    @classmethod
    def _check_gate(cls, sValue: str) -> str:
        sValue = (sValue or "").strip()
        if sValue and len(sValue) < 24:
            raise ValueError("ADMIN_GATE_KEY is too short (min 24 characters)")
        return sValue

    @field_validator("JWT_SECRET_KEY")
    @classmethod
    def _check_secret(cls, sValue: str) -> str:
        if len(sValue) < 32:
            raise ValueError("JWT_SECRET_KEY is too short (min 32 characters)")
        return sValue


@lru_cache
def get_settings() -> Settings:
    return Settings()
