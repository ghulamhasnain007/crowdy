import uuid
from dataclasses import dataclass
from datetime import timedelta

import bcrypt
import jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import Unauthorized, ValidationFailed
from app.modules.auth.models import User
from app.shared.db_types import utcnow
from app.shared.enums import Role


@dataclass(frozen=True)
class UserView:
    id: uuid.UUID
    email: str
    role: str


class AuthService:
    def __init__(self, session: Session, jwt_secret: str, jwt_minutes: int = 480):
        self.session, self.secret, self.minutes = session, jwt_secret, jwt_minutes

    def create_user(self, email: str, password: str, role: Role = Role.REVIEWER) -> UserView:
        email = email.strip().lower()
        if len(password) < 8:
            raise ValidationFailed("Password must be at least 8 characters")
        if self.session.scalar(select(User).where(User.email == email)):
            raise ValidationFailed("A user with this email already exists")
        user = User(email=email, password_hash=bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode(), role=role)
        self.session.add(user)
        self.session.flush()
        return UserView(user.id, user.email, user.role)

    def ensure_admin(self, email: str, password: str) -> None:
        if email and password and not self.session.scalar(select(User).where(User.email == email.strip().lower())):
            self.create_user(email, password, Role.ADMIN)

    def login(self, email: str, password: str) -> tuple[str, UserView]:
        user = self.session.scalar(select(User).where(User.email == email.strip().lower()))
        if not user or not user.is_active or not bcrypt.checkpw(password.encode(), user.password_hash.encode()):
            raise Unauthorized("Email or password is incorrect")
        payload = {"sub": str(user.id), "exp": utcnow() + timedelta(minutes=self.minutes)}
        return jwt.encode(payload, self.secret, algorithm="HS256"), UserView(user.id, user.email, user.role)

    def user_from_token(self, token: str) -> UserView:
        try:
            payload = jwt.decode(token, self.secret, algorithms=["HS256"])
            user = self.session.get(User, uuid.UUID(payload["sub"]))
        except (jwt.PyJWTError, ValueError, KeyError):
            raise Unauthorized("Your session has expired. Sign in again")
        if not user or not user.is_active:
            raise Unauthorized("Your session has expired. Sign in again")
        return UserView(user.id, user.email, user.role)
