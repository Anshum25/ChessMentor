import logging
from typing import Optional, Tuple
import chess
import chess.engine
from pydantic import BaseModel
from fastapi import HTTPException, status

logger = logging.getLogger(__name__)

class EngineManager:
    _instance: Optional["EngineManager"] = None
    _engine: Optional[chess.engine.SimpleEngine] = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(EngineManager, cls).__new__(cls)
        return cls._instance

    @classmethod
    def get_engine(cls) -> chess.engine.SimpleEngine:
        if cls._engine is None:
            cls.start()
        return cls._engine

    @classmethod
    def start(cls):
        if cls._engine is None:
            try:
                # Try common paths
                paths = ["stockfish", "/usr/games/stockfish", "/usr/bin/stockfish"]
                for p in paths:
                    try:
                        cls._engine = chess.engine.SimpleEngine.popen_uci(p)
                        logger.info(f"Engine started successfully using path {p}")
                        return
                    except Exception:
                        continue
                raise Exception("Could not find Stockfish executable in common paths.")
            except Exception as e:
                logger.error(f"Failed to start engine: {e}")
                raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Engine failed to start")

    @classmethod
    def stop(cls):
        if cls._engine is not None:
            try:
                cls._engine.quit()
            except Exception as e:
                logger.error(f"Error stopping engine: {e}")
            finally:
                cls._engine = None

    @classmethod
    def is_running(cls) -> bool:
        return cls._engine is not None

class EngineService:
    DIFFICULTY_MAPPING = {
        "Beginner": {"skill_level": 0, "depth": 1, "time": 0.1},
        "Intermediate": {"skill_level": 5, "depth": 5, "time": 0.5},
        "Advanced": {"skill_level": 10, "depth": 10, "time": 1.0},
        "Expert": {"skill_level": 20, "depth": 15, "time": 2.0},
    }

    def start_engine(self):
        EngineManager.start()

    def stop_engine(self):
        EngineManager.stop()

    def get_status(self) -> dict:
        return {"status": "running" if EngineManager.is_running() else "stopped"}

    def get_best_move(self, fen: str, difficulty: str) -> Tuple[str, int]:
        """
        Returns (uci_move, evaluation_in_centipawns)
        """
        engine = EngineManager.get_engine()
        board = chess.Board(fen)

        if board.is_game_over():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Game is already over")

        settings = self.DIFFICULTY_MAPPING.get(difficulty, self.DIFFICULTY_MAPPING["Intermediate"])
        
        try:
            # Set skill level
            engine.configure({"Skill Level": settings["skill_level"]})

            limit = chess.engine.Limit(depth=settings["depth"], time=settings["time"])
            result = engine.play(board, limit, info=chess.engine.INFO_ALL)
            
            if not result.move:
                raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Engine could not find a move")
            
            # Get evaluation from engine's perspective
            info = result.info
            eval_score = 0
            if "score" in info:
                # score from the perspective of the engine
                score = info["score"].pov(board.turn)
                if score.is_mate():
                    # Map mate in X to a large centipawn value. Mate in 1 = 10000, etc.
                    mate_moves = score.mate()
                    eval_score = 10000 if mate_moves > 0 else -10000
                else:
                    eval_score = score.score()

            return result.move.uci(), eval_score
        except chess.engine.EngineError as e:
            logger.error(f"Engine error: {e}")
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Engine evaluation failed")
