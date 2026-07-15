import { apiClient } from './api';

export interface Mission {
  id: string;
  title: string;
  description: string;
  type: string;
  status: string;
  target_value: number;
  current_value: number;
  expires_at: string;
}

export interface Recommendation {
  title: string;
  description: string;
  type: string;
  difficulty: string;
}

export interface LearningProfileData {
  games_analyzed: number;
  opening_accuracy: number;
  middlegame_accuracy: number;
  endgame_accuracy: number;
  tactics_stats: Record<string, number>;
  strengths: string[];
  weaknesses: string[];
  learning_streak: number;
  estimated_rating: number;
}

export interface LearningDashboardData {
  profile: LearningProfileData;
  missions: Mission[];
  recommendations: Recommendation[];
  goals: string[];
}

export async function fetchLearningDashboard(): Promise<LearningDashboardData> {
  const response = await apiClient.get<LearningDashboardData>('/learning/profile');
  return response.data;
}
