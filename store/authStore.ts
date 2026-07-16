import { create } from 'zustand';
import { tokenStorage } from '../lib/security/tokenStorage';
import { UserRole, AuthUser } from '../types';

interface AuthState {
  token:         string | null;
  role:          UserRole | null;
  user:          AuthUser | null;
  isAuthenticated: boolean;
  isGuest:       boolean;

  // Actions
  setAuth:       (token: string, role: UserRole, user?: AuthUser) => Promise<void>;
  logout:        () => Promise<void>;
  continueAsGuest: () => void;
  restoreSession:  () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token:           null,
  role:            null,
  user:            null,
  isAuthenticated: false,
  isGuest:         false,

  setAuth: async (token, role, user) => {
    await tokenStorage.saveToken(token);
    await tokenStorage.saveRole(role);
    if (user) await tokenStorage.saveUser(JSON.stringify(user));
    set({ token, role, user: user ?? null, isAuthenticated: true, isGuest: false });
  },

  logout: async () => {
    await tokenStorage.clearAll();
    set({ token: null, role: null, user: null, isAuthenticated: false, isGuest: false });
  },

  continueAsGuest: () => {
    set({ isGuest: true, isAuthenticated: false });
  },

  restoreSession: async () => {
    const token = await tokenStorage.getToken();
    const role  = await tokenStorage.getRole() as UserRole | null;
    const raw   = await tokenStorage.getUser();
    const user  = raw ? (JSON.parse(raw) as AuthUser) : null;

    if (token && role) {
      set({ token, role, user, isAuthenticated: true, isGuest: false });
    }
  },
}));
