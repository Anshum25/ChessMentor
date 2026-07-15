from typing import List, Dict, Any
from app.models.learning import LearningProfile

class RecommendationEngine:
    @staticmethod
    def generate_recommendations(profile: LearningProfile) -> List[Dict[str, Any]]:
        recs = []
        
        if "High Blunder Rate" in profile.weaknesses:
            recs.append({
                "title": "Practice Undefended Pieces",
                "description": "Do 10 puzzles on hanging pieces.",
                "type": "puzzles",
                "difficulty": "beginner"
            })
            
        if "Opening Principles" in profile.weaknesses:
            recs.append({
                "title": "Learn the Italian Game",
                "description": "Watch a lesson on Italian Game fundamentals.",
                "type": "lesson",
                "difficulty": "beginner"
            })
            
        if "Endgame Technique" in profile.weaknesses:
            recs.append({
                "title": "King and Pawn Endgames",
                "description": "Practice opposition and outflanking.",
                "type": "practice",
                "difficulty": "intermediate"
            })
            
        if not recs:
            recs.append({
                "title": "Tactics Trainer",
                "description": "Do 5 random tactics puzzles to keep your mind sharp.",
                "type": "puzzles",
                "difficulty": "intermediate"
            })
            
        return recs
