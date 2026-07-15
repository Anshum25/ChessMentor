import uuid
import enum
from sqlalchemy import Column, Integer, String, Enum, DateTime, ForeignKey, Float
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.session import Base

class MissionStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"

class MissionType(str, enum.Enum):
    DAILY = "DAILY"
    WEEKLY = "WEEKLY"

class LearningProfile(Base):
    __tablename__ = "learning_profiles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    
    # Aggregated performance
    games_analyzed = Column(Integer, default=0, nullable=False)
    opening_accuracy = Column(Float, default=0.0, nullable=False)
    middlegame_accuracy = Column(Float, default=0.0, nullable=False)
    endgame_accuracy = Column(Float, default=0.0, nullable=False)
    
    # Advanced stats tracking JSON arrays or objects
    # { "forks": 10, "pins": 5, "blunders": 20, "missed_tactics": 8 }
    tactics_stats = Column(JSONB, default=dict, nullable=False) 
    
    # Derived from engines
    strengths = Column(JSONB, default=list, nullable=False) # e.g. ["Endgame", "King Safety"]
    weaknesses = Column(JSONB, default=list, nullable=False) # e.g. ["Center Control", "Blunders"]
    
    learning_streak = Column(Integer, default=0, nullable=False)
    estimated_rating = Column(Integer, default=1200, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User")
    missions = relationship("Mission", back_populates="learning_profile", cascade="all, delete-orphan")

    def blunders_per_game(self) -> float:
        if self.games_analyzed == 0: return 0.0
        return self.tactics_stats.get("blunders", 0) / self.games_analyzed

    def missed_tactics_per_game(self) -> float:
        if self.games_analyzed == 0: return 0.0
        return self.tactics_stats.get("missed_tactics", 0) / self.games_analyzed


class Mission(Base):
    __tablename__ = "missions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    learning_profile_id = Column(UUID(as_uuid=True), ForeignKey("learning_profiles.id"), nullable=False)
    
    title = Column(String, nullable=False)
    description = Column(String, nullable=False)
    type = Column(Enum(MissionType), nullable=False)
    status = Column(Enum(MissionStatus), default=MissionStatus.ACTIVE, nullable=False)
    
    # Progress tracking
    target_value = Column(Integer, nullable=False)
    current_value = Column(Integer, default=0, nullable=False)
    metric_key = Column(String, nullable=False) # e.g. "blunders_avoided", "castles"

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=False)

    learning_profile = relationship("LearningProfile", back_populates="missions")
