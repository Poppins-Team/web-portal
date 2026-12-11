# Origen del contrato de la API

- **Repositorio:** `Poppins-Team/backend`
- **Rama:** `main`
- **Commit de referencia:** `caf1bdf` (merge de `dev` con G0 a G4 de la ORDEN-CC-BACKEND-3 publicados)
- **Archivos fijados:**
  - `contrato/openapi.yaml` (desde `docs/openapi.yaml`, commit `caf1bdf`)
  - `contrato/client-guide.md` (desde `docs/client-guide.md`, commit `caf1bdf`; sin cambios desde `30fce9d`)
- **Anterior:** `1913594` (G0 a G3). Lo nuevo en `caf1bdf` (G4): alta asistida y edición de empresas; logo y documentos de verificación a nombre de la empresa (multipart con `motivo`); zonas, servicios, adicionales, cupos y responsables bajo `/admin/empresas/{id}`; y `PATCH /admin/responsables/{id}`.
- **G3, en `1913594`:** alta y edición de hogares; direcciones, teléfonos y métodos de pago del hogar bajo `/admin/cuentas/hogar/{id}`; y `direcciones` y `telefonos` en el detalle `Cuenta` de un hogar.
- **Antes:** `30fce9d` (ORDEN-CC-BACKEND-2) y `665f222`, que trajo las rutas de sectores, `idSector` en direcciones y zonas y `motivo` en la bitácora.
