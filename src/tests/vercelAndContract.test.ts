import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { evaluarEntorno } from '@/config/entorno';
import {
  LIMITE_ARCHIVO_BYTES,
  LIMITE_PETICION_BYTES,
  MENSAJE_LIMITE_ARCHIVO,
  MENSAJE_LIMITE_PETICION,
  validarArchivosPeticion,
} from '@/config/limites';
import { apiClient, ApiError, parseApiError, RUTAS } from '@/lib/api';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(__dirname, '../..');

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('ORDEN-ALAN-WEB-2 · Suite de cumplimiento (PW-01..PW-21)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('PW-01 · vercel.json tiene reescritura a /index.html, cabeceras de seguridad y caché de /assets', () => {
    const raw = fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8');
    const cfg = JSON.parse(raw);

    expect(cfg.framework).toBe('vite');
    expect(cfg.rewrites).toContainEqual({ source: '/(.*)', destination: '/index.html' });

    const allHeaders = (cfg.headers || []) as Array<{
      source: string;
      headers: Array<{ key: string; value: string }>;
    }>;
    const globalHeaders = allHeaders.find((h) => h.source === '/(.*)')?.headers ?? [];
    const headerKeys = globalHeaders.map((h) => h.key);
    expect(headerKeys).toContain('X-Content-Type-Options');
    expect(headerKeys).toContain('Referrer-Policy');
    expect(headerKeys).toContain('X-Frame-Options');
    expect(headerKeys).toContain('Permissions-Policy');

    const assetsCache = allHeaders.find((h) => h.source === '/assets/(.*)')?.headers ?? [];
    expect(assetsCache.some((h) => h.key === 'Cache-Control' && h.value.includes('immutable'))).toBe(true);
  });

  it('PW-02 · entorno.ts valida variables faltantes, rechaza http:// en producción y normaliza /api/v1', () => {
    const missing = evaluarEntorno({ MODE: 'production', PROD: true });
    expect(missing.portalConfigurado).toBe(false);
    expect(missing.faltantesPortal).toEqual([
      'VITE_API_URL',
      'VITE_SUPABASE_URL',
      'VITE_SUPABASE_ANON_KEY',
    ]);

    const httpProd = evaluarEntorno({
      VITE_API_URL: 'http://api.poppins.do/api/v1/',
      VITE_SUPABASE_URL: 'https://proj.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'anon-key',
      PROD: true,
    });
    expect(httpProd.portalConfigurado).toBe(false);
    expect(httpProd.invalidasPortal).toContain('VITE_API_URL');
    expect(httpProd.apiUrl).toBe('http://api.poppins.do');
    // PW-21: /cuenta/* solo requiere Supabase, no VITE_API_URL
    expect(httpProd.cuentaConfigurada).toBe(true);

    const okProd = evaluarEntorno({
      VITE_API_URL: 'https://api.poppins.do/api/v1///',
      VITE_SUPABASE_URL: 'https://proj.supabase.co/',
      VITE_SUPABASE_ANON_KEY: 'anon-key',
      PROD: true,
    });
    expect(okProd.portalConfigurado).toBe(true);
    expect(okProd.apiUrl).toBe('https://api.poppins.do');
    expect(okProd.apiBaseUrl).toBe('https://api.poppins.do/api/v1');
  });

  it('PW-06 · Cliente HTTP reintenta GET una vez ante 503 o error de red, pero NUNCA reintenta POST', async () => {
    const getFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    globalThis.fetch = getFetch as unknown as typeof fetch;

    const res = await apiClient.get<{ ok: boolean }>('/catalogo/categorias', { skipAuth: true });
    expect(res.ok).toBe(true);
    expect(getFetch).toHaveBeenCalledTimes(2);

    const postFetch = vi.fn().mockResolvedValue(new Response('', { status: 503 }));
    globalThis.fetch = postFetch as unknown as typeof fetch;

    await expect(
      apiClient.post('/empresa/tickets', { tipo: 'otro', descripcion: 'x' }, { skipAuth: true })
    ).rejects.toThrow(ApiError);
    expect(postFetch).toHaveBeenCalledTimes(1);
  });

  it('PW-08 · parseApiError soporta cuerpo vacío/no-JSON y devuelve mensajes del Anexo D', () => {
    const empty500 = parseApiError(500, null, 'ref-1');
    expect(empty500.userMessage).toContain('ref-1');

    const revoked = parseApiError(401, { error: { codigo: 'session_revoked', mensaje: 'revoked' } });
    expect(revoked.userMessage).toBe('Por seguridad, vuelve a iniciar sesión.');

    const forbidden = parseApiError(403, { error: { codigo: 'forbidden', mensaje: 'no' } });
    expect(forbidden.userMessage).toBe('Tu nivel de acceso no permite esta acción.');

    const tooLarge = parseApiError(413, null);
    expect(tooLarge.userMessage).toBe(MENSAJE_LIMITE_PETICION);
  });

  it('PW-12 · D-14 rechaza archivos > 5 MB y peticiones combinadas > 4 MB', () => {
    const bigSingle = new File([new Uint8Array(LIMITE_ARCHIVO_BYTES + 1)], 'grande.pdf', {
      type: 'application/pdf',
    });
    expect(validarArchivosPeticion([bigSingle])).toBe(MENSAJE_LIMITE_ARCHIVO);

    const part1 = new File([new Uint8Array(2.5 * 1024 * 1024)], 'a.pdf');
    const part2 = new File([new Uint8Array(2 * 1024 * 1024)], 'b.pdf');
    expect(part1.size + part2.size).toBeGreaterThan(LIMITE_PETICION_BYTES);
    expect(validarArchivosPeticion([part1, part2])).toBe(MENSAJE_LIMITE_PETICION);

    const small = new File([new Uint8Array(100_000)], 'ok.pdf');
    expect(validarArchivosPeticion([small])).toBeNull();
  });

  it('PW-17 · Sin datos de prueba ni restos demo en código publicado de src/', () => {
    const srcFiles = walkFiles(path.join(ROOT, 'src')).filter(
      (f) =>
        !f.includes(`${path.sep}tests${path.sep}`) &&
        !f.endsWith('.test.ts') &&
        !f.endsWith('.test.tsx') &&
        // Tipos generados del contrato: describen la pasarela simulada del backend, no el portal.
        !f.endsWith('esquema.d.ts')
    );

    const forbiddenPatterns = [
      /mocks\/seeds/,
      /admin\/mocks/,
      /prototypeData/,
      /prototypeAssets/,
      /LocalStorageAdapter/,
      /demo\.test/,
      /Hogar Claro/,
      /Restablecer demo/,
      /poppins_demo/,
      /localStorage\.setItem/,
    ];

    const violations: string[] = [];
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const regex of forbiddenPatterns) {
        if (regex.test(content)) {
          violations.push(`${path.relative(ROOT, file)} matches ${regex}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('PW-18 · Todas las rutas declaradas en src/lib/api/rutas.ts existen en contrato/openapi.yaml', () => {
    const openapiText = fs.readFileSync(path.join(ROOT, 'contrato/openapi.yaml'), 'utf8');
    const missing: string[] = [];

    for (const [key, ruta] of Object.entries(RUTAS)) {
      const escapedPath = ruta.plantilla.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pathRegex = new RegExp(`^  ${escapedPath}:$`, 'm');
      if (!pathRegex.test(openapiText)) {
        missing.push(`${key}: ${ruta.metodo} ${ruta.plantilla}`);
      }
    }

    expect(missing).toEqual([]);
  });

  it('PW-19 · scripts/probar-api.mjs detecta URL con /api/v1 y salud caída', async () => {
    const server = http.createServer((req, res) => {
      if (req.url === '/api/v1/salud') {
        res.writeHead(503);
        res.end();
        return;
      }
      res.writeHead(404);
      res.end();
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as { port: number };
    try {
      let exitCode = 0;
      let stdout = '';
      try {
        const out = await execFileAsync(process.execPath, [
          path.join(ROOT, 'scripts/probar-api.mjs'),
          `http://127.0.0.1:${addr.port}/api/v1`,
        ]);
        stdout = out.stdout;
      } catch (err: unknown) {
        const e = err as { code?: number; stdout?: string };
        exitCode = e.code ?? 1;
        stdout = e.stdout ?? '';
      }
      expect(exitCode).toBe(1);
      expect(stdout).toContain('FALLA');
    } finally {
      server.close();
    }
  });
});
