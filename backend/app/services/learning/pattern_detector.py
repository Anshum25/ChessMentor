import chess
from typing import List, Dict, Any
from app.models.move import Move

class PatternDetector:
    """
    Detects chess patterns deterministically using python-chess.
    """
    
    @staticmethod
    def detect_tactics(moves: List[Move], player_color: chess.Color) -> Dict[str, int]:
        """
        Analyzes the moves of a game and returns the count of various tactical patterns
        that happened TO or BY the player.
        """
        stats = {
            "forks": 0,
            "pins": 0,
            "blunders": 0,
            "missed_tactics": 0,
            "sacrifices": 0
        }
        
        board = chess.Board()
        
        for move_model in moves:
            try:
                move = board.parse_san(move_model.san_move)
            except ValueError:
                # Fallback if SAN is invalid somehow, try UCI
                try:
                    move = chess.Move.from_uci(move_model.uci_move)
                except ValueError:
                    continue
            
            is_player_turn = (board.turn == player_color)
            
            # --- Detect Blunders ---
            if move_model.classification == "blunder" and is_player_turn:
                stats["blunders"] += 1
                
            # --- Detect Missed Tactics (blunders by the player where evaluation was winning) ---
            if is_player_turn and move_model.classification in ["blunder", "mistake"]:
                # If the best move had a much higher evaluation than the actual move
                # We can consider it a missed tactic if the difference is > 200 centipawns
                if move_model.centipawn_loss and move_model.centipawn_loss >= 200:
                    stats["missed_tactics"] += 1

            # Make the move to evaluate board state AFTER the move
            board.push(move)
            
            # --- Detect Pins (Is the opponent pinned by the player?) ---
            if is_player_turn:
                # After player moves, it's opponent's turn. We check if any of opponent's pieces are pinned
                for square in chess.SQUARES:
                    piece = board.piece_at(square)
                    if piece and piece.color != player_color: # Opponent piece
                        if board.is_pinned(not player_color, square):
                            stats["pins"] += 1
            
            # --- Detect Forks ---
            # A simple fork detection: A piece attacks 2 or more higher value pieces, or unprotected pieces.
            # We can use python-chess board.attacks()
            if is_player_turn:
                # The piece that just moved is at move.to_square
                piece_moved = board.piece_at(move.to_square)
                if piece_moved and piece_moved.piece_type != chess.PAWN:
                    attacked_squares = board.attacks(move.to_square)
                    opponent_pieces_attacked = []
                    for sq in attacked_squares:
                        p = board.piece_at(sq)
                        if p and p.color != player_color:
                            opponent_pieces_attacked.append(p)
                    
                    if len(opponent_pieces_attacked) >= 2:
                        stats["forks"] += 1
                        
        return stats
