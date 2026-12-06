// Carga contrato/openapi.yaml normalizado (ORDEN-ALAN-WEB-3, D-1 y D-2).
// 1) Las referencias `#/$defs/X` del contrato se redirigen a `#/components/schemas/X`.
// 2) Los esquemas que el contrato referencia sin definir se toman de contrato/complementos.yaml.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { load } from 'js-yaml';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function cargarContrato() {
  const texto = readFileSync(resolve(raiz, 'contrato/openapi.yaml'), 'utf8').replace(
    /#\/\$defs\//g,
    '#/components/schemas/'
  );
  const contrato = load(texto);
  const complementos = load(readFileSync(resolve(raiz, 'contrato/complementos.yaml'), 'utf8'));
  for (const [nombre, esquema] of Object.entries(complementos.schemas ?? {})) {
    if (!contrato.components.schemas[nombre]) contrato.components.schemas[nombre] = esquema;
  }
  return contrato;
}
