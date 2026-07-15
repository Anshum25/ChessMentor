import enum
import uuid
from sqlalchemy import Column, Integer, String, Enum, DateTime, ForeignKey, Text, Float
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID

from app.db.session import Base

class Role(str, enum.Enum):
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"

class CoachingMessage(Base):
    __tablename__ = "coaching_messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    game_id = Column(UUID(as_uuid=True), ForeignKey("games.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    
    role = Column(Enum(Role), nullable=False)
    content = Column(Text, nullable=False)
    
    # Optional: If this message is specifically about a single move
    context_move_number = Column(Integer, nullable=True)
    
    cost = Column(Float, nullable=True, default=0.0) # Track LLM API cost if applicable

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    game = relationship("Game")
    user = relationship("User")
