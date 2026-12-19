import { create } from 'zustand';
import {
  apiClient,
  construirRuta,
  getErrorMessage,
  onApiSessionExpired,
  RUTAS,
  type AdminLevel,
  type YoResponse,
} from '@/lib/api';
import { entorno } from '@/config/entorno';
import { getSupabaseClient, signOutSupabase } from '@/lib/supabase';
import { showToast } from '@/utils/toast';
import { AdminRole, AdminUser } from './types';
import { NIVEL_ETIQUETA } from './niveles';

export type AdminMfaStep = 'idle' | 'enroll' | 'verify';

export interface TotpEnrollment {
  factorId: string;
  qrCode: string;
  secret: string;
  uri: string;
}

interface SignInStepResult {
  ok: boolean;
  requiresMfa?: AdminMfaStep;
  error?: string;
  wrongPortalPath?: '/empresa/login';
}

interface AdminAuthState {
  initialized: boolean;
  loading: boolean;
  isAuthenticated: boolean;
  aal: 'aal1' | 'aal2' | null;
  user: AdminUser | null;
  pendingUser: AdminUser | null;
  mfaStep: AdminMfaStep;
  mfaFactorId: string | null;
  enrollment: TotpEnrollment | null;
  hydrate: () => Promise<void>;
  loginWithPassword: (email: string, password: string) => Promise<SignInStepResult>;
  verifyTotpCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  cancelMfa: () => Promise<void>;
  logout: () => Promise<void>;
  /** Refresca la sesión con un `GET /yo` (o la respuesta de `PATCH /yo`) nuevo (X3). */
  aplicarYo: (yo: YoResponse) => void;
}

function normalizeAdminLevel(nivel?: AdminLevel | null): AdminRole {
  if (nivel === 'superadmin' || nivel === 'operaciones' || nivel === 'soporte' || nivel === 'finanzas') {
    return nivel;
  }
  return 'soporte';
}

/** Exportada para las pruebas de permisos (PW-36). */
export function mapYoToAdminUser(yo: YoResponse): AdminUser {
  const fullName = `${yo.nombres} ${yo.apellidos}`.trim() || yo.correo;
  const role = normalizeAdminLevel(yo.nivel);
  return {
    id: yo.idPerfil,
    name: fullName,
    email: yo.correo,
    role,
    title: NIVEL_ETIQUETA[role],
    capacidades: yo.capacidades ?? [],
    nombres: yo.nombres,
    apellidos: yo.apellidos,
    fechaCreacion: yo.fechaCreacion,
    estadoCuenta: yo.estadoCuenta,
    versionPoliticaVigente: yo.versionPoliticaVigente,
    versionPoliticaAceptada: yo.versionPoliticaAceptada,
  };
}

