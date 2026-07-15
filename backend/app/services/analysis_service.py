"""
AnalysisService: Orchestrates the full game analysis pipeline.

Flow:
  1.  Mark game as ANALYZING
  2.  Load all moves from DB
  3.  Replay board to reconstruct move objects
  4.  EngineAnalysisService → per-position eval / best-move / PV
  5.  EvaluationService     → classify moves, compute ACPL & accuracy
  6.  OpeningService        → detect opening name
  7.  Persist results to DB
  8.  Mark game as COMPLETED (or FAILED on error)
"""
import logging
import chess
from uuid import UUID
from sqlalchemy.orm import Session

from app.models.game import Game, AnalysisStatus
from app.models.move import Move
from app.db.repositories.game_repo import GameRepository
from app.db.repositories.move_repo import MoveRepository
from app.services.engine_analysis_service import EngineAnalysisService
from app.services.evaluation_service import (
    classify_moves,
    calculate_acpl,
    calculate_accuracy,
)
from app.services.opening_service import OpeningService

logger = logging.getLogger(__name__)


class AnalysisService:
    def __init__(self, db: Session):
        self.db       = db
        self.game_repo = GameRepository(db)
        self.move_repo = MoveRepository(db)
        self.engine    = EngineAnalysisService()
        self.opening   = OpeningService()

    # ------------------------------------------------------------------
    # Public entry-point
    # ------------------------------------------------------------------
    def analyse_game(self, game_id: UUID) -> None:
        game = self.game_repo.get_by_id(game_id)
        if not game:
            logger.error("Analysis requested for non-existent game %s", game_id)
            return

        game.analysis_status = AnalysisStatus.ANALYZING
        self.game_repo.update(game)

        try:
            self._run_analysis(game)
            game.analysis_status = AnalysisStatus.COMPLETED
        except Exception as exc:
            logger.exception("Analysis failed for game %s: %s", game_id, exc)
            game.analysis_status = AnalysisStatus.FAILED
        finally:
            self.game_repo.update(game)

    # ------------------------------------------------------------------
    # Internal pipeline
    # ------------------------------------------------------------------
    def _run_analysis(self, game: Game) -> None:
        db_moves: list[Move] = self.move_repo.get_all_for_game(game.id)
        if not db_moves:
            logger.info("No moves to analyse for game %s", game.id)
            return

        # ---- 1. Reconstruct chess.Move objects for opening detection ----
        board = chess.Board()
        chess_moves: list[chess.Move] = []
        for db_move in db_moves:
            m = chess.Move.from_uci(db_move.uci_move)
            chess_moves.append(m)
            board.push(m)

        # ---- 2. Analyse starting position for baseline eval ----
        baseline = self.engine.analyse_starting_position()
        baseline_cp = baseline.evaluation  # White-POV

        # ---- 3. Analyse every position (after each move) ----
        logger.info("Starting Stockfish analysis of %d positions…", len(db_moves))
        results = self.engine.analyse_game(chess_moves)

        # ---- 4. Build per-move eval arrays ----
        # All evals are in centipawns from WHITE's perspective.
        # For classification we need them from the MOVER's perspective.
        evals_white_pov: list[int] = [baseline_cp] + [r.evaluation for r in results]
        is_white_list:   list[bool] = []
        evals_before_mover: list[int] = []
        evals_after_mover:  list[int] = []
        best_evals_mover:   list[int] = []

        tmp_board = chess.Board()
        for i, db_move in enumerate(db_moves):
            is_white = (tmp_board.turn == chess.WHITE)
            is_white_list.append(is_white)

            ev_before_white = evals_white_pov[i]
            ev_after_white  = evals_white_pov[i + 1]

            if is_white:
                eb_mover = ev_before_white
                ea_mover = ev_after_white
            else:
                eb_mover = -ev_before_white
                ea_mover = -ev_after_white

            evals_before_mover.append(eb_mover)
            evals_after_mover.append(ea_mover)

            # "Best eval" = what engine would have scored with best move
            # Approximation: if mover played best move, eval wouldn't drop.
            # We use the position's best_move eval as the cap (engine's opinion).
            # If the player played the actual best move, CPL = 0.
            # We set best_eval = max(ea_mover, eb_mover) as a sound approximation
            # since Stockfish's "score" after the best move ≥ score after any other.
            best_evals_mover.append(eb_mover)  # best case: no loss

            tmp_board.push(chess.Move.from_uci(db_move.uci_move))

        # ---- 5. Classify + CPL ----
        classifications, cpls = classify_moves(
            evals_before_mover,
            evals_after_mover,
            best_evals_mover,
            is_white_list,
        )

        # ---- 6. Accuracy & ACPL ----
        acpl_w = calculate_acpl(cpls, is_white_list, for_white=True)
        acpl_b = calculate_acpl(cpls, is_white_list, for_white=False)
        acc_w  = calculate_accuracy(evals_before_mover, evals_after_mover, is_white_list, for_white=True)
        acc_b  = calculate_accuracy(evals_before_mover, evals_after_mover, is_white_list, for_white=False)

        # ---- 7. Opening ----
        opening_name = self.opening.detect(chess_moves)

        # ---- 8. Persist per-move analysis ----
        for i, db_move in enumerate(db_moves):
            r = results[i]
            db_move.evaluation         = evals_white_pov[i + 1]  # White-POV after move
            db_move.best_move          = r.best_move
            db_move.principal_variation = r.principal_variation
            db_move.search_depth       = r.depth
            db_move.centipawn_loss     = cpls[i]
            db_move.classification     = classifications[i]

        self.db.commit()

        # ---- 9. Persist game summary ----
        game = self.game_repo.get_by_id(game.id)
        game.accuracy_white = round(acc_w, 2)
        game.accuracy_black = round(acc_b, 2)
        game.acpl_white     = round(acpl_w, 2)
        game.acpl_black     = round(acpl_b, 2)
        game.opening_name   = opening_name
        self.game_repo.update(game)

        logger.info(
            "Analysis complete for game %s | Opening: %s | Acc W=%.1f%% B=%.1f%%",
            game.id, opening_name, acc_w, acc_b,
        )

        # ---- 10. Update Learning Profile ----
        try:
            from app.services.learning.learning_service import LearningService
            LearningService.process_game_analysis(self.db, game, game.user_id)
        except Exception as e:
            logger.exception("Failed to update learning profile for game %s: %s", game.id, e)
