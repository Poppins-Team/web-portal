import { create } from 'zustand';
import {
  apiClient,
  construirRuta,
  getErrorMessage,
  onApiSessionExpired,
  RUTAS,
  type YoEmpresaSummary,
  type YoResponse,
} from '@/lib/api';
import { entorno } from '@/config/entorno';
import { getSupabaseClient, signOutSupabase } from '@/lib/supabase';
import { showToast } from '@/utils/toast';

export interface CompanyAuthUser {
  idPerfil: string;
  email: string;
  name: string;
  nombres: string;
  apellidos: string;
  role: 'responsable';
  empresa: YoEmpresaSummary | null;
  telefono: string | null;
  /** «Miembro desde» (BE-001) y estado de la cuenta, de `GET /yo`. */
  fechaCreacion?: string;
  estadoCuenta?: string;
  versionPoliticaVigente?: string;
  versionPoliticaAceptada?: string;
}

interface AuthResult {
  ok: boolean;
  error?: string;
  wrongPortalPath?: '/admin/login';
}

interface AuthState {
  initialized: boolean;
  loading: boolean;
  isAuthenticated: boolean;
  user: CompanyAuthUser | null;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  /** Refresca la sesión con un `GET /yo` (o la respuesta de `PATCH /yo`) nuevo (X3). */
  aplicarYo: (yo: YoResponse) => void;
}

export function mapYoToCompanyUser(yo: YoResponse): CompanyAuthUser {
  const fullName = `${yo.nombres} ${yo.apellidos}`.trim() || yo.correo;
  return {
    idPerfil: yo.idPerfil,
    email: yo.correo,
    name: yo.empresa?.nombreComercial || fullName,
    nombres: yo.nombres,
    apellidos: yo.apellidos,
    role: 'responsable',
    empresa: yo.empresa ?? null,
    telefono: yo.telefono ?? null,
    fechaCreacion: yo.fechaCreacion,
    estadoCuenta: yo.estadoCuenta,
    versionPoliticaVigente: yo.versionPoliticaVigente,
    versionPoliticaAceptada: yo.versionPoliticaAceptada,
  };
}

export const useAuthStore = create<AuthState>((set, get) => {
  onApiSessionExpired(() => {
    if (get().isAuthenticated) {
      set({ isAuthenticated: false, user: null, initialized: true, loading: false });
      showToast('Tu sesión terminó. Vuelve a entrar.', 'error');
    }
  });

  return {
    initialized: false,
    loading: false,
    isAuthenticated: false,
    user: null,

    hydrate: async () => {
      if (get().initialized) return;

      const supabase = getSupabaseClient();
      if (!supabase || !entorno.portalConfigurado) {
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

        const yo = await apiClient.get<YoResponse>(construirRuta(RUTAS.yo));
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

      const supabase = getSupabaseClient();
      if (!supabase) {
        return {
          ok: false,
          error: 'El portal no está configurado. Verifica las variables de entorno.',
        };
      }

      set({ loading: true });
      try {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (signInError) {
          set({ loading: false });
          const code = (signInError.code || '').toLowerCase();
          if (signInError.status === 429 || code.includes('rate_limit')) {
            return {
              ok: false,
              error: 'Demasiadas solicitudes seguidas. Espera un momento e inténtalo de nuevo.',
            };
          }
          if (code === 'email_not_confirmed') {
            return { ok: false, error: 'Confirma tu correo antes de entrar.' };
          }
          return { ok: false, error: 'Correo o contraseña incorrectos.' };
        }

        // D-7: leer rol en app_metadata antes de cargar perfil
        const metaRol = signInData.session?.user?.app_metadata?.rol as string | undefined;
        if (metaRol === 'hogar' || metaRol === 'personal') {
          await signOutSupabase();
          set({ loading: false, isAuthenticated: false, user: null });
          return {
            ok: false,
            error: 'Esta cuenta es de la app Poppins. Inicia sesión desde tu teléfono.',
          };
        }
        if (metaRol === 'administrador') {
          await signOutSupabase();
          set({ loading: false, isAuthenticated: false, user: null });
          return {
            ok: false,
            error: 'Esta cuenta es de administrador. Usa el acceso administrativo.',
            wrongPortalPath: '/admin/login',
          };
        }

        const yo = await apiClient.get<YoResponse>(construirRuta(RUTAS.yo));
        if (yo.rol === 'hogar' || yo.rol === 'personal') {
          await signOutSupabase();
          set({ loading: false, isAuthenticated: false, user: null });
          return {
            ok: false,
            error: 'Esta cuenta es de la app Poppins. Inicia sesión desde tu teléfono.',
          };
        }
        if (yo.rol === 'administrador') {
          await signOutSupabase();
          set({ loading: false, isAuthenticated: false, user: null });
          return {
            ok: false,
            error: 'Esta cuenta es de administrador. Usa el acceso administrativo.',
            wrongPortalPath: '/admin/login',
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
        // D-7: si GET /yo falla por red, no cerramos la sesión para permitir reintentar
        set({ loading: false, isAuthenticated: false, user: null });
        return {
          ok: false,
          error: getErrorMessage(err, 'No pudimos conectar con el servicio. Intenta de nuevo.'),
        };
      }
    },

    logout: async () => {
      await signOutSupabase();
      set({ isAuthenticated: false, user: null, initialized: true, loading: false });
    },

    aplicarYo: (yo: YoResponse) => {
      if (yo.rol === 'responsable') set({ user: mapYoToCompanyUser(yo) });
    },
  };
});

/** Estado de la empresa del responsable; sin empresa se trata como pendiente (lo más restrictivo). */
export function estadoEmpresa(user: CompanyAuthUser | null): 'pendiente' | 'certificada' | 'suspendida' {
  return user?.empresa?.estado ?? 'pendiente';
}

/** WEB-012: con la empresa suspendida todas las pantallas quedan en solo lectura. */
export function useSoloLectura(): boolean {
  return useAuthStore((s) => estadoEmpresa(s.user) === 'suspendida');
}
