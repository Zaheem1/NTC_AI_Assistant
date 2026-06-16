from dataclasses import dataclass

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.security import decode_token

bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class CurrentUser:
    username: str
    department: str
    roles: list[str]

    @property
    def is_admin(self) -> bool:
        return "admin" in self.roles


def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> CurrentUser:
    if creds is None or not creds.credentials:
        raise HTTPException(status_code=401, detail="Missing bearer token")
    try:
        payload = decode_token(creds.credentials)
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid token") from e

    return CurrentUser(
        username=str(payload.get("sub", "")),
        department=str(payload.get("dept", "IT")),
        roles=list(payload.get("roles") or ["user"]),
    )


def require_admin(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required")
    return user
