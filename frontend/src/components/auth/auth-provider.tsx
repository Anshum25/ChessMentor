'use client';

import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/auth';
import { authApi } from '@/lib/auth-api';

/**
 * AuthProvider runs on mount to silently restore the user session
 * by calling the /refresh endpoint (uses the HttpOnly cookie).
 * If successful, it populates the Zustand store with a fresh access token.
 *
 * IMPORTANT: We must store the access token BEFORE calling getCurrentUser,
 * because the axios interceptor reads the token from the store. If we call
 * getCurrentUser first, the request goes out with no Authorization header → 401.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setAuth, setAccessToken, logout } = useAuthStore();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const restoreSession = async () => {
      try {
        // 1. Get a fresh access token via the HttpOnly refresh-token cookie
        const { access_token } = await authApi.refresh();

        // 2. Store the access token IMMEDIATELY so the axios interceptor can
        //    attach it to the next request (getCurrentUser below)
        setAccessToken(access_token);

        // 3. Now fetch the user profile — the interceptor will send the token
        const user = await authApi.getCurrentUser();

        // 4. Fully mark the session as authenticated
        setAuth(user, access_token);
      } catch {
        // No valid refresh token — user must log in manually
        logout();
      }
    };

    restoreSession();
  }, [setAuth, setAccessToken, logout]);

  return <>{children}</>;
}
