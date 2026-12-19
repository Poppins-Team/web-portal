# M10 — Pagos e ingresos (empresa) y Pagos y finanzas (administrador)

Rama `ui/poppins-pagos`, creada el 18-dic-2026 desde `origin/dev` (`e39e2e8`, que ya trae M00 a M09, M11, M15 y M16). Rehace las cuatro pestañas de «Pagos y finanzas» del administrador y la pantalla «Pagos e ingresos» de la empresa con el diseño del HTML aprobado. Incluye el paso de todos los montos de Finanzas a `dineroRD`. Commits locales, sin push.

## Qué trae

**Administrador — `/admin/pagos` (M10-V01 a V04)** (`AdminFinancesPage.tsx` como cascarón y `src/features/admin/finanzas/`)

- Encabezado «Pagos y finanzas» y pestañas **Pagos y liquidaciones**, **Conciliación diaria**, **Reembolsos pendientes** (con el total real de la cola) y **Ajustes**, en la URL como `?tab=`. Cada pestaña sale solo con su capacidad (`finance_operations` o `finance_adjustments`); si la URL pide una que el nivel no tiene, abre Pagos. El enlace anterior `?vista=pendientes` del panel sigue funcionando.
- **Pagos (V01):** cuatro mosaicos del periodo (`GET /admin/reportes/ingresos`, solo con `view_reports`), filtros del servidor en la URL (código, empresa, liquidación, desde, hasta, estado), chips con el `total` real, tabla con casillas solo en pagos aprobados y por liquidar, barra de selección («Quitar selección» A08 y «Liquidar seleccionados» A09 → diálogo «Confirmar liquidación» con el total por empresa y la advertencia de saldo negativo) y «Reembolsar» por fila (A03, P01: monto parcial hasta lo no reembolsado y motivo). El panel de detalle `?id=` de antes se conserva.
- **Ajustes (V02, P03, P04):** chips Todos/Cargos/Abonos con número real, filtros de liquidación y anulados, «Nuevo ajuste» (panel lateral con empresa, reserva opcional, tipo, monto y motivo; A06) y «Anular» solo en ajustes por liquidar (A07, pide el motivo). «Liquidar solo ajustes» se conserva.
- **Conciliación (V03):** fecha (ayer por defecto, solo días cerrados), «Consultar» (A05), mosaicos, tabla de diferencias y «Ajustes del día» aparte.
- **Reembolsos pendientes (V04, P02):** cola con estado, intentos, último error y «Reintentar» (A04, `POST /admin/reembolsos/{id}/reintentar`, BE-017).

**Empresa — `/empresa/ingresos` (M10-V05)** (`FinancesView.tsx`)

- Periodo (Esta semana, Este mes, Todo el historial) que aplica `desde`/`hasta` a las métricas y a los pagos; «hasta» viaja como el día siguiente porque el contrato lo excluye. Franja «Neto por liquidar» con `resumen.netoPorLiquidarCentavos` (BE-014; puede ser negativo), chips Todas/Por liquidar/Liquidadas con número real, buscador por código (BE-009, desde 2 caracteres) y tabla con la fecha de liquidación.
- **Exportar CSV (A01):** la ruta no ofrece `formato=csv`, así que se recorren todas las páginas (de 50) con los filtros activos y se descarga un solo archivo; sin pagos avisa y no descarga.

**Otros:** `dineroRD` escribe los negativos con el signo menos antes de `RD$`; `DialogoReembolso` y `ESTADO_PAGO` pasaron de `PerfilEmpresaPaneles.tsx` (M08) a `finanzas/`; ruta nueva `adminReembolsoReintentar` y `adminFinanceRepo.retryRefund`; `financeRepository.listPayments` acepta `q` y rango y devuelve `netToSettle`.

## Contrato y línea base

Sin cambios de contrato: BE-009, BE-014 y BE-017 ya están en `contrato/openapi.yaml`. No hay brechas de cobertura.

## Pruebas y números

