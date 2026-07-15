from fastapi import HTTPException, status
from app.services.user_service import UserService
from app.models.user import User
from app.core.security import verify_password, create_access_token, create_refresh_token

class AuthService:
    def __init__(self, user_service: UserService):
        self.user_service = user_service

    def authenticate(self, email: str, password: str) -> User:
        user = self.user_service.get_by_email(email)
        if not user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
        if not verify_password(password, user.hashed_password):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
        if not user.is_active:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Inactive user")
        return user

    def create_tokens(self, user: User) -> dict:
        access_token = create_access_token(subject=user.id)
        refresh_token = create_refresh_token(subject=user.id)
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer"
        }
