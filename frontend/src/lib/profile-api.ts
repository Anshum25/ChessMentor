import { apiClient } from './api';

export interface Profile {
  id: string;
  email: string;
  is_active: boolean;
  is_superuser: boolean;
}

export const getProfile = async (): Promise<Profile> => {
  const res = await apiClient.get<Profile>('/users/me');
  return res.data;
};
