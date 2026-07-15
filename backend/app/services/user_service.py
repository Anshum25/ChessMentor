from typing import Optional
from fastapi import HTTPException, status
from app.db.repositories.user_repo import UserRepository
from app.models.user import User
from app.schemas.user import UserCreate
from app.core.security import get_password_hash

class UserService:
    def __init__(self, user_repo: UserRepository):
        self.user_repo = user_repo

    def get_by_email(self, email: str) -> Optional[User]:
        return self.user_repo.get_by_email(email)

    def get_by_id(self, user_id: int) -> Optional[User]:
        return self.user_repo.get_by_id(user_id)

    def create(self, user_in: UserCreate) -> User:
        user = self.user_repo.get_by_email(email=user_in.email)
        if user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user with this email already exists."
            )
        db_user = User(
            email=user_in.email,
            hashed_password=get_password_hash(user_in.password),
        )
        return self.user_repo.create(db_user)
