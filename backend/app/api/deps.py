from typing import Iterator

from fastapi import Depends, Request

from app.container import Services
from app.errors import Forbidden, Unauthorized
from app.modules.auth.service import UserView
from app.shared.enums import Role


def get_services(request: Request) -> Iterator[Services]:
    state = request.app.state
    with state.session_factory() as session:
        yield Services(session, state.adapters, state.config)


def current_user(request: Request, sv: Services = Depends(get_services)) -> UserView:
    header = request.headers.get("authorization", "")
    if not header.lower().startswith("bearer "):
        raise Unauthorized("Sign in to continue")
    return sv.auth.user_from_token(header[7:].strip())


def require_admin(user: UserView = Depends(current_user)) -> UserView:
    if user.role != Role.ADMIN:
        raise Forbidden("Only admins can change settings")
    return user
