import { create } from 'zustand';
import { apiClient, getErrorMessage, onApiSessionExpired, type AdminLevel, type YoResponse } from '@/lib/api';
import { isMockMode, isSupabaseConfigured } from '@/lib/env';
import { getSupabaseClient, signOutSupabase } from '@/lib/supabase';
import { showToast } from '@/utils/toast';
import { AdminRole, AdminUser } from './types';
import { ROLE_LABELS } from './permissions';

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
  /** Solo para pruebas automatizadas (Vitest / VITE_USE_MOCKS=true) */
  setMockAdmin: (user: AdminUser | null) => void;
}

function normalizeAdminLevel(nivel?: AdminLevel | null): AdminRole {
  if (nivel === 'superadmin' || nivel === 'operaciones' || nivel === 'soporte' || nivel === 'finanzas') {
    return nivel;
  }
  return 'soporte';
}

function mapYoToAdminUser(yo: YoResponse): AdminUser {
  const fullName = `${yo.nombres} ${yo.apellidos}`.trim() || yo.correo;
  const role = normalizeAdminLevel(yo.nivel);
  return {
    id: yo.idPerfil,
    name: fullName,
    email: yo.correo,
    role,
    title: ROLE_LABELS[role],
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
      showToast('Tu sesión administrativa ha vencido. Inicia sesión nuevamente.', 'error');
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

      if (isMockMode()) {
        set({ initialized: true, loading: false });
        return;
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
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

        const yo = await apiClient.get<YoResponse>('/yo');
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
        return { ok: false, error: 'Ingresa tu correo y contraseña administrativa.' };
      }

      if (isMockMode()) {
        const mockUser: AdminUser = {
          id: 'adm-mock-01',
          name: 'Administrador Poppins',
          email: trimmedEmail,
          role: 'superadmin',
          title: ROLE_LABELS.superadmin,
        };
        set({
          initialized: true,
          loading: false,
          isAuthenticated: true,
          aal: 'aal2',
          user: mockUser,
          mfaStep: 'idle',
        });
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
                ? 'Has superado el límite de intentos. Espera unos minutos e intenta de nuevo.'
                : 'Credenciales inválidas. Verifica tu correo y contraseña.',
          };
        }

        const yo = await apiClient.get<YoResponse>('/yo');
        if (yo.rol !== 'administrador') {
          await signOutSupabase();
          set({ loading: false, isAuthenticated: false, user: null });
          return { ok: false, error: 'Esta cuenta no tiene perfil de administrador.' };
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

        const { data: enrollData, error: enrollError } = await supabase.auth.mfa.enroll({
          factorType: 'totp',
          friendlyName: 'Poppins Admin',
        });

        if (enrollError || !enrollData) {
          set({ loading: false });
          return {
            ok: false,
            error: enrollError?.message || 'No se pudo iniciar la configuración de TOTP (2FA).',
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
        await signOutSupabase();
        set({ loading: false, isAuthenticated: false, user: null, pendingUser: null, mfaStep: 'idle' });
        return { ok: false, error: getErrorMessage(err, 'No se pudo iniciar sesión.') };
      }
    },

    verifyTotpCode: async (code: string) => {
      const cleanCode = code.replace(/\s+/g, '');
      if (!/^\d{6}$/.test(cleanCode)) {
        return { ok: false, error: 'Ingresa el código TOTP de 6 dígitos.' };
      }

      const supabase = getSupabaseClient();
      const factorId = get().mfaFactorId;
      if (!supabase || !factorId) {
        return { ok: false, error: 'Sesión MFA expirada. Vuelve a iniciar sesión.' };
      }

      set({ loading: true });
      try {
        const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
          factorId,
        });
        if (challengeError || !challengeData) {
          set({ loading: false });
          return { ok: false, error: challengeError?.message || 'No se pudo crear el desafío TOTP.' };
        }

        const { error: verifyError } = await supabase.auth.mfa.verify({
          factorId,
          challengeId: challengeData.id,
          code: cleanCode,
        });

        if (verifyError) {
          set({ loading: false });
          return { ok: false, error: 'Código TOTP incorrecto o vencido. Intenta nuevamente.' };
        }

        const verifiedUser = get().pendingUser ?? mapYoToAdminUser(await apiClient.get<YoResponse>('/yo'));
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
        return { ok: false, error: getErrorMessage(err, 'No se pudo verificar el código TOTP.') };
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

    logout: async () => {
      if (!isMockMode()) {
        await signOutSupabase();
      }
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

    setMockAdmin: (user) => {
      set({
        initialized: true,
        loading: false,
        isAuthenticated: Boolean(user),
        aal: user ? 'aal2' : null,
        user,
        mfaStep: 'idle',
      });
    },
  };
});
