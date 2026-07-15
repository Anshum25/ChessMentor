import enum
import uuid
from sqlalchemy import Column, Integer, String, Enum, DateTime, ForeignKey, Text, Float
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import chess
import chess

from app.db.session import Base

class GameStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    DRAW = "DRAW"
    CHECKMATE = "CHECKMATE"
    STALEMATE = "STALEMATE"
    ABANDONED = "ABANDONED"

class AnalysisStatus(str, enum.Enum):
    NONE = "NONE"
    ANALYZING = "ANALYZING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"

class Game(Base):
    __tablename__ = "games"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(Enum(GameStatus), default=GameStatus.ACTIVE, nullable=False)
    fen = Column(String, default=chess.STARTING_FEN, nullable=False)
    pgn = Column(Text, default="", nullable=False)
    
    # Analysis fields
    analysis_status = Column(Enum(AnalysisStatus), default=AnalysisStatus.NONE, nullable=False)
    accuracy_white = Column(Float, nullable=True)
    accuracy_black = Column(Float, nullable=True)
    acpl_white = Column(Float, nullable=True)
    acpl_black = Column(Float, nullable=True)
    opening_name = Column(String, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User")
    moves = relationship("Move", back_populates="game", cascade="all, delete-orphan")
