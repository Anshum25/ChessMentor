import { apiClient } from './api';

export interface CoachingMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  context_move_number?: number;
  created_at: string;
}

export const coachingApi = {
  getHistory: async (gameId: string): Promise<CoachingMessage[]> => {
    const { data } = await apiClient.get(`/coaching/${gameId}/history`);
    return data;
  }
};
