from fastapi import APIRouter, Depends
from app.schemas.engine import EngineMoveRequest, EngineMoveResponse, EngineStatusResponse
from app.services.engine_service import EngineService
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter()

@router.post("/start", response_model=EngineStatusResponse)
def start_engine():
    service = EngineService()
    service.start_engine()
    return service.get_status()

@router.post("/stop", response_model=EngineStatusResponse)
def stop_engine():
    service = EngineService()
    service.stop_engine()
    return service.get_status()

@router.get("/status", response_model=EngineStatusResponse)
def get_engine_status():
    service = EngineService()
    return service.get_status()

@router.post("/move", response_model=EngineMoveResponse)
def get_engine_move(
    request: EngineMoveRequest,
    current_user: User = Depends(get_current_user)
):
    service = EngineService()
    best_move, evaluation = service.get_best_move(fen=request.fen, difficulty=request.difficulty)
    return EngineMoveResponse(best_move=best_move, evaluation=evaluation)
