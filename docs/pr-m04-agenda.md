# M04 — Agenda y cupos (empresa)

Rama `ui/poppins-agenda`, creada desde `dev` (`b6cc542`, que ya trae M00 a M03). Rehace la agenda de la empresa con el diseño del HTML aprobado (`M04_REFERENCIA_VISUAL.html`: V01 y los paneles P01 a P03). No toca el backend ni el contrato.

## Qué trae

- **M04-V01 · `/empresa/agenda`** (`CalendarPageView`): encabezado «Agenda» con selector Día / Semana / Mes y botón «Abrir cupo» (oculto con la empresa suspendida); tres mosaicos (Cupos abiertos, Servicios programados, Servicios sin personal); barra con Anterior / Hoy / Siguiente, título del periodo y «Asignar todo».
  - **Semana**: siete columnas con los cupos como botones (`ocupados/capacidad` y la lista de reservas con su personal) y «Abrir cupo» por día.
  - **Día**: cupos del día, o «No hay cupos este día» con «Abrir cupo este día».
  - **Mes**: cuadrícula con cantidad de cupos, barra y «N/M ocupados»; un clic abre ese día.
  - Vista y fecha en la URL (`?vista=`, `?fecha=`); carga con esqueleto, error con «Reintentar» (los mosaicos no muestran ceros si falla) y refresco silencioso cada 60 s, en pausa mientras hay un panel abierto.
- **M04-P01 · «Abrir cupos»** (`PanelAbrirCupos`): calendario mensual (hasta 12 meses adelante, días pasados bloqueados, punto en los días que ya tienen cupos), marcado por clic o arrastre, encabezado de la semana para marcar todos los de ese día, atajos «Lun a vie del mes», «Todo el mes» y «Limpiar», chips de días, horario con «Mañana», «Tarde» y «Día completo», capacidad de 1 a 50 con resumen en vivo. Crea un cupo por día (3 en paralelo); si falla alguno, los creados se conservan y los fallidos quedan marcados en el panel con su mensaje. El aviso `advertencia` de la API se muestra sin bloquear.
- **M04-P03 · «Editar cupo»** (`PanelEditarCupo`): fecha, horario y capacidad (mínimo = ocupados), lista de reservas del cupo y «Eliminar cupo» (diálogo) solo si no tiene reservas. Si solo cambia la capacidad, el PATCH manda solo ese campo.
- **M04-P02 · «Asignar todo»** (`DialogoAsignarTodo`): diálogo con el texto del HTML. Va estrictamente de una en una y la sugerencia (`GET /empresa/reservas/{id}`) se pide justo antes de asignar esa reserva, no todas al inicio, para no repetir personal en reservas que coinciden en horario (la prueba lo comprueba con la secuencia GET, POST, GET, POST y falla si se paraleliza). Si una asignación falla (por ejemplo un 409) se sigue con las demás y el aviso final es uno solo: «Asignamos N de M reservas.» con «Sin asignar: POP-… (motivo), …». Si se asignan todas: «Asignamos las N reservas.»; si ninguna y hubo errores, el aviso es de error.

### Cambios en piezas compartidas (M00)
- `Drawer`: nueva prop opcional `conCambios` (formularios controlados cuentan como «con cambios» al cerrar) y **corrección de un defecto**: el efecto de apertura dependía de la identidad de `onConfirm`, así que en formularios controlados cada render reiniciaba el estado de cambios y devolvía el foco al primer campo. Ahora depende solo de si hay `onConfirm`. Hay una prueba de regresión que falla sin la corrección. También beneficia a los paneles de M03.
- `Mosaicos`: el tono `neu` (lo usa el fragmento en «En este periodo»).
- `poppins-ui.css`: se copiaron literalmente las secciones «abrir cupos: calendario» y «agenda: vista mes» de `poppins-estilos.css`.
- `availabilityRepository.getAgenda`: parte el rango en tramos de 31 días como máximo (`tramosDeAgenda`) y une el resultado. El contrato limita `GET /empresa/agenda` a 31 días (400 si no) y la vista Mes pide una cuadrícula de hasta 42 días; el código anterior habría fallado.

## Contrato y línea base

Sin cambios de contrato. Línea base antes de empezar: tsc 0 errores; lint 0 errores y 2 avisos (`Lista.tsx`, de antes); 44 archivos y 661 pruebas; build correcto.

## Pruebas y números

| | Antes | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos |
| `npm test` | 44 archivos, 661 pruebas | 45 archivos, 694 pruebas |
| `npm run build` | correcto | correcto |

