from pydantic import BaseModel
from typing import Optional

class EngineMoveRequest(BaseModel):
    fen: str
    difficulty: str = "Intermediate"

class EngineMoveResponse(BaseModel):
    best_move: str
    evaluation: int

class EngineStatusResponse(BaseModel):
    status: str
