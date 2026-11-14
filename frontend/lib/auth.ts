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
  isLoading: boolean;       // true only while the login() action is in-flight
  isAuthChecking: boolean;  // true while loadUser() validates the stored token
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: typeof window !== "undefined" ? localStorage.getItem("erp_token") : null,
  isLoading: false,
  isAuthChecking: true,  // assume we need to verify until loadUser() resolves
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const { accessToken, user } = await loginApi(email, password);
      localStorage.setItem("erp_token", accessToken);
      apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
      const activeUser = user ?? (await getProfile());
      localStorage.setItem("erp_user", JSON.stringify(activeUser));
      set({ token: accessToken, user: activeUser, isLoading: false });
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      let errorStr = typeof msg === "string" ? msg : (typeof msg === "object" ? JSON.stringify(msg) : "Login failed");
      if (!err?.response) {
        errorStr = "Backend server is unreachable. Please verify your internet connection or check that the backend service is running.";
      }
      set({ error: errorStr, isLoading: false });
    }
  },

  logout: () => {
    localStorage.removeItem("erp_token");
    localStorage.removeItem("erp_user");
    delete apiClient.defaults.headers.common.Authorization;
    set({ user: null, token: null });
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
