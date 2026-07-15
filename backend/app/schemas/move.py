from pydantic import BaseModel
from datetime import datetime
from uuid import UUID

class MoveBase(BaseModel):
    uci_move: str

class MoveCreate(MoveBase):
    pass

class MoveInDBBase(MoveBase):
    id: UUID
    game_id: UUID
    move_number: int
    san_move: str
    fen_after: str
    created_at: datetime

    class Config:
        from_attributes = True

class MoveResponse(MoveInDBBase):
    pass
