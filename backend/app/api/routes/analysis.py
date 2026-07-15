import logging
from uuid import UUID
from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.game import AnalysisStatus
from app.db.repositories.game_repo import GameRepository
from app.db.repositories.move_repo import MoveRepository
from app.services.analysis_service import AnalysisService
from app.schemas.analysis import (
    AnalysisTriggerResponse,
    GameAnalysisSummary,
    MoveAnalysis,
)

router = APIRouter()
logger = logging.getLogger(__name__)


def _run_analysis_task(game_id: UUID, db: Session):
    """Wrapper executed as a background task."""
    try:
        svc = AnalysisService(db)
        svc.analyse_game(game_id)
    except Exception as exc:
        logger.exception("Background analysis task failed for game %s: %s", game_id, exc)
    finally:
        db.close()


@router.post("/game/{game_id}", response_model=AnalysisTriggerResponse)
def trigger_analysis(
    game_id: UUID,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start background analysis of a completed game."""
    repo = GameRepository(db)
    game = repo.get_by_id(game_id)
    if not game:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")
    if game.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorised")

    if game.analysis_status == AnalysisStatus.ANALYZING:
        return AnalysisTriggerResponse(message="Analysis already in progress", game_id=game_id)
    if game.analysis_status == AnalysisStatus.COMPLETED:
        return AnalysisTriggerResponse(message="Analysis already completed", game_id=game_id)

    # Need a separate DB session for the background task
    from app.db.session import SessionLocal
    bg_db = SessionLocal()
    background_tasks.add_task(_run_analysis_task, game_id, bg_db)

    return AnalysisTriggerResponse(message="Analysis started", game_id=game_id)


@router.get("/game/{game_id}", response_model=GameAnalysisSummary)
def get_game_analysis(
    game_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Poll for analysis status and retrieve results when completed."""
    game_repo = GameRepository(db)
    move_repo = MoveRepository(db)

    game = game_repo.get_by_id(game_id)
    if not game:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")
    if game.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorised")

    move_analyses = None
    if game.analysis_status == AnalysisStatus.COMPLETED:
        moves = move_repo.get_all_for_game(game_id)
        move_analyses = [MoveAnalysis.model_validate(m) for m in moves]

    return GameAnalysisSummary(
        id=game.id,
        status=game.status.value,
        analysis_status=game.analysis_status.value,
        opening_name=game.opening_name,
        accuracy_white=game.accuracy_white,
        accuracy_black=game.accuracy_black,
        acpl_white=game.acpl_white,
        acpl_black=game.acpl_black,
        moves=move_analyses,
    )


@router.get("/move/{move_id}", response_model=MoveAnalysis)
def get_move_analysis(
    move_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get analysis for a single move."""
    from app.models.move import Move
    move = db.query(Move).filter(Move.id == move_id).first()
    if not move:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Move not found")
    return MoveAnalysis.model_validate(move)
