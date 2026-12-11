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
    if (regla.patron !== undefined && !new RegExp(regla.patron).test(valor.trim())) {
      return regla.formato === 'email' ? 'Escribe un correo válido.' : 'Revisa el formato.';
    }
  }
  if (regla.tipo === 'array' && Array.isArray(valor)) {
    if (regla.minElementos !== undefined && valor.length < regla.minElementos) {
      return regla.minElementos === 1 ? 'Escoge al menos uno.' : `Escoge al menos ${regla.minElementos}.`;
    }
    if (regla.maxElementos !== undefined && valor.length > regla.maxElementos) return `Escoge como máximo ${regla.maxElementos}.`;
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

function validarObjeto(
  reglas: { requeridos?: readonly string[]; campos?: Readonly<Record<string, ReglaCampo>> },
  cuerpo: Record<string, unknown>,
  prefijo: string,
  errores: ErroresCampo
) {
  for (const campo of reglas.requeridos ?? []) {
    if (vacio(cuerpo[campo])) errores[prefijo + campo] = 'Obligatorio.';
  }
  for (const [campo, valor] of Object.entries(cuerpo)) {
    const clave = prefijo + campo;
    if (errores[clave] || valor === undefined) continue;
    const regla = (reglas.campos ?? {})[campo];
    if (!regla) {
      errores[clave] = 'El servidor no acepta este campo.';
      continue;
    }
    if (valor === null) {
      if (!regla.nulo) errores[clave] = 'Obligatorio.';
      continue;
    }
    if (regla.tipo === 'object' && regla.campos && typeof valor === 'object' && !Array.isArray(valor)) {
      validarObjeto(regla, valor as Record<string, unknown>, `${clave}.`, errores);
      continue;
    }
    const error = errorDeCampo(regla, valor);
    if (error) errores[clave] = error;
  }
}

/**
 * Errores del cuerpo según el contrato de `operacion` ("MÉTODO /plantilla"). Revisa los obligatorios y los
 * campos que traen valor. Los campos que el contrato no conoce se señalan, porque el servidor los rechaza. Los de
 * un objeto anidado salen con su ruta: `responsable.correo`.
 */
export function validarCuerpo(operacion: OperacionConCuerpo, cuerpo: Record<string, unknown>): ErroresCampo {
  const errores: ErroresCampo = {};
  validarObjeto(RESTRICCIONES[operacion], cuerpo, '', errores);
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
