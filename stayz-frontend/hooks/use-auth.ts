import { useState, useCallback } from 'react';
import { authApi } from '@/lib/api';
import {
  useAuthStore,
  selectUser,
  selectIsAuthenticated,
  selectIsHydrated,
  selectRole,
} from '@/store/auth.store';
import { getErrorMessage } from '@/lib/api/client';
import type {
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
} from '@/types/auth';

// ─── useAuth ─────────────────────────────────────────────────────────────────
//
// Centralises all auth logic so components never import the store directly.
// Returns:
//   - stable state slices  (user, isAuthenticated, isHydrated, role)
//   - async mutations      (login, register, logout, updateProfile)
//   - per-mutation loading/error state

export function useAuth() {
  const user            = useAuthStore(selectUser);
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const isHydrated      = useAuthStore(selectIsHydrated);
  const role            = useAuthStore(selectRole);
  const { setAuth, setUser, clearAuth } = useAuthStore();

  // ── Shared loading / error state ─────────────────────────────────────────
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]         = useState<string | null>(null);

  const wrap = useCallback(
    async <T>(fn: () => Promise<T>): Promise<T | null> => {
      setIsLoading(true);
      setError(null);
      try {
        return await fn();
      } catch (err) {
        setError(getErrorMessage(err));
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // ── Mutations ─────────────────────────────────────────────────────────────

  const login = useCallback(
    (data: LoginRequest) =>
      wrap(async () => {
        const res = await authApi.login(data);
        setAuth(res.user, res.token);
        return res;
      }),
    [wrap, setAuth]
  );

  const register = useCallback(
    (data: RegisterRequest) =>
      wrap(async () => {
        const res = await authApi.register(data);
        setAuth(res.user, res.token);
        return res;
      }),
    [wrap, setAuth]
  );

  const logout = useCallback(
    () =>
      wrap(async () => {
        try {
          await authApi.logout();
        } catch {
          // always clear local state even if server call fails
        } finally {
          clearAuth();
        }
      }),
    [wrap, clearAuth]
  );

  const updateProfile = useCallback(
    (data: UpdateProfileRequest) =>
      wrap(async () => {
        const updated = await authApi.updateProfile(data);
        setUser(updated);
        return updated;
      }),
    [wrap, setUser]
  );

  const becomeHost = useCallback(
    () =>
      wrap(async () => {
        const res = await authApi.becomeHost();
        setAuth(res.user, res.token); // new token issued after role change
        return res;
      }),
    [wrap, setAuth]
  );

  // ── Role helpers ──────────────────────────────────────────────────────────

  const isGuest = role === 'GUEST';
  const isHost  = role === 'HOST';
  const isAdmin = role === 'ADMIN';

  return {
    // state
    user,
    isAuthenticated,
    isHydrated,
    role,
    // role booleans
    isGuest,
    isHost,
    isAdmin,
    // async mutations
    login,
    register,
    logout,
    updateProfile,
    becomeHost,
    // loading / error
    isLoading,
    error,
    clearError: () => setError(null),
  };
}
