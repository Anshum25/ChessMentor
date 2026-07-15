import { apiClient } from './api';

export interface EngineMoveRequest {
  fen: string;
  difficulty: string;
}

export interface EngineMoveResponse {
  best_move: string;
  evaluation: number;
}

export interface EngineStatusResponse {
  status: string;
}

export const startEngine = async (): Promise<EngineStatusResponse> => {
  const response = await api.post('/engine/start');
  return response.data;
};

export const stopEngine = async (): Promise<EngineStatusResponse> => {
  const response = await api.post('/engine/stop');
  return response.data;
};

export const getEngineStatus = async (): Promise<EngineStatusResponse> => {
  const response = await apiClient.get('/engine/status');
  return response.data;
};

export const getEngineMove = async (fen: string, difficulty: string = "Intermediate"): Promise<EngineMoveResponse> => {
  const response = await apiClient.post('/engine/move', { fen, difficulty });
  return response.data;
};
