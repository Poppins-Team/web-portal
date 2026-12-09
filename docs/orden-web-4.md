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

## X1 — Permisos desde la API (WEB-008, TRANS-004)

- El portal guarda `capacidades` de `GET /yo` en la sesión del administrador (`AdminUser.capacidades`).
- `src/features/admin/capacidades.ts` solo dice qué capacidad pide cada sección (la misma que exige su `GET` en el backend) y cómo se llama cada una para la persona. No hay tabla nivel → permisos.
- Menú y rutas: una sección sin su capacidad no aparece en el menú; si se entra por URL se muestra "Acceso restringido" y la pantalla no se monta (no llama a la API).
- Botones: cancelar reserva (`manage_bookings`), certificar (`certify_companies`), comisión, reembolsos y liquidaciones (`finance_operations`), catálogo (`manage_catalog`), tickets y reseñas (`support_operations`), cuentas (`manage_accounts`), administradores (`manage_admins`), guardar configuración (`edit_settings`).
- Se borró `src/features/admin/permissions.ts`. La tabla de permisos de Configuración se cambió por "Lo que puede hacer tu nivel", leída de `GET /yo`.
- Cambios visibles por la matriz nueva del backend: soporte ve ahora Usuarios, Empresas, Pagos, Reportes y Configuración en solo lectura; finanzas ve Configuración en solo lectura. Pagos sin `finance_operations` solo muestra la lista (sin pestañas de conciliación ni pendientes, que no se piden).
- Pruebas: PW-36 (`permisos.test.tsx`, 7 casos) y PW-16 reescrita sobre las capacidades.

## Dashboard del administrador: menos peticiones en paralelo (pedido por Randy)

- Antes: 13 peticiones a la vez en cada carga (7 a `GET /admin/reservas`, una por estado, y 6 indicadores), sin mirar el nivel.
- Ahora:
  - Las reservas por estado salen de un solo `GET /admin/reportes/reservas` de los últimos 12 meses. El gráfico lo dice en su título.
  - El total de reservas sigue siendo el `total` de `GET /admin/reservas?limite=1`.
  - Solo se piden los indicadores que permiten las capacidades de `GET /yo`.
  - Como mucho 3 peticiones a la vez (`src/utils/enTandas.ts`).
- Resultado: superadmin hace 8 peticiones (antes 13), finanzas 4 y soporte 6, nunca más de 3 a la vez.
- Pruebas en `vistas.test.tsx`: superadmin hace 8 peticiones con una sola a `/admin/reservas`; finanzas solo pide lo suyo; el tope de 3 en vuelo; tarjeta con error.
