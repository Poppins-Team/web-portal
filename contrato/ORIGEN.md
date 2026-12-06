# Origen del contrato de la API

- **Repositorio:** `Poppins-Team/backend`
- **Rama:** `dev`
- **Commit de referencia:** `df1b48f` (30-nov-2026)
- **Archivos fijados:**
  - `contrato/openapi.yaml` (desde `docs/openapi.yaml`)
  - `contrato/client-guide.md` (desde `docs/client-guide.md`)


## Actualización (ORDEN-ALAN-WEB-3, 2026-12-06)

- `contrato/openapi.yaml` y `contrato/client-guide.md` **no cambian**: siguen siendo los del commit `df1b48f`.
- `contrato/complementos.yaml` (nuevo) declara los 5 esquemas que el contrato referencia como `#/$defs/X` pero no define (`Personal`, `TicketResumen` y otros tres que el portal no usa). Las formas de `Personal` y `TicketResumen` se tomaron de los esquemas zod del backend en el commit `4cf8ff7` (`src/interfaces/http/schemas/company/team.schema.ts` y `support/tickets.schema.ts`). Se vacía cuando el backend corrija el generador `npm run openapi`.
- Los tipos del portal se generan con `npm run contrato:tipos` (salida: `src/lib/api/esquema.d.ts`) y las pruebas validan peticiones y respuestas con ajv (`src/tests/contrato.ts`).
