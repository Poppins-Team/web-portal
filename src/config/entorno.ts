/**
 * Única fuente de lectura y validación de variables de entorno (ORDEN-ALAN-WEB-2, D-3).
 * La compilación nunca falla por falta de variables; en ejecución el portal muestra
 * "El portal no está configurado" con los nombres (nunca los valores) de las faltantes.
 */

export interface RawEnvInput {
  VITE_API_URL?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  PROD?: boolean;
  MODE?: string;
}

export interface EntornoEvaluado {
  apiUrl: string;
  apiBaseUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  esProduccion: boolean;
  faltantesPortal: string[];
  invalidasPortal: string[];
  faltantesCuenta: string[];
  invalidasCuenta: string[];
  portalConfigurado: boolean;
  cuentaConfigurada: boolean;
}

/**
 * Normaliza la URL de la API: quita espacios, barras finales y un `/api/v1` sobrante.
 */
export function normalizarApiUrl(raw?: string): string {
  if (!raw) return '';
  let url = raw.trim().replace(/\/+$/, '');
  if (url.toLowerCase().endsWith('/api/v1')) {
    url = url.slice(0, -'/api/v1'.length).replace(/\/+$/, '');
  }
  return url;
}

export function esUrlValida(url: string, exigirHttps: boolean): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (exigirHttps) {
      return parsed.protocol === 'https:';
    }
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function evaluarEntorno(raw: RawEnvInput): EntornoEvaluado {
  const esProduccion = Boolean(raw.PROD) || raw.MODE === 'production';
  const apiUrl = normalizarApiUrl(raw.VITE_API_URL);
  const supabaseUrl = (raw.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supabaseAnonKey = (raw.VITE_SUPABASE_ANON_KEY || '').trim();

  const faltantesCuenta: string[] = [];
  const invalidasCuenta: string[] = [];

  if (!supabaseUrl) {
    faltantesCuenta.push('VITE_SUPABASE_URL');
  } else if (!esUrlValida(supabaseUrl, esProduccion)) {
    invalidasCuenta.push('VITE_SUPABASE_URL');
  }

  if (!supabaseAnonKey) {
    faltantesCuenta.push('VITE_SUPABASE_ANON_KEY');
  }

  const faltantesPortal = [...faltantesCuenta];
  const invalidasPortal = [...invalidasCuenta];

  if (!apiUrl) {
    faltantesPortal.unshift('VITE_API_URL');
  } else if (!esUrlValida(apiUrl, esProduccion)) {
    invalidasPortal.unshift('VITE_API_URL');
  }

  return {
    apiUrl,
    apiBaseUrl: apiUrl ? `${apiUrl}/api/v1` : '/api/v1',
    supabaseUrl,
    supabaseAnonKey,
    esProduccion,
    faltantesPortal,
    invalidasPortal,
    faltantesCuenta,
    invalidasCuenta,
    portalConfigurado: faltantesPortal.length === 0 && invalidasPortal.length === 0,
    cuentaConfigurada: faltantesCuenta.length === 0 && invalidasCuenta.length === 0,
  };
}

export const entorno: EntornoEvaluado = evaluarEntorno({
  VITE_API_URL: import.meta.env.VITE_API_URL,
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  PROD: import.meta.env.PROD,
  MODE: import.meta.env.MODE,
});
