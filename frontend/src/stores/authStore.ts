import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User, UserRole } from '@/types';
import { DEMO_USERS } from '@/mocks';
import { STORAGE_KEYS } from '@/constants';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  rememberMe: boolean;
  theme: 'light' | 'dark';
  hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  loginWithCredentials: (email: string, password: string, rememberMe?: boolean) => { success: boolean; user?: User; error?: string };
  loginAsRole: (role: UserRole, rememberMe?: boolean) => User;
  registerUser: (data: { name: string; email: string; phone: string; role: UserRole }) => User;
  logout: () => void;
  updateCurrentUser: (patch: Partial<User>) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      rememberMe: true,
      theme: 'light',
      hasHydrated: false,

      setHasHydrated: (state) => set({ hasHydrated: state }),

      loginWithCredentials: (email, password, rememberMe = true) => {
        const normalizedEmail = email.trim().toLowerCase();
        if (!password || password.length < 4) {
          return { success: false, error: 'Password must be at least 4 characters.' };
        }
        const matched = DEMO_USERS.find((u) => u.email.toLowerCase() === normalizedEmail);
        if (!matched) {
          return {
            success: false,
            error: 'Demo account not found. Try a Demo Role button or e.g. customer@bitebridge.com / demo123.',
          };
        }
        const sessionUser: User = { ...matched, lastLoginAt: new Date().toISOString() };
        const token = `demo-jwt-${matched.role}-${Date.now()}`;
        set({
          user: sessionUser,
          token,
          isAuthenticated: true,
          rememberMe,
        });
        return { success: true, user: sessionUser };
      },

      loginAsRole: (role, rememberMe = true) => {
        const matched = DEMO_USERS.find((u) => u.role === role) ?? DEMO_USERS[0];
        const sessionUser: User = { ...matched, lastLoginAt: new Date().toISOString() };
        const token = `demo-jwt-${role}-${Date.now()}`;
        set({
          user: sessionUser,
          token,
          isAuthenticated: true,
          rememberMe,
        });
        return sessionUser;
      },

      registerUser: ({ name, email, phone, role }) => {
        const newUser: User = {
          id: `user-${Date.now()}`,
          name,
          email,
          phone,
          role,
          isActive: true,
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          preferences: { theme: get().theme, notifications: true, language: 'en', currency: 'INR' },
        };
        set({
          user: newUser,
          token: `demo-jwt-${role}-${Date.now()}`,
          isAuthenticated: true,
          rememberMe: true,
        });
        return newUser;
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        });
      },

      updateCurrentUser: (patch) => {
        const current = get().user;
        if (!current) return;
        set({ user: { ...current, ...patch } });
      },

      setTheme: (theme) => {
        set({ theme });
        if (typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', theme === 'dark');
        }
      },

      toggleTheme: () => {
        const next = get().theme === 'light' ? 'dark' : 'light';
        get().setTheme(next);
      },
    }),
    {
      name: STORAGE_KEYS.user,
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
        if (state && typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', state.theme === 'dark');
        }
      },
    }
  )
);