| | Antes (`e39e2e8`) | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npx eslint src` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos (`Lista.tsx`) |
| `npx vitest run` | 47 archivos, 887 pruebas | 49 archivos, 910 pruebas |
| `npm run build` | correcto | correcto |

`pagosFinanzas.test.tsx` (nuevo, 16): filtros de la URL y contadores, nivel sin `finance_operations`, reembolso parcial (monto en centavos y tope), conciliación (ayer por defecto, fecha de la URL), reintento (motivo y 409), enlace `?vista=pendientes`, pestañas por capacidad, periodo y `hasta` del día siguiente, neto negativo, CSV de todas las páginas con filtros y `dineroRD` negativo. `ajustesAdmin.test.tsx` se reescribió para la interfaz nueva (selección y liquidación, ajustes, conciliación, «Liquidar solo ajustes») y suma las pruebas de los tres chips de anulación; `operaciones.test.ts` cubre la ruta de reintento. Nota: en la primera corrida de la línea base una prueba falló una vez y no se repitió en tres corridas siguientes.

## Comparación visual (1440 y 390 px, navegador sin interfaz, datos del prototipo)

Capturas lado a lado en `docs/m10-comparacion/` (V01 a V05 y P01 a P04). Diferencia de píxeles a 1440 y 390 px: V01 4,5 % y 6,4 %; V02 1,8 % y 7,7 %; V03 1,3 % y 5,4 %; V04 1,5 % y 3,8 %; V05 5,2 % y 10,0 %; P01 3,0 % y 7,6 %; P03 4,3 % y 4,8 %; P04 10,2 % y 13,3 %; P02 11,2 % y 12,9 %. Las alturas difieren por el pie de conteo del `Paginador` (V01 a V05) y, en P02 y P04, por lo que se explica abajo. Sin errores ni advertencias en consola.

## Diferencias con el prototipo

1. P02 lleva un campo «Motivo» que el diálogo del prototipo no tiene (consulta resuelta 1).
2. En los datos de prueba el prototipo muestra 5 filas con «Mostrando 1–8 de 22»; el portal muestra las filas reales y su total real.
3. Ajustes tiene tres chips de anulación (Todos, Sin anular, Anulados) donde el prototipo trae un selector «Sin anular / Anulados» (consulta resuelta 2).
4. Sin pie de conteo del `Paginador` con una sola página (como en M09; consulta resuelta 3).

## Consultas resueltas

1. **Motivo al reintentar un reembolso:** aprobado el campo «Motivo» obligatorio (BE-017 exige 5 a 500 caracteres).
2. **Anulados en Ajustes:** tres chips, **Todos** (no envía `anulado`), **Sin anular** (`anulado=false`, marcado por defecto) y **Anulados** (`anulado=true`), con el filtro en la URL (`anulado=todos` / `anulado=true`; sin parámetro es «Sin anular»). Prueba en `ajustesAdmin.test.tsx`.
3. **Pie del paginador con una sola página:** oculto solo en M10 (Pagos, Ajustes, Reembolsos y Pagos e ingresos de la empresa), como en M09. El cambio al `Paginador` compartido queda para la limpieza final.
4. **«Exportar CSV» de la empresa:** confirmado que pide las páginas **una a la vez** (bucle con `await`, nunca en paralelo) y con el **límite máximo del contrato**, 50 (`/empresa/pagos`, `limite` máximo 50). Ahora lo comprueba una prueba (un solo pedido en vuelo, páginas 1, 2 y 3 en orden, todas con `limite=50`). No hizo falta corregir el código.
5. **Cambio de signo en `dineroRD`:** ver la sección siguiente.
6. **Montos en los CSV:** ningún CSV usa `dineroRD`. El que arma el portal («Exportar CSV» de Pagos e ingresos de la empresa, el único que usa `downloadCSV`) escribe los montos como número simple con `montoCSV` (`-1234.50`: dos decimales, punto, sin «RD$», sin miles y con el guion normal) y sin comillas. Se corrigió además un defecto de `downloadCSV`: la protección contra fórmulas le anteponía un apóstrofo a todo valor que empezara con «-», así que un neto negativo salía como texto; ahora un número simple se escribe tal cual y los textos que parecen fórmula (`=`, `+`, `-`, `@`) siguen protegidos. Pruebas en `csv.test.ts` y `pagosFinanzas.test.tsx`. Los CSV de Reportes (M11, administrador) y de Métricas (M11, empresa) los arma el servidor con `formato=csv` y el portal los descarga sin tocarlos (`downloadText`): ya traen los montos como números enteros sin formato, **en centavos** (columnas `bruto_centavos`, `neto_centavos`, etc.) y con el guion normal para los negativos. Si Randy los quiere en pesos con dos decimales, es un cambio del backend, no del portal.

## Montos negativos en el resto del portal

`dineroRD` ahora escribe los negativos con el signo menos tipográfico antes de «RD$» (por ejemplo «−RD$1,234.50»). Se eligió «−» (U+2212) y no el guion porque con el guion los mosaicos angostos partían «-» de «RD$» en dos líneas a 390 px; el signo menos no se parte. Pantallas que usan `dineroRD` con un neto que puede quedar negativo (un pago con reembolso mayor al neto, p. ej.) y que se revisaron con datos negativos a 1440 y 390 px, sin desbordes ni cortes:

- Empresa: **Pagos e ingresos** (mosaico «Ingresos netos», franja «Neto por liquidar» y columna Neto), **Métricas** (subtítulo «… netos») y **Dashboard** (subtítulo «… netos»).
- Administrador: **Pagos y liquidaciones** (columna Neto y diálogo «Confirmar liquidación»), **Reportes · Ingresos** (mosaico «Neto para empresas» y tabla por categoría).
- Misma columna Neto en el panel de detalle del pago, el perfil de la empresa (pestaña Pagos y mosaico «Neto para la empresa») y el detalle de reserva (administrador y empresa): usan el mismo formateador y el mismo tipo de valor; no tenían datos negativos en la revisión.

Los demás montos (totales de reserva, precios, comisiones, cobros) no son negativos.

## Buscador (corrección aparte)

El botón «Limpiar búsqueda» del componente compartido `Buscador` mostraba la X fuera del cuadro y, además, el navegador dibujaba su X azul nativa por ser `type="search"`. Causa: la regla `.search svg` (posición absoluta, `left: 11px`, pensada para la lupa) también alcanzaba al ícono X. Corregido en `poppins-ui.css` (el ícono del botón vuelve al flujo y se oculta la X nativa), lo que arregla todas las pantallas que usan ese buscador (Reservas, Personal, Usuarios del portal, Pagos y el rol de administrador). Los otros buscadores (selectores de sector) son campos de texto sin botón propio y no tenían el defecto.

## Consultas para Randy

Ninguna pendiente.

## Prueba de humo

Prueba de humo de M10 con la API real: **aprobada, sin observaciones** (18-dic-2026). Las 18 filas `M10-*` de la matriz de cobertura pasaron a «Implementado y verificado».
