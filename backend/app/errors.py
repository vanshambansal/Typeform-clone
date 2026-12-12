from dataclasses import dataclass, field


@dataclass
class AppError(Exception):
    code: str
    message: str
    status: int = 422
    field_errors: list[dict] = field(default_factory=list)
    current_revision: int | None = None

    def body(self) -> dict:
        error = {"code": self.code, "message": self.message, "field_errors": self.field_errors}
        if self.current_revision is not None:
            error["current_revision"] = self.current_revision
        return {"error": error}
