from typing import List
from app.models.learning import LearningProfile

class GoalEngine:
    """
    Generates long-term goals for the user.
    """
    @staticmethod
    def generate_monthly_goals(profile: LearningProfile) -> List[str]:
        goals = []
        if profile.opening_accuracy < 0.8:
            goals.append("Improve Opening Accuracy to 85%")
        if profile.blunders_per_game() > 1:
            goals.append("Reduce Blunders to < 1 per game")
            
        if not goals:
            goals.append("Reach 1500 Rating")
            
        return goals
