/**
 * Validación de los formularios con las reglas del contrato (ORDEN-ALAN-WEB-5, Y1). Las reglas salen de
 * `restricciones.ts`, que genera `npm run contrato:tipos`; aquí solo se traducen a mensajes para la persona.
 */
import { ApiError } from './errors';
import { RESTRICCIONES, type OperacionConCuerpo, type ReglaCampo } from './restricciones';

export type ErroresCampo = Record<string, string>;

function vacio(valor: unknown): boolean {
  return valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');
}

function errorDeCampo(regla: ReglaCampo, valor: unknown): string | null {
  if (regla.tipo === 'string' && typeof valor === 'string') {
    const largo = valor.trim().length;
    if (regla.minLargo !== undefined && largo < regla.minLargo) {
      return regla.minLargo === 1 ? 'Obligatorio.' : `Usa al menos ${regla.minLargo} caracteres.`;
    }
    if (regla.maxLargo !== undefined && largo > regla.maxLargo) return `Usa como máximo ${regla.maxLargo} caracteres.`;
  }
  if ((regla.tipo === 'number' || regla.tipo === 'integer') && typeof valor === 'number') {
    if (Number.isNaN(valor)) return 'Escribe un número.';
    if (regla.tipo === 'integer' && !Number.isInteger(valor)) return 'Escribe un número entero.';
    if (regla.minimo !== undefined && valor < regla.minimo) return `Debe ser ${regla.minimo} o más.`;
    if (regla.maximo !== undefined && valor > regla.maximo) return `Debe ser ${regla.maximo} o menos.`;
  }
  if (regla.opciones && !regla.opciones.includes(valor as never)) return 'Escoge una de las opciones.';
  return null;
}

/**
 * Errores del cuerpo según el contrato de `operacion` ("MÉTODO /plantilla"). Revisa los obligatorios y los
 * campos que traen valor. Los campos que el contrato no conoce se señalan, porque el servidor los rechaza.
 */
export function validarCuerpo(operacion: OperacionConCuerpo, cuerpo: Record<string, unknown>): ErroresCampo {
  const reglas = RESTRICCIONES[operacion];
  const errores: ErroresCampo = {};
  for (const campo of reglas.requeridos) {
    if (vacio(cuerpo[campo])) errores[campo] = 'Obligatorio.';
  }
  for (const [campo, valor] of Object.entries(cuerpo)) {
    if (errores[campo] || valor === undefined) continue;
    const regla = (reglas.campos as Record<string, ReglaCampo>)[campo];
    if (!regla) {
      errores[campo] = 'El servidor no acepta este campo.';
      continue;
    }
    if (valor === null) {
      if (!regla.nulo) errores[campo] = 'Obligatorio.';
      continue;
    }
    const error = errorDeCampo(regla, valor);
    if (error) errores[campo] = error;
  }
  return errores;
}

/** "es obligatorio" → "Es obligatorio." (el backend manda el problema en minúscula y sin punto). */
function frase(texto: string): string {
  const t = texto.trim();
  return t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.');
}

/** Errores por campo que trae un 400 de la API (`error.detalles.campos: [{ campo, problema }]`). */
export function erroresDeApi(error: unknown): ErroresCampo {
  if (!(error instanceof ApiError)) return {};
  const campos = (error.detalles as { campos?: unknown } | undefined)?.campos;
  if (!Array.isArray(campos)) return {};
  const salida: ErroresCampo = {};
  for (const c of campos) {
    if (c && typeof c === 'object' && typeof (c as { campo?: unknown }).campo === 'string') {
      const { campo, problema } = c as { campo: string; problema?: unknown };
      salida[campo] = typeof problema === 'string' && problema.trim() ? frase(problema) : 'Revisa este campo.';
    }
  }
  return salida;
}
