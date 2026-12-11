/**
 * Solo para pruebas (ORDEN-ALAN-WEB-3, D-2): valida cuerpos, consultas y respuestas contra
 * `contrato/openapi.yaml`, a la manera de `crearApiFalsa` de la app móvil. Nada de esto llega al
 * portal publicado.
 */
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { cargarContrato } from '../../scripts/cargar-contrato.mjs';

type Esquema = Record<string, unknown>;

interface Parametro {
  name: string;
  in: string;
  required?: boolean;
  schema?: Esquema;
}

interface Operacion {
  parameters?: Parametro[];
  requestBody?: { content?: Record<string, { schema?: Esquema }> };
  responses?: Record<string, { content?: Record<string, { schema?: Esquema }> }>;
}

interface DocumentoOpenApi {
  paths: Record<string, Record<string, Operacion>>;
  components: { schemas: Record<string, Esquema> };
}

const RAIZ = 'https://poppins.contrato/openapi';
const documento = cargarContrato() as unknown as DocumentoOpenApi;

function reescribir(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(reescribir);
  if (valor === null || typeof valor !== 'object') return valor;
  const salida: Record<string, unknown> = {};
  for (const [clave, dentro] of Object.entries(valor)) {
    if (clave === '$ref' && typeof dentro === 'string') {
      const nombre = /^#\/components\/schemas\/(\w+)$/.exec(dentro)?.[1];
      salida.$ref = nombre ? `${RAIZ}#/components/schemas/${nombre}` : dentro;
    } else {
      salida[clave] = reescribir(dentro);
    }
  }
  return salida;
}

function crearAjv(coerce: boolean): Ajv2020 {
  const ajv = new Ajv2020({ strict: false, allErrors: true, validateFormats: true, coerceTypes: coerce });
  addFormats(ajv);
  ajv.addSchema({ $id: RAIZ, components: reescribir(documento.components) as Esquema });
  return ajv;
}

const ajvEstricto = crearAjv(false);
const ajvConsulta = crearAjv(true);

