# M00 — Base visual compartida y marco del portal

Rama `ui/poppins-base-visual`, creada el 16-dic-2026 desde `dev` (`d84428c`, que ya incluye el PR #28). Es la primera unidad de la actualización integral de Poppins Web: deja los tokens, los estilos, los componentes compartidos y el marco (barra lateral y encabezado) del HTML aprobado (`M00_REFERENCIA_VISUAL.html`). No toca el backend ni el contrato.

## Qué trae

- **Tokens y estilos.** `src/styles/tokens.css` tiene los valores exactos del `:root` del HTML y `tailwind.config.js` lee esas variables (solo claves nuevas; no se pisa ninguna paleta de Tailwind). `src/styles/poppins-ui.css` es el CSS del prototipo portado casi literal y se importa en `main.tsx` **después** de `globals.css`.
- **Átomos:** `Button` (`btn pri|wine|ghost|dg|dgsolid`, `sm`, ícono antes o después), `BotonIcono`/`BotonQuitar`, `Badge` y `StatusBadge` (con `estadosInsignia.ts`: textos y tonos del prototipo), `Paginador`, `EmptyState`, `ErrorState`, `EsqueletoPagina` (tabla, perfil, dashboard) y `LoadingSkeleton`.
- **Avisos y campos:** `Toast`, `Input`, `Select`, `DatePicker` con las clases `field`/`inp`/`ferr`/`help`, y `src/utils/formato.ts` (dinero RD$, fechas, hora 12 h, iniciales, `kRD`, escala redonda de gráficos, `normalizar`).
- **Listados:** `Tabla`, `FiltrosEstado` (chips con contador real y sombras de desplazamiento), `Buscador` (espera de 300 ms, mínimo de caracteres y tecla `/`), `TarjetaFiltros` con sus campos, y los hooks `useFiltrosUrl` (los filtros viven en la URL) y `useContadoresEstado` (una consulta por estado, con caché y descarte de respuestas viejas).
- **Contenido:** `PageHead`, `Tarjeta`/`ListaDatos`, `Mosaicos`/`Conteos`, `Hero`, `Pestanas`/`usePestana`, `Persona`/`Avatar`/`Resaltado`, `Estrellas`, `BotonVolver` y los gráficos SVG (`GraficoBarras`, `GraficoLinea`, `Dona`, `Anillo`, `FilasAlerta`).
- **Paneles:** `Drawer` (validación, motivo y motivo automático, «cambios sin guardar», Escape, ancho completo en el teléfono), `ConfirmDialog`, `PedirMotivo`, `CampoMotivo`, `SelectorArchivo` y `VisorDocumento`.
- **Marco** (empresa y administración): `BarraLateral`, `EncabezadoSuperior` con migas, `navegacion.ts` (menús y migas), `useMigas`, y la `Campana` como enlace con punto de «sin leer». `PortalLayout` y `AdminLayout` quedaron sobre `.app/.scrim/.side/.main/.top/.content`.
- **Galería de verificación** `/interno/componentes` (solo en desarrollo; `?solo=V05`, `?solo=P01&abrir=P01`…): arma M00-V01 a V09 y los paneles P01 a P05 con los componentes reales. No existe en producción (`grep` en `dist/assets` da 0).
- **Se quitó:** `Sidebar`, `Header`, `BotonMenu`, `assets/iconos.ts`, `DataTable`, `PageTitle`, `MetricCard`, `Breadcrumb` (sin usos, reemplazados) y el CSS del marco anterior en `globals.css`.

## Estrategia de estilos

El CSS del prototipo entra casi sin cambios y los componentes emiten sus clases (`btn pri`, `badge b-ok`, `tbl`, `drw`, `dlg`, `toast`, `fchips`…). Así cada módulo siguiente copia el fragmento y ya coincide. El CSS heredado (`proto-*`, `tbtn`, `kpi`…) sigue ahí para las pantallas que aún no migran, y se retira módulo por módulo.

Choques resueltos: `.search` heredado pasó a `.busqueda-legacy` (un uso, `Filtros.tsx`); `.bars .bar` se neutralizó; `.kpi/.kpis` no se llevaron al CSS nuevo (están muertos en el HTML y chocan con los heredados); los íconos de lucide miden 16 px por defecto con `:where(svg.lucide)` para que las clases de tamaño de Tailwind de las pantallas viejas sigan ganando, y `.i14` da 14 px; el prototipo usaba `body.menu-open` y aquí es `.app.menu-open`.

Poppins se sigue cargando desde Google Fonts (ya trae 400 a 700); el logo del panel salió del HTML a `public/brand/poppins-logo-panel.png`.

## Contrato y línea base

- Sin cambios en `contrato/` ni en `src/lib/api`. Las reglas del motivo (5 a 500) siguen saliendo de `RESTRICCIONES`.
- Línea base antes de empezar: tsc 0 errores; lint 0 errores y 2 avisos (`Lista.tsx`, de antes); 27 archivos y 282 pruebas; build correcto (CSS 88.8 kB, JS 1036 kB).

## Pruebas y números

| | Antes | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos |
| `npm test` | 27 archivos, 282 pruebas | 37 archivos, 567 pruebas |
| `npm run build` | correcto | correcto (CSS 114.1 kB, JS 1050 kB; la galería no entra al paquete de producción) |

Pruebas nuevas: átomos (70), avisos y campos, formato, listados y hooks (35), marco, contenido, gráficos, paneles (42), galería (7) y consola limpia (11). Se ajustaron pruebas existentes por el marco nuevo (campana como enlace, menú dentro de `Menú principal`, «Superadministrador», «Pagos y finanzas») y por el campo de motivo nuevo (etiqueta con la pista «5 a 500 caracteres», por eso `getByLabelText(/Motivo/)`). No se quitó ninguna aserción de negocio; solo las del contador «N de 500» (ver consultas).

## Verificación visual

Se sirvió el paquete del HTML aprobado en un servidor local (para que cargue `../_recursos`) y la galería del portal (`/interno/componentes`), y con Edge sin interfaz se capturó cada vista (V01 a V09) y cada panel (P01 a P05) del fragmento y del portal, a 1440 y a 390 px reales (ventana de 390 px, no un `iframe`). Cada par quedó lado a lado en [`docs/m00-comparacion/`](m00-comparacion/) (`Vnn-ancho.jpg`, fragmento a la izquierda y portal a la derecha) con las cifras en [`resultados.json`](m00-comparacion/resultados.json). La diferencia es el porcentaje de píxeles que cambia más de un umbral al superponer ambas capturas; sirve para ubicar diferencias, no como medida de calidad.

| Pieza | 1440 px (fragmento / portal · diferencia) | 390 px (fragmento / portal · diferencia) |
|---|---|---|
| **V01** Barra lateral · empresa | [1440x844 / 1440x844 · 4.47 %](m00-comparacion/V01-1440.jpg) | [390x830 / 390x830 · 0.54 %](m00-comparacion/V01-390.jpg) |
| **V02** Barra lateral · administración | [1440x883 / 1440x883 · 4.35 %](m00-comparacion/V02-1440.jpg) | [390x869 / 390x869 · 0.52 %](m00-comparacion/V02-390.jpg) |
| **V03** Encabezado · empresa | [1440x140 / 1440x140 · 0.81 %](m00-comparacion/V03-1440.jpg) | [390x126 / 390x126 · 1.9 %](m00-comparacion/V03-390.jpg) |
| **V04** Encabezado · administración | [1440x140 / 1440x140 · 0 %](m00-comparacion/V04-1440.jpg) | [390x126 / 390x126 · 1.9 %](m00-comparacion/V04-390.jpg) |
| **V05** Componentes compartidos | [1440x2293 / 1440x2293 · 1.98 %](m00-comparacion/V05-1440.jpg) | [390x3872 / 390x3872 · 3.11 %](m00-comparacion/V05-390.jpg) |
| **V06** Esqueleto · tabla | [1440x520 / 1440x520 · 0 %](m00-comparacion/V06-1440.jpg) | [390x506 / 390x506 · 0 %](m00-comparacion/V06-390.jpg) |
| **V07** Esqueleto · perfil | [1440x542 / 1440x542 · 0 %](m00-comparacion/V07-1440.jpg) | [390x528 / 390x528 · 0 %](m00-comparacion/V07-390.jpg) |
| **V08** Esqueleto · dashboard | [1440x516 / 1440x516 · 0 %](m00-comparacion/V08-1440.jpg) | [390x782 / 390x782 · 0 %](m00-comparacion/V08-390.jpg) |
| **V09** Avisos (toast) | [1440x169 / 1384x168 · 1.15 %](m00-comparacion/V09-1440.jpg) | [390x169 / 358x168 · 2.84 %](m00-comparacion/V09-390.jpg) |
| **P01** Panel de ejemplo | [500x899 / 500x900 · 3.51 %](m00-comparacion/P01-1440.jpg) | [390x978 / 390x978 · 4.38 %](m00-comparacion/P01-390.jpg) |
| **P02** Panel con errores | [500x951 / 500x952 · 3.37 %](m00-comparacion/P02-1440.jpg) | [390x1030 / 390x1031 · 4.6 %](m00-comparacion/P02-390.jpg) |
| **P03** Diálogo peligroso | [460x156 / 460x156 · 5.65 %](m00-comparacion/P03-1440.jpg) | [338x198 / 358x176 · 20.57 %](m00-comparacion/P03-390.jpg) |
| **P04** Diálogo de motivo | [460x277 / 460x276 · 5.6 %](m00-comparacion/P04-1440.jpg) | [338x296 / 358x296 · 8.79 %](m00-comparacion/P04-390.jpg) |
| **P05** Visor de documento | [500x554 / 500x555 · 2.45 %](m00-comparacion/P05-1440.jpg) | [390x558 / 390x559 · 3.03 %](m00-comparacion/P05-390.jpg) |

**Diferencias que salieron y se corrigieron** (commit `fix(m00): diferencias halladas…`):

- Diálogos: botones en tamaño normal (eran pequeños); el botón de confirmación peligrosa salía sin texto legible; el título sin negrita; y el diálogo de motivo anidaba dos `.db` (campo con sangría doble).
- Panel lateral: título sin negrita y bloque «Motivo del cambio» sin la separación del prototipo (la opción rápida y «o escribe otro motivo» se pisaban).
- Anillo (`ring`): el preflight de Tailwind tiene una clase `ring` con sombra azul que chocaba con `.ring` del prototipo; se anuló.
- Vacío: ícono en línea, como el prototipo (la altura quedó igual).
- Placeholders: el preflight los pintaba azul-gris; ahora usan el color del navegador, como el HTML.
- Galería: subtítulos como el fragmento, marco de los avisos y enlace de muestra en el visor (el botón «Abrir en pestaña nueva» solo existe si hay una URL real; no se inventa).

**Lo que queda y por qué** (no es del componente):

- V01 y V02 (≈4 %): la barra lateral es idéntica (mismo alto, 844 y 883 px); el fragmento la deja con un margen de marco de presentación y la galería no.
- V03, V04 a 390 px (1.9 %) y V09: el marco de presentación del fragmento ocupa unos píxeles distintos; el contenido es el mismo.
- P03 y P04 a 390 px: el fragmento encierra el diálogo en un marco con 26 px de relleno (338 px de ancho) y la galería usa la pantalla (358 px); con 358 px el título cabe en una línea. El diálogo es el mismo.
- P01, P02, P05 (≈3 %): la separación vertical de una etiqueta cambia 1 px (se ve como un desplazamiento de 1 px, no como otro diseño).
- V05 a 390 px: las pastillas de estado empiezan desplazadas a «En camino» (el prototipo lo hace al cargar, `fcReveal`; el fragmento estático no ejecuta ese script).

## Consola

`src/tests/consola.test.tsx` espía `console.error` y `console.warn` y recorre con la API falsa: el marco de empresa (menú, botón del menú del teléfono, campana, avisos, «Mi cuenta»), el marco de administración con sus cuatro niveles, la galería completa (nueve vistas, esqueletos y avisos) y cada panel abierto (P01 a P05) con Escape. **Resultado: 0 errores y 0 advertencias de React** (11 pruebas; se comprobó que el espía sí detecta un aviso real). En el navegador, las 28 capturas de la comparación también registraron 0 mensajes de error o advertencia.

Aparte, y que no es de M00: react-router escribe en pruebas dos avisos «Future Flag» (`v7_startTransition`, `v7_relativeSplatPath`) porque el enrutador no declara esas banderas. No se tocó: activarlas cambia el comportamiento de rutas y es decisión de otra unidad.

Se limpiaron las advertencias de React que salían en pruebas de M00: `value` sin `onChange` en las pruebas del panel (ahora `defaultValue`) y dos `act(...)` en las pruebas de avisos y del hook de contadores (esta última no comprobaba nada; ahora sí). Queda un `act(...)` en `personal.test.tsx` (foto del personal), de antes de M00 y fuera de esta unidad.

## Revisión con sesión real y criterios no aplicables

- **Marco con sesión real:** revisado por la persona responsable con una sesión real de empresa y otra de administrador, además del recorrido de las pantallas existentes: sin observaciones (16-dic-2026). La lista de abajo es la que se usó.
- **«Su confirmación ejecuta la operación real» (M00-P01 a P05): no aplica a M00.** Son paneles y diálogos de muestra de la galería; cada módulo valida las operaciones reales de sus propios paneles. Se da por cumplido como *no aplicable*, por decisión de la persona responsable. El comportamiento de cada panel (apertura, validación, motivo, cambios sin guardar, Escape, ancho completo en teléfono) sí está probado.
- **Consultas para Randy:** resueltas (ver más abajo).

## Qué mirar con sesión real

Empresa (certificada) y, si se puede, una pendiente:

1. **Menú**: 11 entradas en tres grupos (Equipo, Negocio, Cuenta); la pendiente solo ve «Configuración» (lleva a `/empresa/perfil`).
2. **Encabezado**: migas correctas en pantalla de lista y de detalle; el botón del menú del teléfono abre y cierra con el fondo.
3. **Campana**: punto solo si hay avisos sin leer; al enfocarla se lee «Avisos (N sin leer)»; baja al marcar.
4. **Encabezado**: solo campana y «Mi cuenta» (sin botón de agenda); la insignia de reservas sin asignar sigue en el menú «Reservas».
5. **Pie**: la tarjeta «Mi cuenta» se marca activa en `/empresa/cuenta` y «Cerrar sesión» cierra la sesión.
6. **Pantallas existentes**: cada una muestra un solo título (el transitorio `.phead` se esconde si la pantalla trae el suyo).

Administrador (probar al menos superadmin y uno de menos permisos):

7. **Menú por nivel**: superadmin 12, operaciones 11, soporte 9, finanzas 6; «Pagos y finanzas»; una ruta sin permiso muestra acceso denegado.
8. **Pie**: «Cerrar sesión» ahora está al pie de la barra lateral, con el nivel en «Superadministrador».

En ambos:

9. **Paneles ya existentes** (detalle de reserva, formularios): abrir con datos y cerrar con X, Escape o el fondo; con datos escritos pregunta «Tienes cambios sin guardar» (consulta 9). Probar uno con motivo: la opción rápida completa y oculta el campo; «Cambiar» lo devuelve.
10. **Teléfono (390 px)**: sin desborde horizontal; las tablas pasan a tarjetas; las pastillas de estado se desplazan.
11. **Esqueletos**: al cargar una lista se ve el esqueleto de tabla y luego el contenido sin saltos grandes.

## Consultas para Randy (resueltas)

Cosas que existían en el portal y el HTML no muestra:

1. **Agenda e insignia:** se conserva la **insignia de reservas sin asignar** en el menú «Reservas» y se **quitó el botón de agenda** del encabezado (el HTML solo deja campana y «Mi cuenta»). Hecho en un commit propio.
2. **Colapsar la barra lateral** (`sidebarCollapsed`): aceptado, se elimina.
3. **Contador «N de 500»** del campo motivo: no se agrega; queda la pista del HTML con `maxLength=500`.

Decisiones tomadas por el HTML o por falta de pantalla, **aprobadas tal como están** (4 a 12). En el punto 6, cada módulo debe quitar el título transitorio `.phead` al adoptar `PageHead`:

4. «Configuración» de la empresa apunta a `/empresa/perfil` hasta que M15 cree `/empresa/configuracion`.
5. La campana pasó de número a punto; el número va en el nombre accesible («Avisos (3 sin leer)»).
6. Título transitorio `.phead` dentro del marco hasta que cada módulo adopte `PageHead` (se oculta solo cuando la pantalla trae el suyo).
7. El nivel se escribe «Superadministrador» (antes «Superadmin») y el menú dice «Pagos y finanzas» (antes «Pagos y Finanzas»).
8. «Cerrar sesión» del administrador pasó del encabezado al pie de la barra lateral, como en el HTML.
9. El panel lateral pregunta «Tienes cambios sin guardar» al cerrar con datos escritos (comportamiento del HTML); afecta a todos los paneles existentes.
10. Mensaje de archivo muy pesado: «El archivo pesa más de 5 MB. Elige uno más liviano.».
11. Los avisos duran 3.8 s (antes 4.5 s), como el prototipo.
12. Poppins sigue en Google Fonts, sin alojarla en el proyecto.

## Cómo probar a mano

1. `npm run dev` y abrir `/interno/componentes` (`?solo=V05`, `?solo=P01&abrir=P02`…).
2. Entrar como empresa y como administrador: menú, migas, campana, «Mi cuenta», «Cerrar sesión» al pie, y el menú del teléfono (botón de hamburguesa y toque en el fondo).
3. Abrir cualquier panel existente (por ejemplo, un detalle de reserva del administrador): cierra con X, Escape o el fondo.
