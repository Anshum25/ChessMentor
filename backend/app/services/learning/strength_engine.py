from typing import List
from app.models.learning import LearningProfile

class StrengthEngine:
    @staticmethod
    def identify_strengths(profile: LearningProfile) -> List[str]:
        strengths = []
        
        if profile.blunders_per_game() <= 1 and profile.games_analyzed > 0:
            strengths.append("Tactical Resilience")
            
        if profile.opening_accuracy > 0.85:
            strengths.append("Opening Theory")
            
        if profile.endgame_accuracy > 0.85:
            strengths.append("Endgame Technique")
            
        if profile.missed_tactics_per_game() <= 1 and profile.games_analyzed > 0:
            strengths.append("Sharp Vision")
            
        if not strengths:
            if profile.middlegame_accuracy > 0.7:
                strengths.append("Solid Middlegame")
            elif profile.games_analyzed > 0:
                strengths.append("Developing Player")
                
        return strengths
