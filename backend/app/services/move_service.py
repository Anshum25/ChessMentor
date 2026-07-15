from uuid import UUID
from typing import List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
import chess

from app.models.move import Move
from app.models.game import GameStatus
from app.db.repositories.game_repo import GameRepository
from app.db.repositories.move_repo import MoveRepository
from app.schemas.move import MoveCreate, MoveResponse
from app.services.game_service import GameService

class MoveService:
    def __init__(self, db: Session):
        self.db = db
        self.move_repo = MoveRepository(db)
        self.game_repo = GameRepository(db)
        self.game_service = GameService(db)

    def get_game_history(self, game_id: UUID) -> List[MoveResponse]:
        moves = self.move_repo.get_all_for_game(game_id)
        return [MoveResponse.model_validate(m) for m in moves]

    def make_move(self, game_id: UUID, user_id: int, move_in: MoveCreate) -> MoveResponse:
        game = self.game_service.get_game_raw(game_id)
        
        # In a real app we'd verify it's the user's turn (white vs black), but for foundational sprint they play both sides or are just moving.
        
        if game.status != GameStatus.ACTIVE:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Game is already {game.status.value}")

        # Instantiate python-chess board with current FEN
        board = chess.Board(game.fen)
        
        try:
            # Parse UCI move (e.g. e2e4, or e7e8q)
            move = chess.Move.from_uci(move_in.uci_move)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid move format. Use UCI format (e.g. e2e4).")

        if move not in board.legal_moves:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Illegal move")

        # Generate SAN before pushing
        san_move = board.san(move)
        
        # Push the move
        board.push(move)
        
        # Get new FEN
        new_fen = board.fen()
        
        # Update Game status based on board state
        new_status = GameStatus.ACTIVE
        if board.is_checkmate():
            new_status = GameStatus.CHECKMATE
        elif board.is_stalemate() or board.is_insufficient_material() or board.can_claim_draw():
            new_status = GameStatus.DRAW

        # Save the move
        move_number = board.fullmove_number
        if board.turn == chess.WHITE: # It was black's turn who just moved
            move_number -= 1

        # We will count move_number as ply (half-moves) to easily order them.
        ply = len(board.move_stack)

        new_move = Move(
            game_id=game.id,
            move_number=ply,
            uci_move=move.uci(),
            san_move=san_move,
            fen_after=new_fen
        )
        new_move = self.move_repo.create(new_move)

        # Update the game
        game.fen = new_fen
        game.status = new_status
        game.pgn += f" {san_move}" if game.pgn else san_move
        self.game_repo.update(game)

        return MoveResponse.model_validate(new_move)
