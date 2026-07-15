from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
import chess

from app.models.game import Game, GameStatus
from app.db.repositories.game_repo import GameRepository
from app.schemas.game import GameResponse

class GameService:
    def __init__(self, db: Session):
        self.repo = GameRepository(db)

    def create_game(self, user_id: int) -> GameResponse:
        game = Game(user_id=user_id)
        game = self.repo.create(game)
        return GameResponse.model_validate(game)

    def get_game(self, game_id: UUID) -> GameResponse:
        game = self.repo.get_by_id(game_id)
        if not game:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")
        return GameResponse.model_validate(game)

    def get_game_raw(self, game_id: UUID) -> Game:
        game = self.repo.get_by_id(game_id)
        if not game:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")
        return game

    def delete_game(self, game_id: UUID, user_id: int) -> None:
        game = self.repo.get_by_id(game_id)
        if not game:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")
        if game.user_id != user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this game")
        self.repo.delete(game)
