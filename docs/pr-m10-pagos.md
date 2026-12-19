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

**Otros:** `dineroRD` pone el signo antes de `RD$` en negativos; `DialogoReembolso` y `ESTADO_PAGO` pasaron de `PerfilEmpresaPaneles.tsx` (M08) a `finanzas/`; ruta nueva `adminReembolsoReintentar` y `adminFinanceRepo.retryRefund`; `financeRepository.listPayments` acepta `q` y rango y devuelve `netToSettle`.

## Contrato y línea base

Sin cambios de contrato: BE-009, BE-014 y BE-017 ya están en `contrato/openapi.yaml`. No hay brechas de cobertura.

## Pruebas y números

| | Antes (`e39e2e8`) | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npx eslint src` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos (`Lista.tsx`) |
| `npx vitest run` | 47 archivos, 887 pruebas | 48 archivos, 905 pruebas |
| `npm run build` | correcto | correcto |

`pagosFinanzas.test.tsx` (nuevo, 16): filtros de la URL y contadores, nivel sin `finance_operations`, reembolso parcial (monto en centavos y tope), conciliación (ayer por defecto, fecha de la URL), reintento (motivo y 409), enlace `?vista=pendientes`, pestañas por capacidad, periodo y `hasta` del día siguiente, neto negativo, CSV de todas las páginas con filtros y `dineroRD` negativo. `ajustesAdmin.test.tsx` se reescribió para la interfaz nueva (selección y liquidación, ajustes, conciliación, «Liquidar solo ajustes»); `operaciones.test.ts` cubre la ruta de reintento. Nota: en la primera corrida de la línea base una prueba falló una vez y no se repitió en tres corridas siguientes.

## Comparación visual (1440 y 390 px, navegador sin interfaz, datos del prototipo)

Capturas lado a lado en `docs/m10-comparacion/` (V01 a V05 y P01 a P04). Diferencia de píxeles a 1440 y 390 px: V01 4,5 % y 6,4 %; V02 1,8 % y 7,7 %; V03 1,3 % y 5,4 %; V04 1,5 % y 3,8 %; V05 5,2 % y 10,0 %; P01 3,0 % y 7,6 %; P03 4,3 % y 4,8 %; P04 10,2 % y 13,3 %; P02 11,2 % y 12,9 %. Las alturas difieren por el pie de conteo del `Paginador` (V01 a V05) y, en P02 y P04, por lo que se explica abajo. Sin errores ni advertencias en consola.

## Diferencias con el prototipo

1. El `Paginador` compartido muestra siempre «N elementos» al pie; el prototipo no lo trae (V01 a V05).
2. P02 lleva un campo «Motivo» que el diálogo del prototipo no tiene (consulta 1).
3. En los datos de prueba el prototipo muestra 5 filas con «Mostrando 1–8 de 22»; el portal muestra las filas reales y su total real.

## Consultas para Randy

1. **Motivo al reintentar un reembolso:** BE-017 exige `motivo` (5 a 500 caracteres) pero el diálogo P02 no lo trae. Se agregó un campo «Motivo» obligatorio.
2. **«Sin anular» en Ajustes:** el prototipo muestra ajustes anulados con la opción «Sin anular» marcada. Se siguió la etiqueta: por defecto se pide `anulado=false` y «Anulados» pide `true`; no hay forma de ver todos a la vez.
3. **Párrafo explicativo de cargo y abono** sobre la tabla de Ajustes: se quitó porque el prototipo no lo trae.
4. **Lo que existe y el diseño no muestra** (se conserva, no se borró): detalle `?id=` del pago, orden/dirección/empresa por URL, «Liquidar solo ajustes» con su resultado, y el botón de empresa en la tabla de Ajustes que filtra por ella.
5. **Mosaicos de V01:** salen de `GET /admin/reportes/ingresos` y se ocultan sin `view_reports`.
6. **Selectores de empresa** («Todas las empresas» y Nuevo ajuste) cargan todas las empresas en páginas de 50 (hasta 1000).
7. **`dineroRD` con negativos:** ahora «-RD$200.00» (BE-014 y totales de liquidación negativos).
8. **Archivo de M08 tocado:** `PerfilEmpresaPaneles.tsx` ahora importa el diálogo de reembolso desde `finanzas/`.
9. **Franja «Neto por liquidar»:** usa la clase `card`; la clase `beout` del prototipo es una marca del backend.
10. **Pie del `Paginador`** con una sola página: queda visible; el cambio al componente compartido se hará en la limpieza final.
11. **Conciliación:** carga sola el día de ayer al entrar.
