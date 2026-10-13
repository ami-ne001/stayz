import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User } from '@/types/auth';

// ─── State shape ────────────────────────────────────────────────────────────

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean; // false until persist middleware has rehydrated from localStorage
}

// ─── Actions shape ───────────────────────────────────────────────────────────

interface AuthActions {
  /** Called after a successful login / register response */
  setAuth: (user: User, token: string) => void;
  /** Update the stored user (e.g. after profile update) */
  setUser: (user: User) => void;
  /** Wipe all auth state */
  clearAuth: () => void;
  /** Called by the hydration listener once rehydration is complete */
  setHydrated: () => void;
}

// ─── Store ───────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set) => ({
      // Initial state
      user: null,
      token: null,
      isAuthenticated: false,
      isHydrated: false,

      // Actions
      setAuth: (user, token) =>
        set({ user, token, isAuthenticated: true }),

      setUser: (user) =>
        set({ user }),

      clearAuth: () =>
        set({ user: null, token: null, isAuthenticated: false }),

      setHydrated: () =>
        set({ isHydrated: true }),
    }),
    {
      name: 'stayz-auth-storage',
      storage: createJSONStorage(() => localStorage),
      // Only persist these keys — never persist ephemeral flags
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    }
  )
);

// ─── Selector helpers (stable references, avoid re-renders) ──────────────────

export const selectUser = (s: AuthState & AuthActions) => s.user;
export const selectToken = (s: AuthState & AuthActions) => s.token;
export const selectIsAuthenticated = (s: AuthState & AuthActions) => s.isAuthenticated;
export const selectIsHydrated = (s: AuthState & AuthActions) => s.isHydrated;
export const selectRole = (s: AuthState & AuthActions) => s.user?.role ?? null;