Pruebas nuevas: `agendaEmpresa` (33, PW-78 a PW-83): cálculo y tramos, agenda y URL, esqueleto/error/solo lectura, abrir cupos (arrastre, repetidos, validaciones, 409 parcial, advertencia, límites, cierre con cambios, error al consultar el mes), editar cupo (incluida la regresión del `Drawer`) y asignar todo. La prueba existente PW-27 sigue en verde con la vista nueva.

## Verificación visual

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) en [`docs/m04-comparacion/`](m04-comparacion/), a 1440 y 390 px, con servidor local de datos válidos al contrato y Edge en modo headless (cerrado al terminar cada comparación): V01 (semana, día y mes), P01, P02 y P03. Consola sin errores ni advertencias. No se hizo con la API real.

- Las diferencias de píxeles (0,2 % a 6 %) son de renderizado de texto y de la barra superior propia del portal; estructura, textos, iconos y espaciados coinciden.
- **P02 a 390 px:** el diálogo del portal mide 358 px de ancho y el del fragmento 338 px (margen lateral distinto del componente compartido `ConfirmDialog`, de M00); el texto salta de línea en otro punto. No se tocó el componente compartido.
- **Día y Mes:** el fragmento solo trae la semana; se compararon con el HTML general del prototipo.

## Diferencias conocidas respecto al HTML

- «Repetir cada semana» ya no está en la empresa (el HTML no lo trae). `FormularioCupo` sigue con esa opción para el administrador (`CuposEmpresa`, alcance de M08).
- El rótulo del encabezado de día del prototipo («sábado/domingo» en singular) se corrigió a plural en los títulos de «Abrir cupos».
- Textos propios, porque el HTML no los trae: «No hay cambios que guardar.», los avisos de resultado de «Asignar todo» y el aviso «No pudimos consultar los cupos de este mes…» del panel de abrir cupos.
- Un cupo cuenta como agotado cuando `ocupados >= capacidad`.
- El traslape de horarios lo resuelve la API (409 con su mensaje); el contrato solo nombra `duplicate_slot`, `slot_in_past` y `slot_has_bookings`.

## Decisiones de Randy (consultas respondidas el 18-dic-2026)

1. **Funciones anteriores que el HTML no muestra.** Regla: vuelven, con el estilo nuevo, las que usan un endpoint existente y que la empresa necesita para operar; quedan fuera las que ya no se alcanzaban o que el diseño nuevo cubre.

   | Función anterior | Decisión | Cómo queda |
   |---|---|---|
   | Clic en una reserva de la agenda → `/empresa/reservas/:id` | **Vuelve** | en «Editar cupo», el código de cada reserva es un enlace al detalle, desde donde se asigna o reasigna (ruta y endpoints existentes) |
   | Tarjeta «Sin asignar · N» con enlace a cada reserva | Fuera | la cubren el mosaico «Servicios sin personal», «Asignar todo» y, para las que nadie puede cubrir, el enlace de cada reserva en «Editar cupo» y el filtro «Sin asignar» de Reservas (M03) |
   | Tarjeta «Resumen del periodo» | Fuera | la cubren los tres mosaicos del diseño |
   | Vista previa en dos fases de «Asignar todo» | Fuera | el diseño trae un diálogo de confirmación (P02) |
   | «Repetir cada semana» al abrir un cupo | Fuera | el diseño trae el calendario multi-día de P01 (hasta 12 meses adelante); el administrador conserva el formulario antiguo hasta M08 |

2. **Piezas compartidas** (`Drawer` con `conCambios` y corrección del efecto, `Mosaicos` con `neu`): van en este PR.
3. **CSS antiguo de la agenda en `globals.css`:** borrado (167 líneas: `.week`, `.evt*`, `.month`/`.mday`, `.dayslot`, `.legend-inline` y los selectores `.week .cell…`/`.month .hh`). Antes se buscó en `src/` e `index.html` cada clase (`week`, `month`, `mday`, `dayslot`, `evt`, `legend-inline`) y solo aparecían como claves de datos (`p.week`, `t.month`), nunca como clase; `.hh`, `.tm`, `.cell`, `.tag`, `.stack` solo existían dentro de esos selectores. Tras borrar: tsc, lint, pruebas y build en verde.
4. **P02 a 390 px** (358 px contra 338 px por el margen de `ConfirmDialog`): aceptado; no se toca el componente.

## Brecha de cobertura

La API no ofrece asignar en lote ni filtrar la agenda por personal; «Asignar todo» hace una llamada por reserva (consulta, sugerencia y asignación), de una en una.

## Prueba de humo

**Aprobada** (18-dic-2026): la prueba de humo de M04 con la API real y sesión de empresa (sección 1.1, punto 9 de `docs/prueba-de-humo.md`) se hizo sin observaciones. Las 14 filas `M04-*` de la matriz de cobertura pasan a «Implementado y verificado».
