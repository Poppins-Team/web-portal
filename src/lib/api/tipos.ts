/**
 * Tipos de la API tomados del archivo generado (`esquema.d.ts`, ver `npm run contrato:tipos`).
 * Ningún tipo de petición o respuesta se escribe a mano (ORDEN-ALAN-WEB-3, regla 3): los
 * mapeadores reciben estos tipos y construyen los tipos de la interfaz.
 */
import type { components, paths } from './esquema';

/** Un esquema de `components.schemas` por nombre. */
export type Esq<N extends keyof components['schemas']> = components['schemas'][N];

type Metodo = 'get' | 'post' | 'put' | 'patch' | 'delete';
type Contenido<T> = T extends { content: infer C } ? C : never;
type Json<T> = T extends { 'application/json': infer J } ? J : never;

/** Cuerpo JSON de la petición de `METODO ruta`. */
export type Peticion<P extends keyof paths, M extends Metodo> = paths[P][M] extends {
  requestBody: infer R;
}
  ? Json<Contenido<R>>
  : never;

/** Cuerpo JSON de la respuesta de éxito (200, 201 o 202) de `METODO ruta`. */
export type Respuesta<P extends keyof paths, M extends Metodo> = paths[P][M] extends {
  responses: infer R;
}
  ? R extends { 200: infer O }
    ? Json<Contenido<O>>
    : R extends { 201: infer C }
      ? Json<Contenido<C>>
      : R extends { 202: infer A }
        ? Json<Contenido<A>>
        : never
  : never;

/**
 * Parámetros de consulta de `METODO ruta`. El contrato declara las fechas de filtro (`desde`, `hasta`)
 * sin tipo (`unknown`); en la URL viajan como texto.
 */
export type Consulta<P extends keyof paths, M extends Metodo> = paths[P][M] extends {
  parameters: { query?: infer Q };
}
  ? { [K in keyof NonNullable<Q>]: unknown extends NonNullable<Q>[K] ? string | undefined : NonNullable<Q>[K] }
  : never;

export type Pagina<T> = { elementos: T[]; pagina: number; limite: number; total: number };
