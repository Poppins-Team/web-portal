/**
 * Configuración de entorno centralizada (Vite).
 * Las variables provienen de .env / .env.local (ver .env.example).
 */

const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const ENV = {
  API_URL: rawApiUrl,
  API_BASE_URL: rawApiUrl.endsWith('/api/v1') ? rawApiUrl : `${rawApiUrl}/api/v1`,
  SUPABASE_URL: (import.meta.env.VITE_SUPABASE_URL || '').trim(),
  SUPABASE_ANON_KEY: (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim(),
  USE_MOCKS: import.meta.env.VITE_USE_MOCKS === 'true',
} as const;

/**
 * Los mocks solo están habilitados cuando VITE_USE_MOCKS=true o en entorno de pruebas Vitest.
 */
export function isMockMode(): boolean {
  return ENV.USE_MOCKS || import.meta.env.MODE === 'test';
}

export function isSupabaseConfigured(): boolean {
  return Boolean(ENV.SUPABASE_URL && ENV.SUPABASE_ANON_KEY);
}
