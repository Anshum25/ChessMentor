import { apiClient } from './api';

export interface MoveAnalysis {
  id: string;
  move_number: number;
  uci_move: string;
  san_move: string;
  fen_after: string;
  evaluation: number | null;
  best_move: string | null;
  principal_variation: string | null;
  search_depth: number | null;
  centipawn_loss: number | null;
  classification: string | null;
}

export interface GameAnalysis {
  id: string;
  status: string;
  analysis_status: 'NONE' | 'ANALYZING' | 'COMPLETED' | 'FAILED';
  opening_name: string | null;
  accuracy_white: number | null;
  accuracy_black: number | null;
  acpl_white: number | null;
  acpl_black: number | null;
  moves: MoveAnalysis[] | null;
}

export const triggerAnalysis = async (gameId: string): Promise<{ message: string; game_id: string }> => {
  const res = await apiClient.post(`/analysis/game/${gameId}`);
  return res.data;
};

export const getGameAnalysis = async (gameId: string): Promise<GameAnalysis> => {
  const res = await apiClient.get(`/analysis/game/${gameId}`);
  return res.data;
};

export const getMoveAnalysis = async (moveId: string): Promise<MoveAnalysis> => {
  const res = await apiClient.get(`/analysis/move/${moveId}`);
  return res.data;
};
