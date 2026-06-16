import { create } from "zustand";
import { persist } from "zustand/middleware";

import { AUTH_STORAGE_KEY } from "@/lib/config";
import { ApiError } from "@/services/apiClient";
import { login as loginApi } from "@/services/authApi";

type AuthState = {
  accessToken: string | null;
  username: string | null;
  department: string | null;
  roles: string[];
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      username: null,
      department: null,
      roles: [],
      isLoading: false,
      error: null,
      login: async (username, password) => {
        set({ isLoading: true, error: null });
        try {
          const s = await loginApi(username, password);
          set({
            accessToken: s.accessToken,
            username: s.username,
            department: s.department,
            roles: s.roles,
            isLoading: false
          });
        } catch (e) {
          set({
            isLoading: false,
            error: e instanceof ApiError ? e.message : "Login failed"
          });
          throw e;
        }
      },
      logout: () =>
        set({ accessToken: null, username: null, department: null, roles: [], error: null }),
      clearError: () => set({ error: null })
    }),
    {
      name: AUTH_STORAGE_KEY,
      partialize: (s) => ({
        accessToken: s.accessToken,
        username: s.username,
        department: s.department,
        roles: s.roles
      })
    }
  )
);

export function useIsAuthenticated() {
  return useAuthStore((s) => Boolean(s.accessToken));
}

export function useIsAdmin() {
  return useAuthStore((s) => s.roles.includes("admin"));
}
