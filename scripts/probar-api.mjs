#!/usr/bin/env node
/**
 * Script de verificación del backend publicado (ORDEN-ALAN-WEB-2, Anexo G).
 * Sin dependencias externas (Node 22+).
 *
 * Uso:
 *   npm run probar-api -- <dirección-del-backend> [--origen <dirección-del-portal>]
 */

const args = process.argv.slice(2);
const baseUrlRaw = args.find((a) => !a.startsWith('--')) || '';
const originIdx = args.indexOf('--origen');
const portalOrigin = originIdx !== -1 ? args[originIdx + 1] : '';

if (!baseUrlRaw) {
  console.error('Uso: npm run probar-api -- <dirección-del-backend> [--origen <dirección-del-portal>]');
  process.exit(1);
}

const results = [];
let failed = false;

function record(name, expected, actual, ok) {
  results.push({ name, expected, actual, status: ok ? 'OK' : 'FALLA' });
  if (!ok) failed = true;
}

async function fetchWithTimeout(url, init = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  // 1. Formato de URL (https:// y sin /api/v1 al final)
  const isHttps = baseUrlRaw.startsWith('https://');
  const endsWithApiV1 = baseUrlRaw.replace(/\/+$/, '').toLowerCase().endsWith('/api/v1');
  const urlValid = isHttps && !endsWithApiV1;
  record(
    '1. URL válida (https sin /api/v1)',
    'https://... sin /api/v1',
    baseUrlRaw,
    urlValid
  );

  const cleanBase = baseUrlRaw.replace(/\/+$/, '').replace(/\/api\/v1$/i, '');

  // 2. GET /api/v1/salud
  try {
    const r = await fetchWithTimeout(`${cleanBase}/api/v1/salud`);
    record('2. GET /api/v1/salud', '200', String(r.status), r.status === 200);
  } catch (err) {
    record('2. GET /api/v1/salud', '200', err.message || 'error', false);
  }

  // 3. GET /api/v1/salud/listo
  try {
    const r = await fetchWithTimeout(`${cleanBase}/api/v1/salud/listo`);
    record('3. GET /api/v1/salud/listo', '200', String(r.status), r.status === 200);
  } catch (err) {
    record('3. GET /api/v1/salud/listo', '200', err.message || 'error', false);
  }

  // 4. GET /api/v1/catalogo/categorias
  try {
    const r = await fetchWithTimeout(`${cleanBase}/api/v1/catalogo/categorias`);
    const body = await r.json().catch(() => null);
    const ok = r.status === 200 && Array.isArray(body?.elementos);
    record(
      '4. GET /api/v1/catalogo/categorias',
      '200 con elementos[]',
      `${r.status} (elementos: ${Array.isArray(body?.elementos) ? body.elementos.length : 'no'})`,
      ok
    );
  } catch (err) {
    record('4. GET /api/v1/catalogo/categorias', '200 con elementos[]', err.message || 'error', false);
  }

  // 5. GET /api/v1/yo sin token -> 401 con { error: { codigo, mensaje, referencia } }
  try {
    const r = await fetchWithTimeout(`${cleanBase}/api/v1/yo`);
    const body = await r.json().catch(() => null);
    const errObj = body?.error;
    const ok =
      r.status === 401 &&
      typeof errObj?.codigo === 'string' &&
      typeof errObj?.mensaje === 'string' &&
      typeof errObj?.referencia === 'string';
    record(
      '5. GET /api/v1/yo sin token',
      '401 { error: { codigo, mensaje, referencia } }',
      `${r.status} (${errObj?.codigo || 'sin codigo'})`,
      ok
    );
  } catch (err) {
    record('5. GET /api/v1/yo sin token', '401', err.message || 'error', false);
  }

  // 6 & 7. Preflight CORS si se pasó --origen
  if (portalOrigin) {
    try {
      const r = await fetchWithTimeout(`${cleanBase}/api/v1/yo`, {
        method: 'OPTIONS',
        headers: {
          Origin: portalOrigin,
          'Access-Control-Request-Method': 'GET',
          'Access-Control-Request-Headers': 'authorization',
        },
      });
      const allowOrigin = r.headers.get('access-control-allow-origin') || '';
      record(
        '6. CORS preflight origen permitido',
        portalOrigin,
        allowOrigin || '(vacío)',
        allowOrigin === portalOrigin
      );
    } catch (err) {
      record('6. CORS preflight origen permitido', portalOrigin, err.message || 'error', false);
    }

    try {
      const r = await fetchWithTimeout(`${cleanBase}/api/v1/yo`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://no-permitido.example',
          'Access-Control-Request-Method': 'GET',
          'Access-Control-Request-Headers': 'authorization',
        },
      });
      const allowOrigin = r.headers.get('access-control-allow-origin') || '';
      record(
        '7. CORS preflight origen bloqueado',
        '(sin Access-Control-Allow-Origin)',
        allowOrigin || '(vacío)',
        !allowOrigin
      );
    } catch (err) {
      record('7. CORS preflight origen bloqueado', '(sin header)', err.message || 'error', false);
    }
  }

  // 8. Opcional: login en Supabase + GET /api/v1/yo (sin imprimir correo/contraseña/token)
  const { PROBAR_CORREO, PROBAR_CONTRASENA, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = process.env;
  if (PROBAR_CORREO && PROBAR_CONTRASENA && VITE_SUPABASE_URL && VITE_SUPABASE_ANON_KEY) {
    try {
      const authResp = await fetchWithTimeout(
        `${VITE_SUPABASE_URL.replace(/\/+$/, '')}/auth/v1/token?grant_type=password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ email: PROBAR_CORREO, password: PROBAR_CONTRASENA }),
        }
      );
      const authData = await authResp.json().catch(() => null);
      if (!authResp.ok || !authData?.access_token) {
        record('8. Login Supabase + GET /yo', '200 con rol', `auth ${authResp.status}`, false);
      } else {
        const yoResp = await fetchWithTimeout(`${cleanBase}/api/v1/yo`, {
          headers: { Authorization: `Bearer ${authData.access_token}` },
        });
        const yoData = await yoResp.json().catch(() => null);
        record(
          '8. Login Supabase + GET /yo',
          '200 con rol',
          `${yoResp.status} (rol: ${yoData?.rol || 'sin rol'})`,
          yoResp.status === 200 && Boolean(yoData?.rol)
        );
      }
    } catch (err) {
      record('8. Login Supabase + GET /yo', '200 con rol', err.message || 'error', false);
    }
  }

  // Imprimir tabla
  console.log('\nprueba | esperado | obtenido | resultado');
  console.log('---|---|---|---');
  for (const row of results) {
    console.log(`${row.name} | ${row.expected} | ${row.actual} | ${row.status}`);
  }
  console.log('');

  process.exit(failed ? 1 : 0);
}

main();
