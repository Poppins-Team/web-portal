# ORDEN-ALAN-WEB-4 — Registro de entrega

Rama de trabajo: `feature/parte2` (partió de `main` en `f8c9c26`). Un commit por bloque; cada sección es la descripción del PR de su bloque.

## X0 — Diagnóstico y contrato

### Contrato
- `contrato/openapi.yaml`: backend `main` @ `30fce9d` (6-dic-2026). Idéntico al de `6f8dcdb` que ya estaba copiado.
- `contrato/client-guide.md`: actualizado a `30fce9d` (ya no lista `POST /personal/documentos`).
- `npm run contrato:tipos`: sin cambios en `src/lib/api/esquema.d.ts` (solo fin de línea).

### Línea base (antes de tocar código)
| Comprobación | Resultado |
|---|---|
| `tsc -b` | 0 errores |
| `npm run lint` | 0 errores, 2 avisos (`react-refresh/only-export-components` en `Lista.tsx`) |
| `npm test` | 10 archivos, 83 pruebas, todas pasan |

### Partes de la ORDEN-CC-BACKEND-2 publicadas (PR #26 → `dev`, PR #30 → `main`)
| Parte | Estado | Lo que usa esta orden |
|---|---|---|
| B1 Pruebas fuera de producción | Publicada | — |
| B2 Catálogo (código, estado, orden, ofertas `activo`, nombres congelados, `solicitud_categoria`) | Publicada | X6 |
| B3.1–B3.2 Permisos y `capacidades` en `GET /yo` | Publicada | X1 |
| B3.3–B3.4 Filtros, `q`, orden y bitácora por entidad | Publicada | X2 |
| B4 Reasignación, suspensiones, `requiereRevision` | Publicada | X7 |
| B5.2 Foto del personal | Publicada | X5 |
| B5.7 Cuenta bancaria enmascarada | Publicada (ya aplicada en el PR #13) | X4 |
| B5.11 Política versionada (`consent_required`) | Publicada | X3 |
| B5.13 Retiro de `POST /personal/documentos` | Publicada (el portal no la usaba) | — |
| B5.14 Filtros de `GET /empresa/reservas` | Publicada | X8 |

Ningún checkpoint queda esperando al backend.

### Decisiones aprobadas por Randy (5-dic-2026)
DEC-01, DEC-02, DEC-03, DEC-04, DEC-05, DEC-06, DEC-09, DEC-10, DEC-11, DEC-15, DEC-17, D-1 y D-2 de la orden, todas aprobadas.

### Alcance añadido por Randy a esta orden
- Verificación visual PW-20 a 390 px y 1280 px, con capturas.
- Reducción de peticiones en paralelo en el dashboard de administración.
