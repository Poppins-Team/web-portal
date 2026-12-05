import { entorno } from '@/config/entorno';

export const ENV = {
  API_URL: entorno.apiUrl,
  API_BASE_URL: entorno.apiBaseUrl,
  SUPABASE_URL: entorno.supabaseUrl,
  SUPABASE_ANON_KEY: entorno.supabaseAnonKey,
} as const;

export function isSupabaseConfigured(): boolean {
  return entorno.cuentaConfigurada;
}

export function isPortalConfigured(): boolean {
  return entorno.portalConfigurado;
}
