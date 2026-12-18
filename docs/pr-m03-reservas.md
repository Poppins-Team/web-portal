# M03 — Reservas (lista y detalle)

Rama `ui/poppins-reservas`, creada el 17-dic-2026 desde `dev` (`fdbdce9`, que ya trae M00, M01 y M02). Rehace las listas y los detalles de reservas de la empresa y del administrador con el diseño del HTML aprobado (`M03_REFERENCIA_VISUAL.html`: V01–V12 y paneles P01–P06). No toca el backend. El contrato se copia del de BE00.

## Qué trae

### Empresa
- **M03-V03 · `/empresa/reservas`** (`BookingsListView`): encabezado con el total real, mosaicos, chips de estado con conteos reales (incluye **Agendadas**), «Requieren revisión», «Sin asignar», búsqueda, servicio, personal, Desde y Hasta. Filtros en la URL; error con «Reintentar».
- **M03-V04/V10/V11/V12 · `/empresa/reservas/:id`** (`BookingDetailView`): detalle con desglose de pago, personal sugerido, cronología con los hitos del servidor, asignar/reasignar, «Cancelar por falta de personal» y «Abrir ticket» (`PanelCrearTicket`). Una reserva agendada es de solo consulta.

### Administrador
- **M03-V01 · `/admin/reservas`** (`AdminBookingsPage`): lista con filtros en URL (código, empresa, servicio, desde, hasta, orden), chips con conteos reales, «Requieren revisión» y botón «Nueva reserva».
- **M03-V05–V09 · `/admin/reservas/:id`** (`AdminBookingDetailPage`, ruta nueva): acciones según estado y capacidad, tarjetas «Servicio y ubicación», «Pago», «Hitos» e «Incidencias y tickets».
- **Paneles**: P01 `PanelNuevaReserva` (también desde un ticket de Soporte), P03 `PanelAsignar`, P04 `PanelInstrucciones`, P05 `PanelReprogramar`, P06 cancelar por intervención (`PedirMotivo`) y los de completar o cancelar una reserva en revisión. Todas las escrituras piden motivo.
- Se eliminó `NuevaReserva.tsx` (lo reemplaza P01). `AccionesReserva.tsx` ya no lo usa nadie y se dejó en el repositorio (se puede borrar).

### Reglas de negocio aplicadas
| Acción | Cuándo se ofrece |
|---|---|
| Asignar / reasignar (empresa y admin) | solo `confirmada` |
| Cancelar por falta de personal (empresa) | `confirmada` y sin personal |
| Editar instrucciones (admin) | mientras no esté completada ni cancelada |
| Reprogramar (admin) | `agendada` o `confirmada`, con un ticket relacionado con la reserva |
| Completar / cancelar y reembolsar (admin) | solo con «Requiere revisión» |
| Cancelar por intervención (admin) | `confirmada` o `en_camino`; 100 % de reembolso calculado por el servidor |
| Nueva incidencia / bitácora | `support_operations` / `view_audit_log` |

## Contrato y línea base

Contrato fijado en el de BE00 (`a628e6c`): BE-006 (`fechaCreacion`, `fechaEnCamino`, `horaFin`), BE-007 (`sinPersonal`) y BE-008 (`estado=agendada`; detalle agendado sin calle, `notas:null`, `pago:null`, `personalSugerido:[]`; asignar, reasignar y cancelar responden 409). Línea base antes de empezar: tsc 0 errores; lint 0 errores y 2 avisos (`Lista.tsx`, de antes); 43 archivos y 645 pruebas; build correcto. Al copiar el contrato fallaron 16 pruebas por datos de prueba incompletos (referencias de servicios y `resumen` de pagos); se completaron los datos, no se debilitó ninguna prueba.

## Pruebas y números

| | Antes | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos |
| `npm test` | 43 archivos, 645 pruebas | 44 archivos, 661 pruebas |
| `npm run build` | correcto | correcto |

Pruebas nuevas: `reservasEmpresa` (12) y `reservasAdmin` (12, PW-73 a PW-77). Se adaptaron sin debilitarlas `backoffice` (PW-37 a PW-39; PW-38 ahora comprueba que `operaciones` no ve el historial ni lo pide), `cicloDeVida` (PW-52) y `soporteAdmin` (PW-81).

## Verificación visual

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) en [`docs/m03-comparacion/`](m03-comparacion/), a 1440 y 390 px: V01, V03, V04, V05, V06, V08, V09, V10, V11, V12 y los paneles P03, P04 y P06. Consola sin errores ni advertencias. Se hizo con datos de prueba válidos al contrato, no con la API real. **No se compararon visualmente P01, P05 ni los paneles de completar/cancelar en revisión** (solo pruebas automáticas).

Diferencias conocidas respecto al HTML:
- Fila «Habitaciones» en la tarjeta del admin: viene de los datos.
- Reserva agendada: pago y neto en «—» (el contrato dice `pago: null`).
- P03: la línea del personal sugerido no trae la zona (la API entrega solo el nombre).
- V11/V12 no muestran «Reasignar personal» (el HTML sí lo muestra en curso o en camino; el backend solo lo permite en `confirmada`).
- Los marcadores «server-cog» del HTML son anotaciones del prototipo y no se copian.

## Consultas para Randy

1. **Asignar, reasignar y cancelar solo en `confirmada`.** El HTML ofrece Reasignar en `en_camino`/`en_ejecucion` y Asignar en `agendada`; el backend responde 409. Gana el contrato. «Cancelar por falta de personal» solo aparece sin personal asignado, como en el código del HTML.
2. **Límites.** Motivo de la empresa: mínimo 3 (contrato) y no 5 (prototipo). Instrucciones: máximo 1000 (contrato) y no 500 (HTML). Motivo del admin: 5 a 500.
3. **P01.** El texto «Solo empresas certificadas que cubren el sector» pasó a «Solo empresas certificadas.»: la API no filtra por sector.
4. **Agendada.** Pago y neto en «—»; sin dirección completa.
5. **Textos que el HTML no trae y se quitaron:** «Aún no confirma la recepción» y «No hay personal compatible… cancélala».
6. **Funciones que existen y el HTML no muestra (se conservaron):** historial de la reserva (solo con `view_audit_log`), «Nueva incidencia», filtros `idPersonal`/`idUsuario` con «Quitar filtro», redirección de `?id=` al detalle, «Reprogramar» y «Nueva reserva» desde un ticket de Soporte. ¿Se quedan?
7. **`AccionesReserva.tsx`** quedó sin uso; ¿se borra?
8. **ITBIS y comisión.** Los porcentajes de los rótulos se calculan de los montos de la API.

## Pendiente

Prueba de humo con la API real y con sesiones de cada nivel (secciones 1.1 y 2.3 de `docs/prueba-de-humo.md`), de Randy. Hasta entonces el estado es «Implementado; pendiente prueba de humo con API real». No se hizo push.

## Nota de proceso

La orden pedía usar obreros, lo que contradice la nota de memoria del 16-dic («sin obreros»); se siguió la orden más reciente, limitada y verificada. Se lanzó un obrero para las pruebas de empresa: tras unos 20 minutos no convergía (propuso borrar pruebas que fallaban y usó rutas y campos que no están en el contrato). Se detuvo; se conservó su grupo de pruebas de la lista tras revisarlo y se reescribió a mano el grupo del detalle. Solo hubo un intento, no tres. El resto lo hice yo directamente.