export const useAdminAuthStore = create<AdminAuthState>((set, get) => {
  onApiSessionExpired(() => {
    if (get().isAuthenticated) {
      set({
        isAuthenticated: false,
        aal: null,
        user: null,
        pendingUser: null,
        mfaStep: 'idle',
        mfaFactorId: null,
        enrollment: null,
        initialized: true,
        loading: false,
      });
      showToast('Tu sesión terminó. Vuelve a entrar.', 'error');
    }
  });

  return {
    initialized: false,
    loading: false,
    isAuthenticated: false,
    aal: null,
    user: null,
    pendingUser: null,
    mfaStep: 'idle',
    mfaFactorId: null,
    enrollment: null,

    hydrate: async () => {
      if (get().initialized) return;

      const supabase = getSupabaseClient();
      if (!supabase || !entorno.portalConfigurado) {
        set({ initialized: true, loading: false, isAuthenticated: false, user: null, aal: null });
        return;
      }

      set({ loading: true });
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          set({ initialized: true, loading: false, isAuthenticated: false, user: null, aal: null });
          return;
        }

        const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aalData?.currentLevel !== 'aal2') {
          set({
            initialized: true,
            loading: false,
            isAuthenticated: false,
            user: null,
            aal: (aalData?.currentLevel as 'aal1' | null) ?? null,
          });
          return;
        }

        const yo = await apiClient.get<YoResponse>(construirRuta(RUTAS.yo));
        if (yo.rol !== 'administrador') {
          set({ initialized: true, loading: false, isAuthenticated: false, user: null, aal: null });
          return;
        }

        set({
          initialized: true,
          loading: false,
          isAuthenticated: true,
          aal: 'aal2',
          user: mapYoToAdminUser(yo),
        });
      } catch {
        set({ initialized: true, loading: false, isAuthenticated: false, user: null, aal: null });
      }
    },

    loginWithPassword: async (email: string, password: string): Promise<SignInStepResult> => {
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

        // D-7: validar rol desde app_metadata
        const metaRol = signInData.session?.user?.app_metadata?.rol as string | undefined;
        if (metaRol === 'hogar' || metaRol === 'personal') {
          await signOutSupabase();
          set({ loading: false, isAuthenticated: false, user: null });
          return {
            ok: false,
            error: 'Esta cuenta es de la app Poppins. Inicia sesión desde tu teléfono.',
          };
        }
        if (metaRol === 'responsable') {
          await signOutSupabase();
          set({ loading: false, isAuthenticated: false, user: null });
          return {
            ok: false,
            error: 'Esta cuenta pertenece a una empresa. Usa el acceso del portal de empresas.',
            wrongPortalPath: '/empresa/login',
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
        if (yo.rol !== 'administrador') {
          await signOutSupabase();
          set({ loading: false, isAuthenticated: false, user: null });
          return {
            ok: false,
            error: 'Esta cuenta pertenece a una empresa. Usa el acceso del portal de empresas.',
            wrongPortalPath: '/empresa/login',
          };
        }

        const adminUser = mapYoToAdminUser(yo);
        const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (aalData?.currentLevel === 'aal2') {
          set({
            initialized: true,
            loading: false,
            isAuthenticated: true,
            aal: 'aal2',
            user: adminUser,
            pendingUser: null,
            mfaStep: 'idle',
          });
          return { ok: true };
        }

        const { data: factorsData, error: factorsError } = await supabase.auth.mfa.listFactors();
        if (factorsError) {
          set({ loading: false });
          return { ok: false, error: 'No se pudieron consultar los factores MFA.' };
        }

        const verifiedTotp = factorsData?.totp?.find((f) => f.status === 'verified');
        if (verifiedTotp) {
          set({
            loading: false,
            aal: 'aal1',
            pendingUser: adminUser,
            mfaStep: 'verify',
            mfaFactorId: verifiedTotp.id,
            enrollment: null,
          });
          return { ok: true, requiresMfa: 'verify' };
        }

        // D-9: eliminar factores sin verificar de intentos previos antes de enrolar uno nuevo
        const unverifiedFactors = (factorsData?.all ?? factorsData?.totp ?? []).filter(
          (f) => f.status !== 'verified'
        );
        for (const f of unverifiedFactors) {
          await supabase.auth.mfa.unenroll({ factorId: f.id }).catch(() => {});
        }

        const { data: enrollData, error: enrollError } = await supabase.auth.mfa.enroll({
          factorType: 'totp',
          friendlyName: 'Poppins Admin',
        });

        if (enrollError || !enrollData) {
          set({ loading: false });
          return {
            ok: false,
            error: 'No se pudo iniciar la configuración de verificación en dos pasos.',
          };
        }

        set({
          loading: false,
          aal: 'aal1',
          pendingUser: adminUser,
          mfaStep: 'enroll',
          mfaFactorId: enrollData.id,
          enrollment: {
            factorId: enrollData.id,
            qrCode: enrollData.totp.qr_code,
            secret: enrollData.totp.secret,
            uri: enrollData.totp.uri,
          },
        });
        return { ok: true, requiresMfa: 'enroll' };
      } catch (err) {
        set({ loading: false, isAuthenticated: false, user: null, pendingUser: null, mfaStep: 'idle' });
        return {
          ok: false,
          error: getErrorMessage(err, 'No pudimos conectar con el servicio. Intenta de nuevo.'),
        };
      }
    },

    verifyTotpCode: async (code: string) => {
      const cleanCode = code.replace(/\s+/g, '');
      if (!/^\d{6}$/.test(cleanCode)) {
        return { ok: false, error: 'Ingresa el código de verificación de 6 dígitos.' };
      }

      const supabase = getSupabaseClient();
      const factorId = get().mfaFactorId;
      if (!supabase || !factorId) {
        return { ok: false, error: 'Tu sesión terminó. Vuelve a entrar.' };
      }

      set({ loading: true });
      try {
        const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
          factorId,
        });
        if (challengeError || !challengeData) {
          set({ loading: false });
          return { ok: false, error: 'El código no es correcto o ya venció. Prueba con el siguiente.' };
        }

        const { error: verifyError } = await supabase.auth.mfa.verify({
          factorId,
          challengeId: challengeData.id,
          code: cleanCode,
        });

        if (verifyError) {
          set({ loading: false });
          return { ok: false, error: 'El código no es correcto o ya venció. Prueba con el siguiente.' };
        }

        const verifiedUser =
          get().pendingUser ?? mapYoToAdminUser(await apiClient.get<YoResponse>(construirRuta(RUTAS.yo)));
        set({
          initialized: true,
          loading: false,
          isAuthenticated: true,
          aal: 'aal2',
          user: verifiedUser,
          pendingUser: null,
          mfaStep: 'idle',
          mfaFactorId: null,
          enrollment: null,
        });
        return { ok: true };
      } catch (err) {
        set({ loading: false });
        return {
          ok: false,
          error: getErrorMessage(err, 'El código no es correcto o ya venció. Prueba con el siguiente.'),
        };
      }
    },

    cancelMfa: async () => {
      await signOutSupabase();
      set({
        isAuthenticated: false,
        aal: null,
        user: null,
        pendingUser: null,
        mfaStep: 'idle',
        mfaFactorId: null,
        enrollment: null,
        loading: false,
      });
    },

    aplicarYo: (yo: YoResponse) => {
      if (yo.rol === 'administrador') set({ user: mapYoToAdminUser(yo) });
    },

    logout: async () => {
      await signOutSupabase();
      set({
        isAuthenticated: false,
        aal: null,
        user: null,
        pendingUser: null,
        mfaStep: 'idle',
        mfaFactorId: null,
        enrollment: null,
        initialized: true,
        loading: false,
      });
    },
  };
});
