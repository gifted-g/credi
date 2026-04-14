import { create } from 'zustand';
import { User, LoginRequest, SignupRequest } from '@/lib/types';
import { authAPI } from '@/lib/api/endpoints';
import Cookies from 'js-cookie';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;

  // Actions
  login: (credentials: LoginRequest) => Promise<void>;
  signup: (data: SignupRequest) => Promise<void>;
  logout: () => void;
  setUser: (user: User | null) => void;
  clearError: () => void;
  initializeAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: false,
  error: null,
  isAuthenticated: false,

  login: async (credentials: LoginRequest) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authAPI.login(credentials);
      const { access_token, refresh_token, user } = response.data;

      Cookies.set('access_token', access_token, { secure: true, sameSite: 'strict' });
      Cookies.set('refresh_token', refresh_token, { secure: true, sameSite: 'strict' });

      set({
        user,
        token: access_token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      set({
        error: errorMessage,
        isLoading: false,
      });
      throw error;
    }
  },

  signup: async (data: SignupRequest) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authAPI.signup(data);
      const { access_token, refresh_token, user } = response.data;

      Cookies.set('access_token', access_token, { secure: true, sameSite: 'strict' });
      Cookies.set('refresh_token', refresh_token, { secure: true, sameSite: 'strict' });

      set({
        user,
        token: access_token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Signup failed';
      set({
        error: errorMessage,
        isLoading: false,
      });
      throw error;
    }
  },

  logout: () => {
    Cookies.remove('access_token');
    Cookies.remove('refresh_token');
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      error: null,
    });
  },

  setUser: (user: User | null) => {
    set({
      user,
      isAuthenticated: !!user,
    });
  },

  clearError: () => {
    set({ error: null });
  },

  initializeAuth: async () => {
    const token = Cookies.get('access_token');
    if (token) {
      try {
        const response = await authAPI.me();
        set({
          user: response.data,
          token,
          isAuthenticated: true,
        });
      } catch {
        Cookies.remove('access_token');
        Cookies.remove('refresh_token');
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        });
      }
    }
  },
}));
