from sqlalchemy.orm import Session
from app.models.user import User
from app.models.game import Game
from app.models.learning import LearningProfile
from app.services.learning.pattern_detector import PatternDetector
from app.services.learning.weakness_engine import WeaknessEngine
from app.services.learning.strength_engine import StrengthEngine
from app.services.learning.mission_engine import MissionEngine
import chess

class LearningService:
    @staticmethod
    def get_or_create_profile(db: Session, user_id: int) -> LearningProfile:
        profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()
        if not profile:
            profile = LearningProfile(user_id=user_id)
            db.add(profile)
            db.commit()
            db.refresh(profile)
        return profile

    @staticmethod
    def process_game_analysis(db: Session, game: Game, user_id: int):
        """
        Called when a game analysis is fully completed (all moves evaluated).
        Updates the player's learning profile.
        """
        profile = LearningService.get_or_create_profile(db, user_id)
        
        # 1. Detect Patterns
        # We need to know which color the user played. For simplicity, assume White if not specified in game.
        # Ideally Game model should have user_color, but we will assume White for now or infer if possible.
        player_color = chess.WHITE # TODO: Make this dynamic based on user_id
        
        tactics_stats = PatternDetector.detect_tactics(game.moves, player_color)
        
        # 2. Update Profile Aggregates
        # Weighted average of accuracies
        games_n = profile.games_analyzed
        new_games_n = games_n + 1
        
        # If user is white, use white accuracy, else black. Assuming white for now.
        game_accuracy = game.accuracy_white or 0.0
        
        # For simplicity, assign game accuracy equally to all phases if we don't have phase-specific yet,
        # or just use it as a general accuracy. (A more advanced implementation would split moves into phases)
        profile.opening_accuracy = ((profile.opening_accuracy * games_n) + game_accuracy) / new_games_n
        profile.middlegame_accuracy = ((profile.middlegame_accuracy * games_n) + game_accuracy) / new_games_n
        profile.endgame_accuracy = ((profile.endgame_accuracy * games_n) + game_accuracy) / new_games_n
        
        # Update tactics stats
        current_tactics = dict(profile.tactics_stats)
        for k, v in tactics_stats.items():
            current_tactics[k] = current_tactics.get(k, 0) + v
        profile.tactics_stats = current_tactics
        
        profile.games_analyzed = new_games_n
        
        # 3. Identify Strengths and Weaknesses
        profile.strengths = StrengthEngine.identify_strengths(profile)
        profile.weaknesses = WeaknessEngine.identify_weaknesses(profile)
        
        db.commit()
        
        # 4. Update Missions
        game_stats = {
            "blunders_count": tactics_stats.get("blunders", 0),
            "opening_accuracy": game_accuracy,
            "tactics": tactics_stats
        }
        MissionEngine.update_missions(db, profile, game_stats)
