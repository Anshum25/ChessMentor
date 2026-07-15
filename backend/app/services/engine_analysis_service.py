"""
EngineAnalysisService: For a given FEN position evaluates the position using
Stockfish and returns the eval score, best move, and principal variation.
"""
import logging
from typing import Optional, Tuple, List
import chess
import chess.engine

from app.services.engine_service import EngineManager

logger = logging.getLogger(__name__)

ANALYSIS_DEPTH = 18          # Depth used for post-game analysis (slower but accurate)
ANALYSIS_TIME  = 1.0         # Max seconds per position (whichever comes first)


class EngineAnalysisResult:
    __slots__ = ("evaluation", "best_move", "principal_variation", "depth")

    def __init__(
        self,
        evaluation: int,
        best_move: Optional[str],
        principal_variation: Optional[str],
        depth: int,
    ):
        self.evaluation         = evaluation
        self.best_move          = best_move
        self.principal_variation = principal_variation
        self.depth              = depth


class EngineAnalysisService:
    """
    Provides position-level Stockfish analysis.
    All evaluations are from WHITE's perspective (positive = White advantage).
    """

    def analyse_position(self, fen: str) -> EngineAnalysisResult:
        """
        Analyse a single FEN position.
        Returns eval in centipawns from WHITE's perspective.
        """
        engine = EngineManager.get_engine()
        board  = chess.Board(fen)

        if board.is_game_over():
            # Return terminal score
            outcome = board.outcome()
            if outcome and outcome.winner is chess.WHITE:
                return EngineAnalysisResult(10000, None, None, 0)
            if outcome and outcome.winner is chess.BLACK:
                return EngineAnalysisResult(-10000, None, None, 0)
            return EngineAnalysisResult(0, None, None, 0)

        try:
            info = engine.analyse(
                board,
                chess.engine.Limit(depth=ANALYSIS_DEPTH, time=ANALYSIS_TIME),
                info=chess.engine.INFO_ALL,
            )
        except chess.engine.EngineError as exc:
            logger.error("Stockfish error during analysis: %s", exc)
            return EngineAnalysisResult(0, None, None, 0)

        # --- evaluation in centipawns from White's POV ---
        score = info.get("score")
        cp_white = 0
        if score:
            pov = score.white()
            if pov.is_mate():
                m = pov.mate()
                cp_white = 10000 if (m and m > 0) else -10000
            else:
                cp_white = pov.score() or 0

        # --- best move ---
        best_move_uci: Optional[str] = None
        pv = info.get("pv")
        if pv:
            best_move_uci = pv[0].uci()

        # --- principal variation (first 5 moves as UCI string) ---
        pv_str: Optional[str] = None
        if pv:
            pv_str = " ".join(m.uci() for m in pv[:5])

        depth: int = info.get("depth", ANALYSIS_DEPTH)

        return EngineAnalysisResult(
            evaluation=cp_white,
            best_move=best_move_uci,
            principal_variation=pv_str,
            depth=depth,
        )

    def analyse_game(self, moves: List[chess.Move]) -> List[EngineAnalysisResult]:
        """
        Analyse every position in a game.
        Returns one EngineAnalysisResult per move (position AFTER the move).
        Index 0 corresponds to the position after move 1.
        """
        results: List[EngineAnalysisResult] = []
        board = chess.Board()

        # Analyse starting position (before any move) for baseline
        # Not stored per-move but used in caller for CPL of move 1
        for move in moves:
            board.push(move)
            results.append(self.analyse_position(board.fen()))

        return results

    def analyse_starting_position(self) -> EngineAnalysisResult:
        return self.analyse_position(chess.STARTING_FEN)
