import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface User {
  id: number;
  email: string;
  role: string;
  is_active: boolean;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, accessToken: string) => void;
  setAccessToken: (accessToken: string) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  devtools((set) => ({
    user: null,
    accessToken: null,
    isAuthenticated: false,
    setAuth: (user, accessToken) => set({ user, accessToken, isAuthenticated: true }),
    setAccessToken: (accessToken) => set({ accessToken, isAuthenticated: true }),
    setUser: (user) => set({ user }),
    logout: () => set({ user: null, accessToken: null, isAuthenticated: false }),
  }))
);
