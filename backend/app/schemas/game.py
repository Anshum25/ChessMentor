from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from uuid import UUID
from app.models.game import GameStatus

class GameBase(BaseModel):
    status: GameStatus
    fen: str
    pgn: str

class GameCreate(BaseModel):
    pass # Currently no options needed to create a game

class GameUpdate(BaseModel):
    status: Optional[GameStatus] = None
    fen: Optional[str] = None
    pgn: Optional[str] = None

class GameInDBBase(GameBase):
    id: UUID
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class GameResponse(GameInDBBase):
    pass
