import { create } from 'zustand';
import { AdminRole, AdminUser } from './types';
import { ADMIN_DEMO_PROFILES } from './mocks';

const ADMIN_SESSION_KEY = 'poppins_admin_session_v1';

interface AdminAuthState {
  isAuthenticated: boolean;
  user: AdminUser | null;
  loginAsRole: (role: AdminRole, email?: string) => AdminUser;
  switchRole: (role: AdminRole) => AdminUser;
  logout: () => void;
}

function loadSession(): { isAuthenticated: boolean; user: AdminUser | null } {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return { isAuthenticated: false, user: null };
    const parsed = JSON.parse(raw) as { isAuthenticated: boolean; user: AdminUser | null };
    return {
      isAuthenticated: Boolean(parsed.isAuthenticated && parsed.user),
      user: parsed.user ?? null,
    };
  } catch {
    return { isAuthenticated: false, user: null };
  }
}

export const useAdminAuthStore = create<AdminAuthState>((set) => {
  const initial = loadSession();

  const persist = (role: AdminRole, email?: string) => {
    const template =
      ADMIN_DEMO_PROFILES.find((p) => p.role === role) ?? ADMIN_DEMO_PROFILES[0];
    const user: AdminUser = {
      ...template,
      email: email?.trim() ? email.trim() : template.email,
    };
    const next = { isAuthenticated: true, user };
    localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(next));
    set(next);
    return user;
  };

  return {
    isAuthenticated: initial.isAuthenticated,
    user: initial.user,
    loginAsRole: (role, email) => persist(role, email),
    switchRole: (role) => persist(role),
    logout: () => {
      const next = { isAuthenticated: false, user: null };
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(next));
      set(next);
    },
  };
});
