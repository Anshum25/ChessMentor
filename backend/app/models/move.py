import uuid
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID

from app.db.session import Base

class Move(Base):
    __tablename__ = "moves"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    game_id = Column(UUID(as_uuid=True), ForeignKey("games.id"), nullable=False)
    move_number = Column(Integer, nullable=False)
    uci_move = Column(String, nullable=False)
    san_move = Column(String, nullable=False)
    fen_after = Column(String, nullable=False)
    time_taken_ms = Column(Integer, nullable=True)
    
    # Analysis fields
    evaluation = Column(Integer, nullable=True) # centipawns
    best_move = Column(String, nullable=True)
    principal_variation = Column(String, nullable=True)
    search_depth = Column(Integer, nullable=True)
    centipawn_loss = Column(Integer, nullable=True)
    classification = Column(String, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    game = relationship("Game", back_populates="moves")
