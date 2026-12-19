/**
 * Solo para pruebas (ORDEN-ALAN-WEB-3, D-2): reemplaza `fetch` por una API falsa que responde
 * según "MÉTODO /ruta", anota cada petición y valida contra el contrato (cuerpo, consulta y
 * respuesta). Una prueba que no cumple el contrato falla aunque el mapeador la acepte.
 */
import { vi } from 'vitest';
import { codigoExito, validarContrato, validarEsquema } from './contrato';

/** "MÉTODO /plantilla" de cada operación que respondió bien y pasó por `validarContrato` en este archivo de pruebas. */
export const operacionesProbadas = new Set<string>();

export interface PeticionRegistrada {
  metodo: string;
  ruta: string;
  consulta: Record<string, string>;
  /** Todos los valores de cada parámetro de la consulta (para los que se repiten, como `calificacion`). */
  valores: Record<string, string[]>;
  cuerpo: unknown;
  formData: FormData | null;
  cabeceras: Record<string, string>;
}

/** Respuesta de error de la API (no se valida contra el contrato de éxito). */
export class ErrorFalso {
  constructor(
    readonly status: number,
    readonly codigo: string,
    readonly mensaje: string,
    /** `error.detalles` de la respuesta (p. ej. la lista de reservas de un 409). */
    readonly detalles?: unknown
  ) {}
}

/** Respuesta de texto (p. ej. CSV). */
export class TextoFalso {
  constructor(readonly texto: string) {}
}

type Valor = unknown | ErrorFalso | TextoFalso;
export type Respuesta = Valor | ((peticion: PeticionRegistrada) => Valor);

export interface OpcionesApiFalsa {
  /** Esquemas con los que se valida el campo JSON `datos` de las peticiones multipart, por "MÉTODO /ruta". */
  datos?: Record<string, string>;
}

function jsonDe(texto: string | undefined): unknown {
  return texto ? JSON.parse(texto) : undefined;
}

export function instalarApiFalsa(respuestas: Record<string, Respuesta>, opciones: OpcionesApiFalsa = {}) {
  const peticiones: PeticionRegistrada[] = [];
  const original = globalThis.fetch;

  const falso = vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(entrada), 'http://api.local');
    const ruta = url.pathname.replace(/^.*?\/api\/v1/, '');
    const metodo = (init?.method ?? 'GET').toUpperCase();
    const cabeceras = Object.fromEntries(
      Object.entries((init?.headers ?? {}) as Record<string, string>)
    );
    const formData = init?.body instanceof FormData ? init.body : null;
    const cuerpo = typeof init?.body === 'string' ? jsonDe(init.body) : undefined;
    const consulta = Object.fromEntries(url.searchParams);
    const valores = Object.fromEntries([...url.searchParams.keys()].map((k) => [k, url.searchParams.getAll(k)]));
    const peticion: PeticionRegistrada = { metodo, ruta, consulta, valores, cuerpo, formData, cabeceras };
    peticiones.push(peticion);

    // La clave se busca por la ruta concreta y, si no, por la plantilla.
    const clave = `${metodo} ${ruta}`;
    if (!(clave in respuestas)) {
      throw new Error(`La API falsa no sabe responder ${clave}.`);
    }
    const definida = respuestas[clave];
    const valor = typeof definida === 'function' ? (definida as (p: PeticionRegistrada) => Valor)(peticion) : definida;

    if (valor instanceof ErrorFalso) {
      return new Response(
        JSON.stringify({
          error: {
            codigo: valor.codigo,
            mensaje: valor.mensaje,
            referencia: 'ref-prueba',
            ...(valor.detalles !== undefined ? { detalles: valor.detalles } : {}),
          },
        }),
        { status: valor.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    try {
    if (formData) {
      const datos = formData.get('datos');
      validarContrato(metodo, ruta, { consulta });
      const esquema = opciones.datos?.[clave];
      if (esquema && typeof datos === 'string') validarEsquema(esquema, JSON.parse(datos));
    } else {
      validarContrato(metodo, ruta, { cuerpo, consulta });
    }

    if (valor instanceof TextoFalso) {
      operacionesProbadas.add(`${metodo} ${validarContrato(metodo, ruta, { cuerpo, consulta })}`);
      return new Response(valor.texto, { status: 200, headers: { 'Content-Type': 'text/csv' } });
    }
    const plantilla = validarContrato(metodo, ruta, { cuerpo, consulta, respuesta: valor });
    operacionesProbadas.add(`${metodo} ${plantilla}`);
    if (valor === undefined) return new Response(null, { status: 204 });
    return new Response(JSON.stringify(valor), {
      status: codigoExito(metodo, ruta),
      headers: { 'Content-Type': 'application/json' },
    });
    } catch (err) {
      // El incumplimiento del contrato llega a la prueba como un error legible de la API (HTTP 418).
      const mensaje = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: { codigo: 'contrato_incumplido', mensaje, referencia: 'ref-contrato' } }), {
        status: 418,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  });

  globalThis.fetch = falso as unknown as typeof fetch;
  return {
    peticiones,
    restaurar: () => {
      globalThis.fetch = original;
    },
    ultima: () => peticiones[peticiones.length - 1],
  };
}
