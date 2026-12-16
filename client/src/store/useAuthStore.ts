"use client";

// Global auth state (Zustand): tracks logged-in user and handles login, register, logout, and /me refresh.

import { create } from "zustand";
import { apiRequest } from "@/lib/api";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  initialized: boolean;
  loading: boolean;
  fetchMe: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  initialized: false,
  loading: false,

  fetchMe: async () => {
    try {
      const data = await apiRequest<{ user: User }>("/auth/me");
      set({ user: data.user, initialized: true });
    } catch {
      set({ user: null, initialized: true });
    }
  },

  login: async (email, password) => {
    set({ loading: true });
    try {
      const data = await apiRequest<{ user: User }>("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      set({ user: data.user, loading: false, initialized: true });
      return data.user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  register: async (name, email, password) => {
    set({ loading: true });
    try {
      const data = await apiRequest<{ user: User }>("/auth/register", {
        method: "POST",
        body: { name, email, password },
      });
      set({ user: data.user, loading: false, initialized: true });
      return data.user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  logout: async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } finally {
      set({ user: null });
    }
  },
}));