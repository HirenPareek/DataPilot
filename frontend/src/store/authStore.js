import { create } from 'zustand';
import { api } from '../lib/api';

export const useAuthStore = create((set, get) => ({
  user: null,
  organization: null,
  isLoading: true,
  isAuthenticated: false,

  setAuth: (user, organization) =>
    set({ user, organization, isAuthenticated: true, isLoading: false }),

  clearAuth: () =>
    set({ user: null, organization: null, isAuthenticated: false, isLoading: false }),

  initialize: async () => {
    try {
      const data = await api.get('/auth/me');
      set({
        user: data.user,
        organization: data.organization,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      try {
        const refreshed = await api.post('/auth/refresh');
        set({
          user: refreshed.user,
          organization: refreshed.organization,
          isAuthenticated: true,
          isLoading: false,
        });
      } catch {
        set({ isLoading: false, isAuthenticated: false });
      }
    }
  },

  login: async (email, password, rememberMe) => {
    const data = await api.post('/auth/login', { email, password, rememberMe });
    set({
      user: data.user,
      organization: data.organization,
      isAuthenticated: true,
    });
    return data;
  },

  register: async (formData) => {
    const data = await api.post('/auth/register', formData);
    set({
      user: data.user,
      organization: data.organization,
      isAuthenticated: true,
    });
    return data;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      get().clearAuth();
    }
  },
}));
