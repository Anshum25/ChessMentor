import jwt
from fastapi import APIRouter, Depends, Response, Request, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import ValidationError

from app.schemas.user import UserCreate, UserResponse
from app.schemas.token import Token, TokenPayload
from app.services.user_service import UserService
from app.services.auth_service import AuthService
from app.api.deps import get_user_service, get_auth_service
from app.core.config import settings
from app.core.security import create_access_token, create_refresh_token
from app.models.user import User

router = APIRouter()

def set_refresh_token_cookie(response: Response, token: str):
    response.set_cookie(
        key="refresh_token",
        value=token,
        httponly=True,
        secure=False,  # Set to True in production (HTTPS)
        samesite="lax",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
    )

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(
    user_in: UserCreate,
    user_service: UserService = Depends(get_user_service)
) -> User:
    """Register a new user."""
    return user_service.create(user_in)

@router.post("/login", response_model=Token)
def login(
    response: Response,
    form_data: OAuth2PasswordRequestForm = Depends(),
    auth_service: AuthService = Depends(get_auth_service)
):
    """OAuth2 compatible token login, get an access token for future requests."""
    user = auth_service.authenticate(email=form_data.username, password=form_data.password)
    tokens = auth_service.create_tokens(user)
    
    set_refresh_token_cookie(response, tokens["refresh_token"])
    
    return {
        "access_token": tokens["access_token"],
        "token_type": "bearer"
    }

@router.post("/refresh", response_model=Token)
def refresh_token(
    request: Request,
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
    user_service: UserService = Depends(get_user_service),
):
    """Refresh access token using the httpOnly cookie."""
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=401, detail="Refresh token missing")
    
    try:
        payload = jwt.decode(refresh_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        token_data = TokenPayload(**payload)
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
    except (jwt.PyJWTError, ValidationError):
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    user = user_service.get_by_id(token_data.sub)
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")

    # Issue new tokens
    tokens = auth_service.create_tokens(user)
    set_refresh_token_cookie(response, tokens["refresh_token"])
    
    return {
        "access_token": tokens["access_token"],
        "token_type": "bearer"
    }

@router.post("/logout")
def logout(response: Response):
    """Clear refresh token cookie."""
    response.delete_cookie(
        key="refresh_token",
        httponly=True,
        secure=False,
        samesite="lax",
    )
    return {"message": "Logged out successfully"}
