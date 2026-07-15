from typing import Optional, List
from sqlalchemy.orm import Session
from app.models.game import Game
from uuid import UUID

class GameRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, game_id: UUID) -> Optional[Game]:
        return self.db.query(Game).filter(Game.id == game_id).first()

    def get_all_for_user(self, user_id: int) -> List[Game]:
        return self.db.query(Game).filter(Game.user_id == user_id).order_by(Game.created_at.desc()).all()

    def create(self, game: Game) -> Game:
        self.db.add(game)
        self.db.commit()
        self.db.refresh(game)
        return game
    
    def update(self, game: Game) -> Game:
        self.db.commit()
        self.db.refresh(game)
        return game

    def delete(self, game: Game) -> None:
        self.db.delete(game)
        self.db.commit()
