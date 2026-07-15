from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID


class AnalysisTriggerResponse(BaseModel):
    message: str
    game_id: UUID


class MoveAnalysis(BaseModel):
    id: UUID
    move_number: int
    uci_move: str
    san_move: str
    fen_after: str
    evaluation: Optional[int]
    best_move: Optional[str]
    principal_variation: Optional[str]
    search_depth: Optional[int]
    centipawn_loss: Optional[int]
    classification: Optional[str]

    model_config = {"from_attributes": True}


class GameAnalysisSummary(BaseModel):
    id: UUID
    status: str
    analysis_status: str
    opening_name: Optional[str]
    accuracy_white: Optional[float]
    accuracy_black: Optional[float]
    acpl_white: Optional[float]
    acpl_black: Optional[float]
    moves: Optional[List[MoveAnalysis]] = None

    model_config = {"from_attributes": True}
