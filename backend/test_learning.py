import uuid
from app.db.session import SessionLocal
from app.models.user import User
from app.models.game import Game
from app.models.learning import LearningProfile, Mission
from app.services.learning.learning_service import LearningService
import chess

db = SessionLocal()

# Find a user
user = db.query(User).first()
if not user:
    print("No user found")
    exit()

# Find a game
game = db.query(Game).first()
if not game:
    print("No game found")
    exit()

print(f"Testing with user {user.id} and game {game.id}")

try:
    LearningService.process_game_analysis(db, game, user.id)
    print("Successfully processed game analysis!")
    
    profile = db.query(LearningProfile).filter_by(user_id=user.id).first()
    print(f"Profile: {profile.games_analyzed} games analyzed")
    print(f"Strengths: {profile.strengths}")
    print(f"Weaknesses: {profile.weaknesses}")
    
    from app.services.learning.mission_engine import MissionEngine
    missions = MissionEngine.generate_daily_missions(db, profile)
    print(f"Active Missions: {len(missions)}")
    for m in missions:
        print(f" - {m.title} ({m.current_value}/{m.target_value})")
except Exception as e:
    import traceback
    traceback.print_exc()

db.close()
