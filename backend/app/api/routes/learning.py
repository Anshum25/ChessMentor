from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.learning import LearningProfile, Mission
from app.services.learning.learning_service import LearningService
from app.services.learning.recommendation_engine import RecommendationEngine
from app.services.learning.goal_engine import GoalEngine
from typing import Any, Dict

router = APIRouter()

@router.get("/profile")
def get_learning_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """
    Get the learning profile, active missions, recommendations, and goals.
    """
    profile = LearningService.get_or_create_profile(db, current_user.id)
    
    from app.services.learning.mission_engine import MissionEngine
    missions = MissionEngine.generate_daily_missions(db, profile)
    
    # Generate on the fly
    recommendations = RecommendationEngine.generate_recommendations(profile)
    goals = GoalEngine.generate_monthly_goals(profile)
    
    return {
        "profile": {
            "games_analyzed": profile.games_analyzed,
            "opening_accuracy": profile.opening_accuracy,
            "middlegame_accuracy": profile.middlegame_accuracy,
            "endgame_accuracy": profile.endgame_accuracy,
            "tactics_stats": profile.tactics_stats,
            "strengths": profile.strengths,
            "weaknesses": profile.weaknesses,
            "learning_streak": profile.learning_streak,
            "estimated_rating": profile.estimated_rating
        },
        "missions": [
            {
                "id": str(m.id),
                "title": m.title,
                "description": m.description,
                "type": m.type,
                "status": m.status,
                "target_value": m.target_value,
                "current_value": m.current_value,
                "expires_at": m.expires_at
            } for m in missions
        ],
        "recommendations": recommendations,
        "goals": goals
    }
