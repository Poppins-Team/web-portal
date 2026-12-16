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
| `npm test` | 27 archivos, 282 pruebas | 36 archivos, 556 pruebas |
| `npm run build` | correcto | correcto (CSS 113.8 kB, JS 1050 kB) |

Pruebas nuevas: átomos (70), avisos y campos, formato, listados y hooks (35), marco, contenido, gráficos, paneles (42) y galería (7). Se ajustaron pruebas existentes por el marco nuevo (campana como enlace, menú dentro de `Menú principal`, «Superadministrador», «Pagos y finanzas») y por el campo de motivo nuevo (etiqueta con la pista «5 a 500 caracteres», por eso `getByLabelText(/Motivo/)`). No se quitó ninguna aserción de negocio; solo las del contador «N de 500» (ver consultas).

## Verificación visual

Comparada a ojo contra el HTML aprobado, con la galería en Edge sin interfaz: marco, V05, paneles P01 y P05 a 1440 px, y V05 y el panel P01 a 390 px reales (en un `iframe` de 390 px). El HTML de referencia no cargó con estilos en el navegador sin interfaz, así que no hubo comparación lado a lado ni diferencia de píxeles. Las capturas tomadas en medio de una animación (avisos y diálogos) salen atenuadas; sus estilos son los del HTML.

**Sin verificar todavía:** el marco con una sesión real (datos reales de empresa y administrador), la consola del navegador sin errores en un recorrido completo, y la comparación 1:1 de V06 a V08. Falta el recorrido de Randy.

## Consultas para Randy

Cosas que existían en el portal y el HTML no muestra; se conservaron y no se borraron por cuenta propia:

1. **Botón de agenda en el encabezado de la empresa** (antes 📅, ahora ícono de calendario con punto si hay reservas sin asignar) y la **insignia de reservas sin asignar** en el menú «Reservas». ¿Se quedan?
2. **Colapsar la barra lateral** (`sidebarCollapsed`) se perdió: el HTML no la tiene y nada la usaba.
3. **Contador «N de 500»** del campo motivo: el HTML solo trae la pista «5 a 500 caracteres · queda en la bitácora»; queda `maxLength=500`. ¿Se agrega el contador?

Decisiones tomadas por el HTML o por falta de pantalla:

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
