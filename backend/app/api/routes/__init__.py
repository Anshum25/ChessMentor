from fastapi import APIRouter
from app.api.routes import auth, users, games, engine, analysis, coaching, learning

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(games.router, prefix="/games", tags=["games"])
api_router.include_router(engine.router, prefix="/engine", tags=["engine"])
api_router.include_router(analysis.router, prefix="/analysis", tags=["analysis"])
api_router.include_router(coaching.router, prefix="/coaching", tags=["coaching"])
api_router.include_router(learning.router, prefix="/learning", tags=["learning"])
