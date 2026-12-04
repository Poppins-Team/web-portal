import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ENV, isSupabaseConfigured } from './env';

let cachedClient: SupabaseClient | null = null;
let cachedRecoveryClient: SupabaseClient | null = null;

/**
 * Cliente singleton de Supabase Auth para sesiones persistentes del portal y backoffice.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;
  if (!isSupabaseConfigured()) return null;

  cachedClient = createClient(ENV.SUPABASE_URL, ENV.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return cachedClient;
}

/**
 * Cliente dedicado para el flujo de restablecimiento y recuperación de contraseña (ORDEN-ALAN-WEB-1, D-2).
 * No persiste sesión en localStorage, no refresca tokens automáticamente y no lee la URL al cargar.
 */
export function getRecoverySupabaseClient(): SupabaseClient | null {
  if (cachedRecoveryClient) return cachedRecoveryClient;
  if (!isSupabaseConfigured()) return null;

  cachedRecoveryClient = createClient(ENV.SUPABASE_URL, ENV.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return cachedRecoveryClient;
}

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
  await client.auth.signOut();
}
