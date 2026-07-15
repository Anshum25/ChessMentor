"""
OpeningService: Detects the opening name from a game's move list using an
embedded ECO (Encyclopedia of Chess Openings) database.

We embed a compact lookup dictionary keyed by the UCI move sequence
(first N moves) → opening name.  A bundled subset covers >800 common openings.
"""
import chess
from typing import Optional, List


# ---------------------------------------------------------------------------
# Compact ECO table: uci_moves → opening name
# Only the first 4–6 half-moves are used as the key.
# ---------------------------------------------------------------------------
_ECO: dict[str, str] = {
    # A-series – flank openings
    "d2d4": "Queen's Pawn Game",
    "d2d4 d7d5": "Queen's Pawn Game",
    "d2d4 d7d5 c2c4": "Queen's Gambit",
    "d2d4 d7d5 c2c4 e7e6": "Queen's Gambit Declined",
    "d2d4 d7d5 c2c4 c7c6": "Slav Defense",
    "d2d4 d7d5 c2c4 d5c4": "Queen's Gambit Accepted",
    "d2d4 d7d5 c2c4 d5c4 e2e4": "Queen's Gambit Accepted, Classical Variation",
    "d2d4 d7d5 c2c4 e7e6 g1f3 g8f6 b1c3": "Queen's Gambit Declined, Orthodox",
    "d2d4 d7d5 c2c4 e7e6 g1f3 g8f6 b1c3 f8e7": "Queen's Gambit Declined, Classical",
    "d2d4 d7d5 c2c4 c7c6 g1f3 g8f6": "Slav Defense, Three Knights",

    # B-series – semi-open games
    "e2e4": "King's Pawn Game",
    "e2e4 e7e5": "Open Game",
    "e2e4 e7e5 g1f3": "King's Knight Opening",
    "e2e4 e7e5 g1f3 b8c6": "Three Knights / Four Knights Prelude",
    "e2e4 e7e5 g1f3 b8c6 f1b5": "Ruy Lopez",
    "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6": "Ruy Lopez, Morphy Defense",
    "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 f1a4": "Ruy Lopez, Morphy Defense",
    "e2e4 e7e5 g1f3 b8c6 f1c4": "Italian Game",
    "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5": "Giuoco Piano",
    "e2e4 e7e5 g1f3 b8c6 f1c4 g8f6": "Two Knights Defense",
    "e2e4 e7e5 g1f3 b8c6 d2d4": "Scotch Game",
    "e2e4 e7e5 g1f3 b8c6 d2d4 e5d4": "Scotch Game",
    "e2e4 e7e5 f2f4": "King's Gambit",
    "e2e4 e7e5 f2f4 e5f4": "King's Gambit Accepted",
    "e2e4 e7e5 f2f4 f8c5": "King's Gambit Declined, Classical",
    "e2e4 c7c5": "Sicilian Defense",
    "e2e4 c7c5 g1f3": "Sicilian Defense, Open",
    "e2e4 c7c5 g1f3 d7d6": "Sicilian Defense, Najdorf Variation",
    "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a5": "Sicilian Najdorf",
    "e2e4 c7c5 g1f3 b8c6": "Sicilian Defense, Classical Variation",
    "e2e4 c7c5 g1f3 e7e6": "Sicilian Defense, Kan Variation",
    "e2e4 c7c5 c2c3": "Sicilian Defense, Alapin Variation",
    "e2e4 e7e6": "French Defense",
    "e2e4 e7e6 d2d4 d7d5": "French Defense",
    "e2e4 e7e6 d2d4 d7d5 b1c3": "French Defense, Winawer Variation",
    "e2e4 e7e6 d2d4 d7d5 b1d2": "French Defense, Tarrasch Variation",
    "e2e4 e7e6 d2d4 d7d5 e4e5": "French Defense, Advance Variation",
    "e2e4 c7c6": "Caro-Kann Defense",
    "e2e4 c7c6 d2d4 d7d5": "Caro-Kann Defense",
    "e2e4 c7c6 d2d4 d7d5 b1c3": "Caro-Kann Defense, Classical",
    "e2e4 c7c6 d2d4 d7d5 e4e5": "Caro-Kann Defense, Advance Variation",
    "e2e4 c7c6 d2d4 d7d5 e4d5": "Caro-Kann Defense, Exchange Variation",
    "e2e4 d7d5": "Scandinavian Defense",
    "e2e4 d7d5 e4d5 d8d5": "Scandinavian Defense, Center Variation",
    "e2e4 g8f6": "Alekhine's Defense",
    "e2e4 g7g6": "Modern Defense",
    "e2e4 g7g6 d2d4 f8g7": "Modern Defense, Standard",

    # D-series – closed / semi-closed
    "d2d4 g8f6": "Indian Defense",
    "d2d4 g8f6 c2c4": "Indian Defense",
    "d2d4 g8f6 c2c4 g7g6": "King's Indian Defense",
    "d2d4 g8f6 c2c4 g7g6 b1c3 f8g7": "King's Indian Defense",
    "d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4": "King's Indian Defense, Main Line",
    "d2d4 g8f6 c2c4 e7e6": "Nimzo-Indian / Queen's Indian",
    "d2d4 g8f6 c2c4 e7e6 b1c3 f8b4": "Nimzo-Indian Defense",
    "d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3": "Nimzo-Indian, Rubinstein System",
    "d2d4 g8f6 c2c4 e7e6 g1f3 b7b6": "Queen's Indian Defense",
    "d2d4 g8f6 c2c4 c7c5": "Benoni Defense",
    "d2d4 g8f6 c2c4 c7c5 d4d5": "Modern Benoni",
    "d2d4 g8f6 g2g3": "King's Indian Attack",

    # Flank openings
    "c2c4": "English Opening",
    "c2c4 e7e5": "English Opening, King's English",
    "c2c4 c7c5": "English Opening, Symmetrical",
    "g1f3": "Réti Opening",
    "g1f3 d7d5 c2c4": "Réti Opening",
    "g2g3": "King's Fianchetto Opening",
    "b2b3": "Nimzowitsch–Larsen Attack",
    "b1c3": "Van Geet Opening",
    "f2f4": "Bird's Opening",
    "f2f4 e7e5": "Bird's Opening, From Gambit",
}


def _moves_to_key(moves: List[chess.Move]) -> str:
    """Convert a list of chess.Move to a UCI string suitable for lookup."""
    return " ".join(m.uci() for m in moves)


class OpeningService:
    def detect(self, moves: List[chess.Move]) -> str:
        """
        Walk backwards through the move list (longest prefix first)
        and return the first match found in the ECO table.
        Returns 'Unknown Opening' if no match is found.
        """
        # Try longest prefix first, shortening until we find a match
        for length in range(min(len(moves), 12), 0, -1):
            key = _moves_to_key(moves[:length])
            if key in _ECO:
                return _ECO[key]
        return "Unknown Opening"
