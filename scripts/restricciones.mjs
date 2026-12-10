// Reglas de los cuerpos JSON de las peticiones, sacadas de contrato/openapi.yaml (ORDEN-ALAN-WEB-5, Y1).
// El portal valida los formularios con ellas sin cargar el contrato entero: solo se copian el tipo, si es
// obligatorio, los largos, los rangos y los valores permitidos de cada campo de primer nivel.
const METODOS = ['post', 'put', 'patch', 'delete'];

function resolver(doc, esquema) {
  let actual = esquema ?? {};
  while (typeof actual.$ref === 'string') {
    const nombre = /^#\/components\/schemas\/(\w+)$/.exec(actual.$ref)?.[1];
    actual = (nombre && doc.components.schemas[nombre]) || {};
  }
  if (Array.isArray(actual.allOf)) {
    const partes = actual.allOf.map((p) => resolver(doc, p));
    return {
      type: 'object',
      properties: Object.assign({}, ...partes.map((p) => p.properties ?? {})),
      required: partes.flatMap((p) => p.required ?? []),
    };
  }
  return actual;
}

function regla(doc, propiedad) {
  const p = resolver(doc, propiedad);
  const alternativas = p.anyOf ?? p.oneOf;
  const base = alternativas ? resolver(doc, alternativas.find((a) => resolver(doc, a).type !== 'null') ?? alternativas[0]) : p;
  const tipos = Array.isArray(base.type) ? base.type : [base.type];
  const salida = { tipo: tipos.find((t) => t && t !== 'null') ?? 'desconocido' };
  if (tipos.includes('null') || (alternativas && alternativas.some((a) => resolver(doc, a).type === 'null'))) salida.nulo = true;
  for (const [clave, nombre] of [['minLength', 'minLargo'], ['maxLength', 'maxLargo'], ['minimum', 'minimo'], ['maximum', 'maximo']]) {
    const valor = base[clave];
    // Los límites de enteros de 53 bits que pone el generador del backend no dicen nada al usuario.
    if (typeof valor === 'number' && Math.abs(valor) < 9007199254740991) salida[nombre] = valor;
  }
  if (Array.isArray(base.enum)) salida.opciones = base.enum;
  if (base.format) salida.formato = base.format;
  return salida;
}

/** `{ "POST /admin/sectores": { requeridos: [...], campos: { nombre: { tipo, minLargo, ... } } } }`, ordenado. */
export function restriccionesDelContrato(doc) {
  const salida = {};
  for (const plantilla of Object.keys(doc.paths).sort()) {
    for (const metodo of METODOS) {
      const op = doc.paths[plantilla][metodo];
      const esquema = op?.requestBody?.content?.['application/json']?.schema;
      if (!esquema) continue;
      const cuerpo = resolver(doc, esquema);
      if (!cuerpo.properties) continue;
      const campos = {};
      for (const nombre of Object.keys(cuerpo.properties).sort()) campos[nombre] = regla(doc, cuerpo.properties[nombre]);
      salida[`${metodo.toUpperCase()} ${plantilla}`] = { requeridos: [...(cuerpo.required ?? [])].sort(), campos };
    }
  }
  return salida;
}

export function textoRestricciones(doc) {
  return (
    '/**\n * Generado por `npm run contrato:tipos` desde contrato/openapi.yaml: reglas de los cuerpos JSON de las\n' +
    ' * peticiones (ORDEN-ALAN-WEB-5, Y1). No editar a mano.\n */\n\n' +
    'export interface ReglaCampo {\n  tipo: string;\n  nulo?: boolean;\n  minLargo?: number;\n  maxLargo?: number;\n' +
    '  minimo?: number;\n  maximo?: number;\n  opciones?: readonly (string | number | boolean)[];\n  formato?: string;\n}\n\n' +
    'export interface ReglasCuerpo {\n  requeridos: readonly string[];\n  campos: Readonly<Record<string, ReglaCampo>>;\n}\n\n' +
    `export const RESTRICCIONES = ${JSON.stringify(restriccionesDelContrato(doc), null, 2)} as const satisfies Record<string, ReglasCuerpo>;\n\n` +
    'export type OperacionConCuerpo = keyof typeof RESTRICCIONES;\n'
  );
}
