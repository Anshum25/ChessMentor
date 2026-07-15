from typing import List, Dict, Any
from app.models.learning import LearningProfile

class WeaknessEngine:
    @staticmethod
    def identify_weaknesses(profile: LearningProfile) -> List[str]:
        weaknesses = []
        
        if profile.blunders_per_game() > 3:
            weaknesses.append("High Blunder Rate")
            
        if profile.opening_accuracy < 0.70:
            weaknesses.append("Opening Principles")
            
        if profile.endgame_accuracy < 0.60:
            weaknesses.append("Endgame Technique")
            
        if profile.missed_tactics_per_game() > 2:
            weaknesses.append("Tactical Vision")
            
        # Ensure we don't return an empty list if they have some weaknesses
        if not weaknesses:
            if profile.middlegame_accuracy < 0.8:
                weaknesses.append("Middlegame Planning")
                
        return weaknesses

    @staticmethod
    def calculate_metrics(profile: LearningProfile, tactics_stats: Dict[str, int], games_count: int) -> Dict[str, float]:
        # Return aggregated metrics
        return {}
