from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.core import User


class UserService:
    def __init__(self, db: Session):
        self.db = db

    def get_or_create(self, *, username: str, department: str, role: str = "user") -> User:
        user = self.db.scalar(select(User).where(User.username == username))
        if user:
            user.department_name = department
            self.db.commit()
            self.db.refresh(user)
            return user
        user = User(username=username, department_name=department, role=role)
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def list_users(self) -> list[User]:
        return list(self.db.scalars(select(User).order_by(User.username)).all())
