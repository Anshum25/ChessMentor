from typing import List
from sqlalchemy.orm import Session
from app.models.move import Move
from uuid import UUID

class MoveRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_all_for_game(self, game_id: UUID) -> List[Move]:
        return self.db.query(Move).filter(Move.game_id == game_id).order_by(Move.move_number.asc()).all()

    def create(self, move: Move) -> Move:
        self.db.add(move)
        self.db.commit()
        self.db.refresh(move)
        return move