const PLANTILLAS = Object.keys(documento.paths)
  .map((plantilla) => ({
    plantilla,
    parametros: (plantilla.match(/\{/g) ?? []).length,
    expresion: new RegExp(`^${plantilla.replace(/\{[^}]+\}/g, '[^/]+')}$`),
  }))
  .sort((a, b) => a.parametros - b.parametros);

/**
 * La plantilla del contrato para una ruta concreta (`/empresa/reservas/abc` → `/empresa/reservas/{id}`). Con el método,
 * como el servidor: entre las que encajan, la primera que tiene ese método (`GET /admin/cuentas/hogar/abc` es
 * `/admin/cuentas/{rol}/{id}`, porque `/admin/cuentas/hogar/{id}` solo tiene `PATCH`).
 */
export function plantillaDe(ruta: string, metodo?: string): string | null {
  const sinConsulta = ruta.split('?')[0];
  const encajan = PLANTILLAS.filter(({ expresion }) => expresion.test(sinConsulta));
  const conMetodo = metodo ? encajan.find(({ plantilla }) => documento.paths[plantilla][metodo.toLowerCase()]) : encajan[0];
  return conMetodo?.plantilla ?? null;
}

function operacion(metodo: string, ruta: string): { plantilla: string; op: Operacion } {
  const plantilla = plantillaDe(ruta, metodo);
  const op = plantilla ? documento.paths[plantilla][metodo.toLowerCase()] : undefined;
  if (!plantilla || !op) throw new Error(`El contrato no tiene ${metodo} ${ruta}.`);
  return { plantilla, op };
}

/** El código de éxito que el contrato declara para la operación (200, 201, 202…), para que la API falsa responda igual. */
export function codigoExito(metodo: string, ruta: string): number {
  const { op } = operacion(metodo, ruta);
  const codigo = Object.keys(op.responses ?? {}).find((c) => c.startsWith('2'));
  return codigo ? Number(codigo) : 200;
}

const cache = new Map<string, ValidateFunction>();

function compilar(clave: string, esquema: Esquema, ajv: Ajv2020): ValidateFunction {
  if (!cache.has(clave)) cache.set(clave, ajv.compile(reescribir(esquema) as Esquema));
  return cache.get(clave) as ValidateFunction;
}

function errores(validar: ValidateFunction): string {
  return (validar.errors ?? []).map((e) => `${e.instancePath || '(raíz)'} ${e.message}`).join('; ');
}

export interface DatosContrato {
  /** Cuerpo JSON que envía el portal (omitir si la petición no lleva cuerpo). */
  cuerpo?: unknown;
  /** Parámetros de consulta que envía el portal. */
  consulta?: Record<string, string>;
  /** Cuerpo de la respuesta. */
  respuesta?: unknown;
  /** Código de estado de la respuesta; por defecto, el primer 2xx del contrato. */
  estado?: number;
}

/** Valida un valor contra un esquema nombrado de `components.schemas` (p. ej. el campo `datos`). */
export function validarEsquema(nombre: string, valor: unknown): void {
  const esquema = documento.components.schemas[nombre];
  if (!esquema) throw new Error(`El contrato no tiene el esquema ${nombre}.`);
  const validar = compilar(`esquema ${nombre}`, esquema, ajvEstricto);
  if (!validar(valor)) throw new Error(`El valor no cumple el esquema ${nombre}: ${errores(validar)}`);
}

/**
 * Valida la petición y la respuesta de `metodo ruta` contra el contrato. Lanza un error legible
 * (con el mensaje de `ajv`) si algo no cumple. Devuelve la plantilla de la ruta.
 */
export function validarContrato(metodo: string, ruta: string, datos: DatosContrato = {}): string {
  const { plantilla, op } = operacion(metodo, ruta);
  const nombre = `${metodo.toUpperCase()} ${plantilla}`;

  // Consulta: solo los parámetros declarados, con su tipo y valores permitidos.
  const declarados = (op.parameters ?? []).filter((p) => p.in === 'query');
  const consulta = datos.consulta ?? Object.fromEntries(new URL(ruta, 'http://x').searchParams);
  for (const [clave, valor] of Object.entries(consulta)) {
    const parametro = declarados.find((p) => p.name === clave);
    if (!parametro) throw new Error(`${nombre} no acepta el parámetro de consulta "${clave}" (400 en la API).`);
    if (parametro.schema) {
      const validar = compilar(`${nombre} ?${clave}`, parametro.schema, ajvConsulta);
      if (!validar(valor)) {
        throw new Error(`El parámetro "${clave}" de ${nombre} no cumple el contrato: ${errores(validar)}`);
      }
    }
  }
  for (const p of declarados) {
    if (p.required && !(p.name in consulta)) throw new Error(`${nombre} exige el parámetro "${p.name}".`);
  }

  // Cuerpo JSON.
  if (datos.cuerpo !== undefined) {
    const esquema = op.requestBody?.content?.['application/json']?.schema;
    const objetoVacio = typeof datos.cuerpo === 'object' && datos.cuerpo !== null && Object.keys(datos.cuerpo).length === 0;
    // El servidor exige un objeto JSON (`{}`) en los POST sin cuerpo definido; se tolera solo vacío.
    if (!esquema && !(objetoVacio && !op.requestBody)) throw new Error(`${nombre} no acepta un cuerpo JSON en el contrato.`);
    const validar = esquema ? compilar(`${nombre} peticion`, esquema, ajvEstricto) : null;
    if (validar && !validar(datos.cuerpo)) {
      throw new Error(`La petición a ${nombre} no cumple el contrato: ${errores(validar)}`);
    }
  } else if (op.requestBody && (op.requestBody as { required?: boolean }).required) {
    const tipos = Object.keys(op.requestBody.content ?? {});
    if (tipos.includes('application/json') && !tipos.includes('multipart/form-data')) {
      throw new Error(`${nombre} exige un cuerpo JSON y la prueba no envió ninguno.`);
    }
  }

  // Respuesta.
  if ('respuesta' in datos || datos.estado !== undefined) {
    const respuestas = Object.entries(op.responses ?? {});
    const [codigo, definida] =
      (datos.estado !== undefined
        ? respuestas.find(([c]) => c === String(datos.estado))
        : respuestas.find(([c]) => c.startsWith('2'))) ?? [];
    if (!codigo) {
      throw new Error(`${nombre} no define la respuesta ${datos.estado ?? '2xx'} en el contrato.`);
    }
    const esquema = definida?.content?.['application/json']?.schema;
    if (!esquema) {
      if (datos.respuesta !== undefined && datos.respuesta !== null) {
        throw new Error(`${nombre} responde ${codigo} sin cuerpo y la prueba le dio uno.`);
      }
    } else {
      const validar = compilar(`${nombre} ${codigo}`, esquema, ajvEstricto);
      if (!validar(datos.respuesta)) {
        throw new Error(`La respuesta de ${nombre} no cumple el contrato: ${errores(validar)}`);
      }
    }
  }
  return plantilla;
}

/** Operaciones del contrato (método + plantilla), para pruebas de cobertura. */
export function operacionesDelContrato(): string[] {
  return Object.entries(documento.paths).flatMap(([plantilla, ops]) =>
    Object.keys(ops)
      .filter((m) => ['get', 'post', 'put', 'patch', 'delete'].includes(m))
      .map((m) => `${m.toUpperCase()} ${plantilla}`)
  );
}

/** UUID v4 válido y reproducible para las pruebas: `uuid(7)` → `00000000-0000-4000-8000-000000000007`. */
export function uuid(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

/* ------------------------------------------------------------------ */
/* Ejemplos generados desde el contrato                                */
/* ------------------------------------------------------------------ */

function resolver(esquema: Esquema | undefined): Esquema {
  let actual = esquema ?? {};
  while (typeof actual.$ref === 'string') {
    const nombre = /^#\/components\/schemas\/(\w+)$/.exec(actual.$ref)?.[1];
    actual = (nombre && documento.components.schemas[nombre]) || {};
  }
  return actual;
}

let semilla = 100;

function generar(esquemaOriginal: Esquema | undefined, profundidad = 0): unknown {
  const esquema = resolver(esquemaOriginal);
  if (profundidad > 8) return null;
  if ('const' in esquema) return esquema.const;
  if (Array.isArray(esquema.enum)) return esquema.enum[0];
  if (Array.isArray(esquema.allOf)) {
    return Object.assign({}, ...(esquema.allOf as Esquema[]).map((e) => generar(e, profundidad + 1) as object));
  }
  const alternativas = (esquema.anyOf ?? esquema.oneOf) as Esquema[] | undefined;
  if (alternativas) {
    const noNula = alternativas.find((a) => resolver(a).type !== 'null') ?? alternativas[0];
    return generar(noNula, profundidad + 1);
  }
  const tipos = Array.isArray(esquema.type) ? (esquema.type as string[]) : [esquema.type as string];
  const tipo = tipos.find((t) => t !== 'null') ?? 'null';
  if (tipo === 'object' || esquema.properties) {
    const salida: Record<string, unknown> = {};
    for (const [clave, hijo] of Object.entries((esquema.properties ?? {}) as Record<string, Esquema>)) {
      salida[clave] = generar(hijo, profundidad + 1);
    }
    return salida;
  }
  if (tipo === 'array') {
    const minimo = (esquema.minItems as number | undefined) ?? 1;
    return Array.from({ length: Math.max(1, minimo) }, () => generar(esquema.items as Esquema, profundidad + 1));
  }
  if (tipo === 'integer') return Math.max(1, Math.ceil((esquema.minimum as number | undefined) ?? 1));
  if (tipo === 'number') return Math.max(1, (esquema.minimum as number | undefined) ?? 1);
  if (tipo === 'boolean') return false;
  if (tipo === 'string') {
    switch (esquema.format) {
      case 'uuid':
        return uuid(++semilla);
      case 'date-time':
        return '2026-03-10T14:00:00-04:00';
      case 'date':
        return '2026-03-10';
      case 'email':
        return 'persona@correo.do';
      case 'uri':
      case 'url':
        return 'https://ejemplo.do/archivo';
      default:
        return 'x'.repeat(Math.max(1, (esquema.minLength as number | undefined) ?? 4));
    }
  }
  return null;
}

/**
 * Cuerpo de éxito de `metodo ruta` armado desde el contrato (todas las propiedades, con el primer
 * valor permitido). Sirve de base para las pruebas: se le pisan solo los campos que importan.
 */
export function ejemplo<T = Record<string, unknown>>(metodo: string, ruta: string, sobre: Record<string, unknown> = {}): T {
  const { op } = operacion(metodo, ruta);
  const exito = Object.entries(op.responses ?? {}).find(([c]) => c.startsWith('2'));
  const esquema = exito?.[1].content?.['application/json']?.schema;
  if (!esquema) throw new Error(`${metodo} ${ruta} no tiene cuerpo de éxito.`);
  const base = generar(esquema);
  return (Array.isArray(base) ? base : { ...(base as object), ...sobre }) as T;
}

/** Como `ejemplo`, pero para listas paginadas: pisa los campos del primer elemento y el total. */
export function ejemploPagina<T = Record<string, unknown>>(
  metodo: string,
  ruta: string,
  elemento: Record<string, unknown> = {},
  total = 1
): { elementos: T[]; pagina: number; limite: number; total: number } {
  const base = ejemplo<{ elementos: Record<string, unknown>[]; pagina: number; limite: number; total: number }>(metodo, ruta);
  return { ...base, elementos: base.elementos.map((e) => ({ ...e, ...elemento })) as T[], pagina: 1, limite: 25, total };
}
