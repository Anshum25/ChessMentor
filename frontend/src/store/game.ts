import { create } from 'zustand';
import { Game, Move } from '@/lib/game-api';

interface GameState {
  activeGame: Game | null;
  moves: Move[];
  orientation: 'white' | 'black';
  showCoordinates: boolean;
  
  isEngineThinking: boolean;
  engineDifficulty: string;
  evaluation: number;
  
  // Actions
  setActiveGame: (game: Game | null) => void;
  setMoves: (moves: Move[]) => void;
  addMove: (move: Move) => void;
  toggleOrientation: () => void;
  toggleCoordinates: () => void;
  setEngineThinking: (isThinking: boolean) => void;
  setEngineDifficulty: (difficulty: string) => void;
  setEvaluation: (evalScore: number) => void;
  resetState: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  activeGame: null,
  moves: [],
  orientation: 'white',
  showCoordinates: true,
  isEngineThinking: false,
  engineDifficulty: 'Intermediate',
  evaluation: 0,

  setActiveGame: (game) => set({ activeGame: game }),
  setMoves: (moves) => set({ moves }),
  addMove: (move) => set((state) => ({ moves: [...state.moves, move] })),
  toggleOrientation: () => set((state) => ({ orientation: state.orientation === 'white' ? 'black' : 'white' })),
  toggleCoordinates: () => set((state) => ({ showCoordinates: !state.showCoordinates })),
  setEngineThinking: (isThinking) => set({ isEngineThinking: isThinking }),
  setEngineDifficulty: (difficulty) => set({ engineDifficulty: difficulty }),
  setEvaluation: (evalScore) => set({ evaluation: evalScore }),
  resetState: () => set({ activeGame: null, moves: [], orientation: 'white', showCoordinates: true, isEngineThinking: false, evaluation: 0 }),
}));
