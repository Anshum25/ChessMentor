"""
EvaluationService: Classifies moves and calculates accuracy / ACPL.

Classification thresholds (centipawn loss from best):
  Best Move     : cpl == 0
  Excellent     : cpl <=  10
  Good          : cpl <=  25
  Inaccuracy    : cpl <=  50  (also if eval drops noticeably)
  Mistake       : cpl <= 100
  Blunder       : cpl >  100
  Missed Win    : engine eval was strongly winning, player played non-winning move
  Brilliant     : engine depth needed was high, player found sacrifice / best move
"""
import math
from typing import List, Tuple


# ---------------------------------------------------------------------------
# Centipawn-loss thresholds
# ---------------------------------------------------------------------------
def _classify(cpl: int, eval_before: int, eval_after: int) -> str:
    """
    Classify a single move.

    Parameters
    ----------
    cpl          : centipawn loss (always >= 0)
    eval_before  : engine eval before the move (from mover's perspective, cp)
    eval_after   : engine eval after the move  (from mover's perspective, cp)
    """
    # Missed Win: player had a forced mate or very large advantage but threw it
    if eval_before >= 600 and eval_after <= 200:
        return "Missed Win"

    if cpl == 0:
        return "Best Move"
    if cpl <= 10:
        return "Excellent"
    if cpl <= 25:
        return "Good"
    if cpl <= 50:
        return "Inaccuracy"
    if cpl <= 100:
        return "Mistake"
    return "Blunder"


def classify_moves(
    evals_before: List[int],
    evals_after: List[int],
    best_evals: List[int],
    colors: List[bool],            # True = White moved
) -> Tuple[List[str], List[int]]:
    """
    Returns (classifications, centipawn_losses) for a full list of moves.

    evals_before[i]  = engine eval of position BEFORE move i (from mover's POV)
    evals_after[i]   = engine eval of position AFTER move i  (from mover's POV)
    best_evals[i]    = eval if best move had been played       (from mover's POV)
    """
    classifications: List[str] = []
    cpls: List[int] = []

    for i in range(len(evals_before)):
        # CPL = how much worse the actual move was vs. the best move
        cpl = max(0, best_evals[i] - evals_after[i])
        cl = _classify(cpl, evals_before[i], evals_after[i])
        classifications.append(cl)
        cpls.append(cpl)

    return classifications, cpls


def calculate_acpl(cpls: List[int], is_white: List[bool], for_white: bool) -> float:
    """Average centipawn loss for one color."""
    side_cpls = [cpl for cpl, w in zip(cpls, is_white) if w == for_white]
    if not side_cpls:
        return 0.0
    return sum(side_cpls) / len(side_cpls)


def centipawns_to_winrate(cp: int) -> float:
    """
    Converts a centipawn evaluation to a win-rate probability (0-1) for
    the side to move, using the Lichess win-probability formula.
    """
    return 1 / (1 + math.exp(-0.004 * cp))


def winrate_to_accuracy(wr_before: float, wr_after: float) -> float:
    """
    Converts win-rate change to an accuracy percentage (0-100), using
    the Lichess accuracy formula.
    """
    accuracy = 103.1668 * math.exp(-0.04354 * (wr_before - wr_after) * 100) - 3.1669
    return max(0.0, min(100.0, accuracy))


def calculate_accuracy(
    evals_before: List[int],
    evals_after: List[int],
    is_white: List[bool],
    for_white: bool,
) -> float:
    """
    Full game accuracy for one color (0-100).
    """
    accuracies: List[float] = []
    for i, w in enumerate(is_white):
        if w != for_white:
            continue
        wr_before = centipawns_to_winrate(evals_before[i])
        wr_after  = centipawns_to_winrate(evals_after[i])
        accuracies.append(winrate_to_accuracy(wr_before, wr_after))

    if not accuracies:
        return 100.0
    return sum(accuracies) / len(accuracies)
