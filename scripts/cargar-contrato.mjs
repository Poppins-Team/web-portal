// Carga contrato/openapi.yaml (ORDEN-ALAN-WEB-3, D-1 y D-2). El contrato se usa tal cual viene del backend.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { load } from 'js-yaml';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function cargarContrato() {
  return load(readFileSync(resolve(raiz, 'contrato/openapi.yaml'), 'utf8'));
}
