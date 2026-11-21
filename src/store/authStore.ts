import { create } from 'zustand';

interface AuthUser {
  email: string;
  name: string;
  role: 'empresa' | 'administrador';
}

interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
  login: (email: string, pass: string, role?: AuthUser['role']) => boolean;
  logout: () => void;
}

const DEMO_USER: AuthUser = {
  email: 'empresa@demo.test',
  name: 'Hogar Claro (demo)',
  role: 'empresa',
};

const DEMO_ADMIN: AuthUser = {
  email: 'admin@demo.test',
  name: 'Admin Poppins',
  role: 'administrador',
};

export const useAuthStore = create<AuthState>((set) => {
  const storedAuth = localStorage.getItem('poppins_auth_session');
  const initialAuth = storedAuth ? JSON.parse(storedAuth) : { isAuthenticated: true, user: DEMO_USER };

  return {
    isAuthenticated: initialAuth.isAuthenticated ?? true,
    user: initialAuth.user ?? DEMO_USER,
    login: (email: string, _pass: string, role: AuthUser['role'] = 'empresa') => {
      // Validación demo: cualquier ingreso con credenciales no vacías
      const valid = email.trim().length > 0 && _pass !== undefined;
      if (valid) {
        const base = role === 'administrador' ? DEMO_ADMIN : DEMO_USER;
        const session = { isAuthenticated: true, user: { ...base, email } };
        localStorage.setItem('poppins_auth_session', JSON.stringify(session));
        set(session);
        return true;
      }
      return false;
    },
    logout: () => {
      const session = { isAuthenticated: false, user: null };
      localStorage.setItem('poppins_auth_session', JSON.stringify(session));
      set(session);
    },
  };
});
