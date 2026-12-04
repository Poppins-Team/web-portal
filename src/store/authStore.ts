import { create } from 'zustand';
import { apiClient, getErrorMessage, onApiSessionExpired, type CompanyStatus, type YoResponse } from '@/lib/api';
import { isMockMode, isSupabaseConfigured } from '@/lib/env';
import { getSupabaseClient, signOutSupabase } from '@/lib/supabase';
import { showToast } from '@/utils/toast';

export interface CompanyAuthUser {
  idPerfil: string;
  email: string;
  name: string;
  nombres: string;
  apellidos: string;
  role: 'responsable';
  empresa: {
    id: string;
    nombreComercial: string;
    razonSocial?: string;
    estado: CompanyStatus;
  } | null;
}

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AuthState {
  initialized: boolean;
  loading: boolean;
  isAuthenticated: boolean;
  user: CompanyAuthUser | null;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  /** Solo para pruebas automatizadas / modo VITE_USE_MOCKS=true */
  setMockUser: (user: CompanyAuthUser | null) => void;
}

function mapYoToCompanyUser(yo: YoResponse): CompanyAuthUser {
  const fullName = `${yo.nombres} ${yo.apellidos}`.trim() || yo.correo;
  return {
    idPerfil: yo.idPerfil,
    email: yo.correo,
    name: yo.empresa?.nombreComercial || fullName,
    nombres: yo.nombres,
    apellidos: yo.apellidos,
    role: 'responsable',
    empresa: yo.empresa ?? null,
  };
}

export const useAuthStore = create<AuthState>((set, get) => {
  onApiSessionExpired(() => {
    if (get().isAuthenticated) {
      set({ isAuthenticated: false, user: null, initialized: true, loading: false });
      showToast('Tu sesión ha vencido. Inicia sesión nuevamente.', 'error');
    }
  });

  return {
    initialized: false,
    loading: false,
    isAuthenticated: false,
    user: null,

    hydrate: async () => {
      if (get().initialized) return;

      if (isMockMode()) {
        set({ initialized: true, loading: false });
        return;
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        set({ initialized: true, loading: false, isAuthenticated: false, user: null });
        return;
      }

      set({ loading: true });
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          set({ initialized: true, loading: false, isAuthenticated: false, user: null });
          return;
        }

        const yo = await apiClient.get<YoResponse>('/yo');
        if (yo.rol !== 'responsable') {
          set({ initialized: true, loading: false, isAuthenticated: false, user: null });
          return;
        }

        set({
          initialized: true,
          loading: false,
          isAuthenticated: true,
          user: mapYoToCompanyUser(yo),
        });
      } catch {
        set({ initialized: true, loading: false, isAuthenticated: false, user: null });
      }
    },

    login: async (email: string, password: string): Promise<AuthResult> => {
      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        return { ok: false, error: 'Ingresa tu correo y contraseña.' };
      }

      if (isMockMode()) {
        const mockUser: CompanyAuthUser = {
          idPerfil: 'mock-resp-01',
          email: trimmedEmail,
          name: 'CleanPro RD',
          nombres: 'Responsable',
          apellidos: 'Demo',
          role: 'responsable',
          empresa: {
            id: 'emp-001',
            nombreComercial: 'CleanPro RD',
            estado: 'certificada',
          },
        };
        set({ isAuthenticated: true, user: mockUser, initialized: true, loading: false });
        return { ok: true };
      }

      if (!isSupabaseConfigured()) {
        return {
          ok: false,
          error: 'Supabase Auth no está configurado. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.',
        };
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        return { ok: false, error: 'No se pudo inicializar el cliente de autenticación.' };
      }

      set({ loading: true });
      try {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (signInError) {
          set({ loading: false });
          return {
            ok: false,
            error:
              signInError.status === 429
                ? 'Demasiados intentos de acceso. Espera unos minutos e intenta de nuevo.'
                : 'Credenciales inválidas. Verifica tu correo y contraseña.',
          };
        }

        const yo = await apiClient.get<YoResponse>('/yo');
        if (yo.rol !== 'responsable') {
          await signOutSupabase();
          set({ loading: false, isAuthenticated: false, user: null });
          return {
            ok: false,
            error: 'Esta cuenta no corresponde a un responsable de empresa.',
          };
        }

        set({
          initialized: true,
          loading: false,
          isAuthenticated: true,
          user: mapYoToCompanyUser(yo),
        });
        return { ok: true };
      } catch (err) {
        await signOutSupabase();
        set({ loading: false, isAuthenticated: false, user: null });
        return { ok: false, error: getErrorMessage(err, 'No se pudo iniciar sesión.') };
      }
    },

    logout: async () => {
      if (!isMockMode()) {
        await signOutSupabase();
      }
      set({ isAuthenticated: false, user: null, initialized: true, loading: false });
    },

    setMockUser: (user) => {
      set({
        initialized: true,
        loading: false,
        isAuthenticated: Boolean(user),
        user,
      });
    },
  };
});
