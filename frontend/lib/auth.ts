"use client";

import { create } from "zustand";
import { apiClient, getProfile, login as loginApi } from "./api";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "teacher" | "student";
};

type AuthState = {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthChecking: boolean;
  error: string | null;
  clearError: () => void;
  login: (
    email: string,
    password: string,
    expectedRole?: "admin" | "teacher" | "student"
  ) => Promise<boolean>;
  logout: () => void;
  loadUser: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: typeof window !== "undefined" ? localStorage.getItem("erp_token") : null,
  isLoading: false,
  isAuthChecking: true,
  error: null,

  clearError: () => set({ error: null }),

  login: async (email, password, expectedRole) => {
    set({ isLoading: true, error: null });
    try {
      const { accessToken, user } = await loginApi(email, password, expectedRole);
      localStorage.setItem("erp_token", accessToken);
      apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
      const activeUser = user ?? (await getProfile());
      localStorage.setItem("erp_user", JSON.stringify(activeUser));
      set({ token: accessToken, user: activeUser, isLoading: false, error: null });
      return true;
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      let errorStr =
        typeof msg === "string"
          ? msg
          : Array.isArray(msg)
          ? msg.join(", ")
          : typeof msg === "object"
          ? JSON.stringify(msg)
          : "Login failed";
      if (!err?.response) {
        errorStr =
          "Backend server is not running or unreachable. Please start the backend.";
      }
      set({ error: errorStr, isLoading: false });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem("erp_token");
    localStorage.removeItem("erp_user");
    delete apiClient.defaults.headers.common.Authorization;
    set({ user: null, token: null, error: null });
  },

  loadUser: async () => {
    const token = localStorage.getItem("erp_token");
    if (!token) {
      delete apiClient.defaults.headers.common.Authorization;
      set({ user: null, token: null, isAuthChecking: false });
      return;
    }

    set({ isAuthChecking: true });
    try {
      apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
      const profile = await getProfile();
      set({ user: profile, token, isAuthChecking: false });
    } catch {
      localStorage.removeItem("erp_token");
      localStorage.removeItem("erp_user");
      delete apiClient.defaults.headers.common.Authorization;
      set({ user: null, token: null, isAuthChecking: false });
    }
  },
}));
