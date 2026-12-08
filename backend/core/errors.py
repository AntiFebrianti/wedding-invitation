# =========================
# ERROR BISNIS STANDAR (dibalas sebagai {Status:0, Message} oleh core.response.run)
# =========================


class AppError(Exception):
    def __init__(self, nHttp: int, sMessage: str):
        super().__init__(sMessage)
        self.nHttp = nHttp
        self.sMessage = sMessage


def bad(sMessage: str) -> AppError:
    return AppError(400, sMessage)


def not_found(sWhat: str = "Data") -> AppError:
    return AppError(404, f"{sWhat} tidak ditemukan")
