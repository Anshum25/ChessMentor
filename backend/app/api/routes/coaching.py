import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.services.coaching_service import coaching_service

router = APIRouter()

class ChatRequest(BaseModel):
    message: str
    mode: str = "intermediate"
    context_move_number: Optional[int] = None

class MessageResponse(BaseModel):
    id: uuid.UUID
    role: str
    content: str
    context_move_number: Optional[int]
    created_at: str

    class Config:
        from_attributes = True

@router.get("/{game_id}/history", response_model=List[MessageResponse])
async def get_chat_history(
    game_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get coaching chat history for a game."""
    history = await coaching_service.get_history(db, game_id, current_user.id)
    
    # Format for response
    return [
        MessageResponse(
            id=msg.id,
            role=msg.role.value,
            content=msg.content,
            context_move_number=msg.context_move_number,
            created_at=msg.created_at.isoformat()
        )
        for msg in history
    ]

@router.post("/{game_id}/chat")
async def chat_with_coach(
    game_id: uuid.UUID,
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Stream a coaching response via Server-Sent Events (SSE).
    """
    generator = await coaching_service.chat_stream(
        db=db,
        game_id=game_id,
        user_id=current_user.id,
        message_content=request.message,
        mode=request.mode,
        context_move_number=request.context_move_number
    )
    
    return StreamingResponse(
        generator, 
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        }
    )
