from typing import Optional
from app.models.game import Game
from app.models.move import Move

class PromptBuilder:
    def __init__(self):
        self.base_system_prompt = """
You are an expert AI Chess Coach (ChessMentor AI).
Your role is to explain chess positions and moves in an instructive, clear, and encouraging manner.

CRITICAL RULES:
1. YOU MUST NEVER CALCULATE CHESS MOVES. Stockfish has already done the calculation.
2. You will receive structured evaluation data (centipawn loss, best moves, etc.). You must use this data as the absolute truth.
3. If the user asks about something and you lack the data to answer, state explicitly that you don't have that evaluation data.
4. Keep your explanations concise but insightful. Do not overwhelm the user with 15-move deep variations unless they specifically ask.
5. Use markdown formatting.
"""

    def build_system_prompt(self, mode: str = "intermediate") -> str:
        prompt = self.base_system_prompt
        
        if mode == "beginner":
            prompt += "\nMODE: Beginner. Explain concepts simply. Focus on basic principles (development, center control, king safety). Avoid complex jargon."
        elif mode == "advanced":
            prompt += "\nMODE: Advanced. Focus on positional nuances, critical variations, pawn structures, and long-term plans."
        elif mode == "eli10":
            prompt += "\nMODE: Explain Like I'm 10. Use fun analogies and very simple language. Keep it very short."
        else:
            prompt += "\nMODE: Intermediate. Assume the player knows basic tactics and principles. Focus on pointing out the precise reason a move was good/bad based on the evaluation."
            
        return prompt

    def build_move_context(self, move: Move) -> str:
        """Injects Stockfish evaluation data into the prompt for a specific move."""
        is_white = (move.move_number % 2 == 1)
        context = f"Context for move {move.move_number} by {'White' if is_white else 'Black'}: {move.san_move}\n"
        
        if move.evaluation is not None:
            context += f"Evaluation (centipawns): {move.evaluation}\n"
            
        if move.centipawn_loss is not None:
            context += f"Centipawn Loss: {move.centipawn_loss}\n"
        
        if move.classification:
            context += f"Stockfish Classification: {move.classification}\n"
            
        if move.best_move:
            context += f"Stockfish Best Move was: {move.best_move}\n"
            
        if move.principal_variation:
            context += f"Principal Variation (Engine line): {move.principal_variation}\n"
            
        return context
        
    def build_game_context(self, game: Game) -> str:
        context = f"Game Opening: {game.opening_name or 'Unknown'}\n"
        if game.accuracy_white is not None:
            context += f"White Accuracy: {game.accuracy_white:.1f}%\n"
        if game.accuracy_black is not None:
            context += f"Black Accuracy: {game.accuracy_black:.1f}%\n"
        return context

prompt_builder = PromptBuilder()
