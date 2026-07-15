from datetime import datetime, timedelta, timezone
import uuid
from typing import List, Dict, Any
from app.models.learning import LearningProfile, Mission, MissionType, MissionStatus
from sqlalchemy.orm import Session
from sqlalchemy import select, and_

class MissionEngine:
    @staticmethod
    def generate_daily_missions(db: Session, profile: LearningProfile) -> List[Mission]:
        # Check if there are active daily missions
        active_dailies = db.query(Mission).filter(
            and_(
                Mission.learning_profile_id == profile.id,
                Mission.type == MissionType.DAILY.value,
                Mission.status == MissionStatus.ACTIVE.value
            )
        ).all()
        
        if len(active_dailies) >= 3:
            return active_dailies
            
        # Generate new missions based on weaknesses
        missions = []
        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(days=1)
        
        # Example missions based on weakness
        if "High Blunder Rate" in profile.weaknesses:
            missions.append(Mission(
                learning_profile_id=profile.id,
                title="Blunder Free Play",
                description="Play a game with 0 blunders.",
                type=MissionType.DAILY.value,
                status=MissionStatus.ACTIVE.value,
                target_value=1,
                current_value=0,
                metric_key="blunder_free_games",
                expires_at=expires_at
            ))
            
        if "Opening Principles" in profile.weaknesses:
            missions.append(Mission(
                learning_profile_id=profile.id,
                title="Solid Starts",
                description="Achieve >80% accuracy in the opening in 2 games.",
                type=MissionType.DAILY.value,
                status=MissionStatus.ACTIVE.value,
                target_value=2,
                current_value=0,
                metric_key="good_openings",
                expires_at=expires_at
            ))
            
        # Default mission if they don't have enough specific weakness missions
        if len(missions) == 0:
            missions.append(Mission(
                learning_profile_id=profile.id,
                title="Consistency",
                description="Play 3 games today.",
                type=MissionType.DAILY.value,
                status=MissionStatus.ACTIVE.value,
                target_value=3,
                current_value=0,
                metric_key="games_played",
                expires_at=expires_at
            ))
            
        # Add to DB
        for m in missions:
            db.add(m)
        db.commit()
        for m in missions:
            db.refresh(m)
            
        return active_dailies + missions

    @staticmethod
    def update_missions(db: Session, profile: LearningProfile, game_stats: Dict[str, Any]):
        """
        Called after a game is analyzed to update progress on active missions.
        game_stats would contain things like 'blunders_count', 'opening_accuracy', etc.
        """
        active_missions = db.query(Mission).filter(
            and_(
                Mission.learning_profile_id == profile.id,
                Mission.status == MissionStatus.ACTIVE.value
            )
        ).all()
        
        now = datetime.now(timezone.utc)
        
        for mission in active_missions:
            # Check expiry
            if getattr(mission, 'expires_at', now) and mission.expires_at.replace(tzinfo=timezone.utc) < now:
                mission.status = MissionStatus.FAILED.value
                continue
                
            # Update based on key
            if mission.metric_key == "blunder_free_games" and game_stats.get("blunders_count", 0) == 0:
                mission.current_value += 1
            elif mission.metric_key == "good_openings" and game_stats.get("opening_accuracy", 0) > 0.8:
                mission.current_value += 1
            elif mission.metric_key == "games_played":
                mission.current_value += 1
                
            # Check completion
            if mission.current_value >= mission.target_value:
                mission.current_value = mission.target_value
                mission.status = MissionStatus.COMPLETED.value
                
        db.commit()
