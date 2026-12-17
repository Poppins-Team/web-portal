# M02 — Dashboard de empresa y de administración

Rama `ui/poppins-dashboard`, creada el 16-dic-2026 desde `dev` (`65ed0fd`, que ya trae M00, PR #30, y M01, PR #31). Rehace los dos dashboards con el diseño del HTML aprobado (`M02_REFERENCIA_VISUAL.html`, V01 admin y V02 empresa). No toca el backend ni el contrato.

## Qué trae

- **M02-V02 · `/empresa/dashboard`** (`DashboardView`): saludo con fecha, cinco mosaicos (Servicios hoy, Reservas por asignar, Ingresos del mes, Requieren revisión → Reservas con ese filtro, Calificación), «Servicios completados por categoría» (dona + lista + frase del líder), «Indicadores del mes» (anillos de puntualidad y de hogares que repiten, ticket promedio), «Panel de atención» (4 filas), «Agenda del día» y «Reservas recientes» (clic abre el detalle). Datos: `getAgenda`, `getMetrics`, `bookingRepository.list` (por revisar y recientes), `getProfile` y `staffRepository.list`.
- **M02-V01 · `/admin/dashboard`** (`AdminDashboardPage`): seis mosaicos, barras de reservas de 12 meses, dona por estado, «Panel de alertas» (6 filas) y «Últimas reservas». Cada elemento se pide solo si el nivel tiene la capacidad (ver tabla); lo que no se puede ver no se muestra.
- **Bloques independientes** (`src/hooks/useConsulta.ts`): cada bloque carga y falla por separado (esqueleto, «—» o `ErrorState` con «Reintentar»); descarta respuestas viejas. El tope de 3 consultas simultáneas del dashboard admin se conserva con un semáforo (`enCola`).
- **Compartido de M00 (justificado)**: `Mosaicos` admite `cargando` y `error`+`alReintentar`; `FilasAlerta.cantidad` pasó de número a nodo (para «—»); `formato.ts` gana `fechaConDia` y `primerNombre`; `ParticipacionCategoria` y la sección `.cshare` de `poppins-ui.css` (copiada del CSS del prototipo).

### Capacidades en el dashboard admin

| Elemento | Capacidad | Superadmin | Operaciones | Soporte | Finanzas |
|---|---|---|---|---|---|
| Reservas totales, gráfico y dona | `view_bookings` + `view_reports` | sí | sí | sí | sí |
| Requieren revisión, últimas reservas | `view_bookings` | sí | sí | sí | sí |
| Empresas certificadas y pendientes | `view_companies` | sí | sí | sí | sí |
| Verificaciones pendientes | `certify_companies` | sí | sí | no | no |
| Tickets abiertos, SLA vencido, reseñas reportadas | `support_operations` | sí | sí | sí | no |
| Ingreso bruto del mes | `view_payments` + `view_reports` | sí | sí | sí | sí |
| Reembolsos pendientes | `finance_operations` | sí | no | no | sí |

## Contrato y línea base

Sin cambios en `contrato/` ni en `src/lib/api`. Línea base antes de empezar: tsc 0 errores; lint 0 errores y 2 avisos (`Lista.tsx`, de antes); 40 archivos y 605 pruebas; build correcto.

## Pruebas y números

| | Antes | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos |
| `npm test` | 40 archivos, 605 pruebas | 43 archivos, 645 pruebas |
| `npm run build` | correcto | correcto |

Pruebas nuevas: `dashboardEmpresa` (14), `dashboardAdmin` (15, incluye los cuatro niveles y el tope de 3 peticiones en vuelo), `useConsulta` (4), y adiciones a `formato` y `graficos`. Se actualizaron sin debilitarlas las de PW-34 en `vistas.test.tsx` (ahora 10 consultas para superadmin, 6 para finanzas, error aislado) y PW-52 en `cicloDeVida.test.tsx` (la tarjeta ya no lleva `aria-label "Requieren revisión: N"`; mocks admin ampliados).

## Verificación visual

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) de V01 y V02 a 1440 y 390 px en [`docs/m02-comparacion/`](m02-comparacion/) (`Vnn-ancho.jpg`, más los `-ref.png`/`-app.png`). V01 mide lo mismo que el fragmento en ambos anchos. V02 difiere solo por la tarjeta «Primeros pasos» (función existente, se conserva), la fecha real del día y 5 reservas de ejemplo contra 6 del HTML. Consola sin errores ni advertencias. La captura se hizo con datos de prueba válidos al contrato, no con la API real.

## Consultas para Randy (respondidas el 16-dic-2026)

1. **Tickets en el dashboard de empresa.** La orden (§6.1) los menciona, pero el fragmento no los muestra. Se siguió el fragmento.
2. **Empresas del mosaico (corrección de la orden).** `GET /admin/reportes/empresas` sin rango solo cuenta las empresas creadas en los últimos 30 días (y el rango máximo es de un año), así que no sirve. Respuesta de Randy: el mosaico y la alerta usan los totales de `GET /admin/empresas?estado=certificada&limite=1` y `?estado=pendiente&limite=1`. Ya no se pide el reporte de empresas; el dashboard admin pasa a 11 consultas (7 para finanzas) y como mucho 3 en vuelo. Como `GET /admin/empresas` solo exige `view_companies` (los cuatro niveles), el mosaico ya no pide además `view_reports`; para ningún nivel cambia lo que se ve.
3. **«Reservas totales».** Aprobado: es la suma de los 12 meses del reporte.
4. **Rutas de filtro.** Se usan las reales, no las abreviadas del prototipo: `/empresa/reservas?requiereRevision=true`, `/admin/pagos?vista=pendientes` (en vez de `?tab=reembolsos`), `/admin/resenas?estadoModeracion=reportada`, `/admin/soporte?sla=vencido`, `/admin/empresas?estado=pendiente`.
5. **Estado «Agendada».** Aprobado por ahora; se revisa cuando M03 copie el contrato nuevo. El HTML lo muestra en reservas de empresa, pero el contrato de `/empresa/reservas` no lo admite.
6. **Funciones que se conservan** aunque el HTML no las traiga: «Primeros pasos», aviso de error con «Reintentar», tope de 3 consultas.
7. **Botones del encabezado admin.** «Reportes» solo con `view_reports` y `view_bookings`; «Supervisar reservas» solo con `view_bookings`. «Ingreso bruto del mes» exige además `view_payments`.
8. **Plurales.** Textos dinámicos con «1 reseña/reseñas», «1 pendiente/pendientes», «1 reserva/reservas».

## Pendiente

Prueba de humo con la API real (sección Dashboard de `docs/prueba-de-humo.md`), de Randy. Hasta entonces el estado es «Implementado; pendiente prueba de humo con API real».

## Nota de proceso

Los dos obreros usados fallaron: el de empresa dejó 12 de 19 pruebas fallando tras una ronda de corrección y el de admin entregó un archivo que no compilaba y reportó que sí. Se reescribieron los dos componentes y sus pruebas a mano; el diff completo se revisó antes de confirmar.
