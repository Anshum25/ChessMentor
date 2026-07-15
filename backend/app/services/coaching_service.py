import json
from typing import AsyncGenerator, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import select
from fastapi import HTTPException
import uuid

from app.models.coaching import CoachingMessage, Role
from app.models.game import Game
from app.models.move import Move
from app.services.llm_service import llm_service
from app.services.prompt_builder import prompt_builder

class CoachingService:
    async def get_history(self, db: Session, game_id: uuid.UUID, user_id: int) -> List[CoachingMessage]:
        stmt = select(CoachingMessage).where(
            CoachingMessage.game_id == game_id,
            CoachingMessage.user_id == user_id
        ).order_by(CoachingMessage.created_at)
        
        result = db.execute(stmt)
        return result.scalars().all()

    async def chat_stream(
        self,
        db: Session,
        game_id: uuid.UUID,
        user_id: int,
        message_content: str,
        mode: str = "intermediate",
        context_move_number: Optional[int] = None
    ) -> AsyncGenerator[str, None]:
        
        # 1. Verify game belongs to user
        game = db.scalar(select(Game).where(Game.id == game_id, Game.user_id == user_id))
        if not game:
            raise HTTPException(status_code=404, detail="Game not found")

        # 2. Save User Message
        user_msg = CoachingMessage(
            game_id=game_id,
            user_id=user_id,
            role=Role.USER,
            content=message_content,
            context_move_number=context_move_number
        )
        db.add(user_msg)
        db.commit()

        # 3. Build Messages Array for LLM
        history = await self.get_history(db, game_id, user_id)
        
        system_prompt = prompt_builder.build_system_prompt(mode)
        system_prompt += "\n" + prompt_builder.build_game_context(game)
        
        # If there's a specific move context, inject it
        if context_move_number is not None:
            move = db.scalar(select(Move).where(Move.game_id == game_id, Move.move_number == context_move_number))
            if move:
                system_prompt += "\n" + prompt_builder.build_move_context(move)

        messages = [{"role": "system", "content": system_prompt}]
        
        for msg in history:
            messages.append({"role": msg.role.value, "content": msg.content})

        # 4. Stream response from LLM and accumulate full response
        async def stream_generator():
            full_response = ""
            try:
                async for chunk in llm_service.stream_response(messages):
                    full_response += chunk
                    # SSE format
                    yield f"data: {json.dumps({'content': chunk})}\n\n"
                    
                # Done streaming, save the assistant's message
                assistant_msg = CoachingMessage(
                    game_id=game_id,
                    user_id=user_id,
                    role=Role.ASSISTANT,
                    content=full_response,
                    context_move_number=context_move_number
                )
                db.add(assistant_msg)
                db.commit()
                
                yield "data: [DONE]\n\n"
                
            except Exception as e:
                yield f"data: {json.dumps({'error': str(e)})}\n\n"
                
        return stream_generator()

coaching_service = CoachingService()
