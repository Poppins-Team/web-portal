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
- Se eliminaron `NuevaReserva.tsx` (lo reemplaza P01), `AccionesReserva.tsx` (nada lo importaba; confirmado con búsqueda en `src/` y con build y pruebas en verde) y `soporte/NuevaIncidencia.tsx` (pasó a panel lateral).
- «Reprogramar» desde un ticket de Soporte (`ReprogramarReserva.tsx`) ahora abre el mismo panel P05 con el ticket ya escogido; se quitó su formulario propio.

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

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) en [`docs/m03-comparacion/`](m03-comparacion/), a 1440 y 390 px, con el servidor local y Edge en modo headless (cerrado al terminar): V01, V03, V04, V05, V06, V08, V09, V10, V11, V12 y los paneles P01, P03, P04, P05 y P06. Consola sin errores ni advertencias. Se hizo con datos de prueba válidos al contrato, no con la API real.

- **P01 y P05** (comparados en la segunda ronda): misma estructura, mismos textos y mismas separaciones. Se corrigieron dos diferencias que salieron de la comparación: la dirección se muestra «Casa · Calle…, Sector» (coma, como el HTML) y los cupos con el formato del diseño («Lun 14 dic · 08:00 a. m. – 12:00 p. m.» en P01 y «Lunes 14 dic · …» en P05), solo los que tienen lugar. Diferencias que quedan: P01 no precarga cupo ni habitaciones (el prototipo las trae llenas) y el texto de ayuda de «Empresa» (ver consulta 3).
- **Completar y cancelar una reserva en revisión** (`RC1`, `RC2`): el HTML no trae esos paneles (A13 y A14 «no se alcanzaron en la captura»). Se compararon con el panel P04 del HTML, el hermano más cercano: misma cabecera, campos, bloque de motivo y pie. Es la única referencia posible, no un fragmento propio.
- **Nueva incidencia** (panel nuevo, sin fragmento en el HTML): solo pruebas automáticas.

Diferencias conocidas respecto al HTML:
- Fila «Habitaciones» en la tarjeta del admin: viene de los datos.
- Reserva agendada: pago y neto en «—» (el contrato dice `pago: null`).
- P03: la línea del personal sugerido no trae la zona (la API entrega solo el nombre).
- V11/V12 no muestran «Reasignar personal» (el HTML sí lo muestra en curso o en camino; el backend solo lo permite en `confirmada`).
- P05 avisa antes, si hay personal asignado, que puede perder la asignación (aviso de la versión anterior; dato de la reserva, no del diseño).
- Los marcadores «server-cog» del HTML son anotaciones del prototipo y no se copian.

## Decisiones de Randy (consultas respondidas el 17-dic-2026)

1. **Asignar, reasignar y cancelar solo en `confirmada`** (empresa y admin); en otros estados no se muestran esos botones. «Reprogramar» del admin sigue en `agendada` y `confirmada`. Nota: «Cancelar por intervención» del admin se ofrece en `confirmada` y `en_camino` porque así lo dice el contrato (`POST /admin/reservas/{id}/cancelar`: «desde confirmada o en camino»); si se quiere solo `confirmada`, es un cambio de una condición.
2. **Gana el contrato:** motivo mínimo 3 para la empresa (el admin pide 5 a 500) e instrucciones hasta 1000.
3. **P01:** el texto «Solo empresas certificadas que cubren el sector» pasó a «Solo empresas certificadas.» porque la API no filtra por sector (no se objetó).
4. **`AccionesReserva.tsx`:** borrado en este PR, tras confirmar que nada lo importa.
5. **Funciones que el HTML no muestra.** Regla: se conservan las que usan un endpoint existente y hacen falta para operar, con el estilo nuevo; se quitan las que no se alcanzan desde ninguna pantalla o duplican algo del diseño.

   *Se conservan:*
   | Función | Endpoint | Por qué hace falta | Estilo |
   |---|---|---|---|
   | «Nueva incidencia» en el detalle admin (`support_operations`, en camino o en ejecución) | `POST /admin/incidencias` | única forma de registrar una incidencia a nombre del personal | panel lateral nuevo (antes diálogo propio) |
   | Historial de la reserva (solo con `view_audit_log`) | `GET /admin/bitacora` | auditoría de lo que se hizo con motivo | componente compartido `HistorialBitacora`, igual en las demás pantallas admin; se restiliza con Auditoría |
   | «Reprogramar» desde un ticket de Soporte | `POST /admin/reservas/{id}/reprogramar` | el ticket ya trae el contexto | abre el panel P05 con el ticket escogido |
   | «Nueva reserva» desde un ticket de Soporte | `POST /admin/reservas` | ídem | abre el panel P01 con el ticket escogido |
   | Filtros `idEmpresa`, `idPersonal`, `idUsuario` con «Quitar filtro» | `GET /admin/reservas` | los usan «Ver reservas» de Empresas y de Usuarios | chip de filtro de la lista nueva |
   | `?id=` de la lista redirige a `/admin/reservas/:id` | — | lo usan Pagos, Soporte e Incidencias | — |
   | «Requieren revisión» con `?rev=1` | — | enlace de los dashboards | — |

   *Se quitan:*
   | Función | Por qué |
   |---|---|
   | `AccionesReserva.tsx` (diálogos de asignar, instrucciones, cancelar y revisión) | ningún archivo lo importaba; lo reemplazan P03, P04, P06 y los paneles de revisión |
   | `NuevaReserva.tsx` | duplicaba P01 |
   | `soporte/NuevaIncidencia.tsx` | se reescribió como panel lateral; el archivo viejo ya no se alcanzaba |
   | Formulario propio de `ReprogramarReserva.tsx` | duplicaba P05; el archivo queda solo como botón que abre P05 |
   | Textos «Aún no confirma la recepción» y «No hay personal compatible… cancélala» | el diseño no los trae |

6. **Comparación visual de P01, P05 y los paneles de revisión:** hecha (ver arriba).

## Otras notas

- **Agendada:** pago y neto en «—»; sin dirección completa (contrato BE-008).
- **ITBIS y comisión:** los porcentajes de los rótulos se calculan de los montos de la API.

## Pendiente

Prueba de humo con la API real y con sesiones de cada nivel (secciones 1.1 y 2.3 de `docs/prueba-de-humo.md`), de Randy. Hasta entonces el estado es «Implementado; pendiente prueba de humo con API real». No se hizo push.

## Nota de proceso

La orden pedía usar obreros, lo que contradice la nota de memoria del 16-dic («sin obreros»); se siguió la orden más reciente, limitada y verificada. Se lanzó un obrero para las pruebas de empresa: tras unos 20 minutos no convergía (propuso borrar pruebas que fallaban y usó rutas y campos que no están en el contrato). Se detuvo; se conservó su grupo de pruebas de la lista tras revisarlo y se reescribió a mano el grupo del detalle. Solo hubo un intento, no tres. El resto lo hice yo directamente.
