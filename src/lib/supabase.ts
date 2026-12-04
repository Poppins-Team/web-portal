import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { entorno } from '@/config/entorno';

let cachedClient: SupabaseClient | null = null;
let cachedRecoveryClient: SupabaseClient | null = null;

/**
 * Cliente persistente de Supabase Auth para el portal de empresa y backoffice (D-6).
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;
  if (!entorno.cuentaConfigurada) return null;

  cachedClient = createClient(entorno.supabaseUrl, entorno.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'poppins-portal-auth',
    },
  });
  return cachedClient;
}

/**
 * Cliente sin sesión persistente para /cuenta/restablecer y /cuenta/recuperar (ORDEN-ALAN-WEB-1, D-2 & ORDEN-ALAN-WEB-2, D-6).
 * Usa su propio `storageKey` para no interferir con la sesión del portal.
 */
export function getRecoverySupabaseClient(): SupabaseClient | null {
  if (cachedRecoveryClient) return cachedRecoveryClient;
  if (!entorno.cuentaConfigurada) return null;

  cachedRecoveryClient = createClient(entorno.supabaseUrl, entorno.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'poppins-recovery-auth',
    },
  });
  return cachedRecoveryClient;
}

export const supabase = getSupabaseClient();
export const supabaseSinSesion = getRecoverySupabaseClient();

export async function getAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function refreshAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.refreshSession();
  if (error || !data.session?.access_token) return null;
  return data.session.access_token;
}

export async function signOutSupabase(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut({ scope: 'local' });
}
