from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.game import GameResponse, GameCreate
from app.schemas.move import MoveCreate, MoveResponse
from app.services.game_service import GameService
from app.services.move_service import MoveService

router = APIRouter()

@router.post("", response_model=GameResponse, status_code=status.HTTP_201_CREATED)
def create_game(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = GameService(db)
    return service.create_game(user_id=current_user.id)

@router.get("/{game_id}", response_model=GameResponse)
def get_game(
    game_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = GameService(db)
    return service.get_game(game_id)

@router.get("/{game_id}/history", response_model=List[MoveResponse])
def get_game_history(
    game_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = MoveService(db)
    return service.get_game_history(game_id)

@router.post("/{game_id}/move", response_model=MoveResponse)
def make_move(
    game_id: UUID,
    move_in: MoveCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = MoveService(db)
    return service.make_move(game_id=game_id, user_id=current_user.id, move_in=move_in)

@router.delete("/{game_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_game(
    game_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = GameService(db)
    service.delete_game(game_id=game_id, user_id=current_user.id)
    return None
