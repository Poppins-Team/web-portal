// Genera src/lib/api/esquema.d.ts desde contrato/openapi.yaml (ORDEN-ALAN-WEB-3, D-1).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import openapiTS, { astToString } from 'openapi-typescript';
import { cargarContrato } from './cargar-contrato.mjs';
import { textoRestricciones } from './restricciones.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const destino = resolve(raiz, 'src/lib/api/esquema.d.ts');
const destinoReglas = resolve(raiz, 'src/lib/api/restricciones.ts');

const contrato = cargarContrato();
const ast = await openapiTS(contrato);
const encabezado =
  '/**\n * Generado por `npm run contrato:tipos` desde contrato/openapi.yaml.\n * No editar a mano.\n */\n\n';
writeFileSync(destino, encabezado + astToString(ast).replace(/\r\n/g, '\n'), 'utf8');
console.log(`Tipos escritos en ${destino}`);
writeFileSync(destinoReglas, textoRestricciones(contrato), 'utf8');
console.log(`Reglas de las peticiones escritas en ${destinoReglas}`);
