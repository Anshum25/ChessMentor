import { apiClient } from './api';

export interface Game {
  id: string;
  user_id: number;
  status: 'ACTIVE' | 'DRAW' | 'CHECKMATE' | 'STALEMATE' | 'ABANDONED';
  fen: string;
  pgn: string;
  created_at: string;
  updated_at: string | null;
}

export interface Move {
  id: string;
  game_id: string;
  move_number: number;
  uci_move: string;
  san_move: string;
  fen_after: string;
  created_at: string;
}

export const createGame = async (): Promise<Game> => {
  const res = await apiClient.post<Game>('/games');
  return res.data;
};

export const getGame = async (gameId: string): Promise<Game> => {
  const res = await apiClient.get<Game>(`/games/${gameId}`);
  return res.data;
};

export const getGameHistory = async (gameId: string): Promise<Move[]> => {
  const res = await apiClient.get<Move[]>(`/games/${gameId}/history`);
  return res.data;
};

export const makeMove = async (gameId: string, uciMove: string): Promise<Move> => {
  const res = await apiClient.post<Move>(`/games/${gameId}/move`, { uci_move: uciMove });
  return res.data;
};

export const deleteGame = async (gameId: string): Promise<void> => {
  await apiClient.delete(`/games/${gameId}`);
};
