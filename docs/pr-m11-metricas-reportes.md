# M11 — Métricas (empresa) y Reportes (administrador)

Rama `ui/poppins-metricas-reportes`, creada el 18-dic-2026 desde `origin/dev` (`425185c`, que ya trae M00 a M08, M15 y M16). Rehace «Métricas» de la empresa y «Reportes» del administrador con el diseño del HTML aprobado (`M11_REFERENCIA_VISUAL.html`: V01 a V05, acciones A01 y A02; sin paneles). Sin push ni PR: solo commits locales.

## Qué trae

**Reportes — `/admin/reportes` (M11-V01 a V04)** (`AdminReportsPage.tsx`)

- Encabezado «Reportes» con dos fechas (Desde, Hasta) y «Exportar CSV» (A02, `GET /admin/reportes/{tipo}?formato=csv` con las fechas activas) y pestañas **Ingresos, Reservas, Calificaciones, Empresas**. Pestaña y fechas viven en la URL (`?tab=&desde=&hasta=`); cambiar de pestaña conserva las fechas (`Pestanas` ganó la opción `conservar`). Cada cambio vuelve a consultar. Si «Desde» es posterior a «Hasta» no consulta, lo explica y desactiva el CSV.
- **Ingresos:** cuatro mosaicos (pagos, ingreso bruto, comisión, neto), tabla «Por categoría» con números centrados (`.tablewrap.ctr`) a la misma altura que el gráfico «Bruto por categoría» (`.grid2.eq`) con escala redonda y montos `RD$15k`; el nombre de la categoría va sin el prefijo «Limpieza». «Ajustes del periodo» (aparte de los cobros) a todo el ancho.
- **Reservas:** gráfico por estado y tabla «Detalle» con insignia por estado. **Calificaciones:** línea «Tendencia de calificaciones» (meses cortos, máximo 5) y tabla «Por mes» (mes en texto largo, promedio en negrita). **Empresas:** «Empresas por estado» con insignias Pendiente, Certificada y Suspendida.
- Estados: esqueleto, vacío propio de cada pestaña y error con «Reintentar». Las cifras las calcula el backend; el portal no suma nada.

**Métricas — `/empresa/metricas` (M11-V05)** (`MetricsView.tsx`)

- Encabezado «Métricas» con chips Semana, Mes, Trimestre y Todo (en la URL, `?periodo=`) y «Exportar reporte (CSV)» (A01, `GET /empresa/metricas?formato=csv`). Cuatro mosaicos (ingresos brutos con «netos», ticket promedio, puntualidad, recompra) y dos tarjetas: barras de servicios completados por categoría y línea de calificación por semana con la nota «Las semanas sin reseñas se muestran en cero.».
- Estados: esqueleto, «Sin servicios» y «Sin reseñas» en las tarjetas, tasas sin medida como «—» y error con «Reintentar».

**Montos:** ahora con dos decimales como el prototipo (`RD$28,250.00`, `dineroRD`), en lugar de `formatCurrencyRD`.

**Archivos:** `src/features/admin/pages/AdminReportsPage.tsx` y `src/features/metrics/MetricsView.tsx` rehechos; `src/components/ui/Pestanas.tsx` (opción `conservar`, compatible con los usos actuales) y `src/utils/formato.ts` (`mesCorto`, `mesLargo`) son compartidos y se tocaron solo para esto. Sin cambios de rutas ni de menú.

## Contrato y línea base

Sin cambios de contrato: ambas rutas ya traen `formato=csv` (`/admin/reportes/{tipo}` y `/empresa/metricas`), así que no hay CSV armado en el portal. Sin brechas de cobertura.

## Pruebas y números

| | Antes (`425185c`) | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npx eslint src` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos (`Lista.tsx`) |
| `npx vitest run` | 45 archivos, 844 pruebas | 46 archivos, 861 pruebas (dos corridas seguidas en verde) |
| `npm run build` | correcto | correcto |

`metricasReportes.test.tsx` (nuevo, 17 pruebas): V01 con cifras, tabla centrada, gráfico y ajustes; método de pago y reembolso conservados; cambio de pestaña con fechas en la URL; cambio de fecha que vuelve a consultar; rango invertido; V02, V03 y V04 con sus insignias y meses; vacíos; error con «Reintentar»; A02 con `formato=csv`; en la empresa, cifras, periodo en la URL (y periodo desconocido), vacíos, error, A01 y error de exportación. Se ajustaron dos pruebas viejas: `vistas.test.tsx` (formato del monto) y `catalogo.test.tsx` (el nombre congelado sale ahora también como etiqueta del gráfico).

## Comparación visual (1440 y 390 px, navegador sin interfaz, datos del prototipo)

Capturas lado a lado en `docs/m11-comparacion/`. Diferencia de píxeles: V05 6,5 % y 9,9 % (recapturada con la tolerancia); V01 3,0 % y 10,5 %; V02 0,9 % y 3,3 %; V03 1,3 % y 4,1 %; V04 1,3 % y 6,1 % (1440 y 390 px). Las diferencias de altura vienen de dos cosas que no son defectos: el prototipo recorta tablas con «filas más de ejemplo omitidas» (mis datos tienen la fila de diciembre y el sexto estado), y la nota de la categoría congelada de V01 (consulta 1). Sin errores ni avisos en consola.

## Diferencias con el prototipo

1. Conservé, sin que el HTML los muestre, la nota de la categoría congelada (descripción de «Por categoría»), «Por método de pago» (solo si la API lo trae) y «Reembolsado: …» bajo el ingreso bruto (solo si hubo reembolsos). Aprobado (consultas 1 a 3).
2. Bajo el mosaico de puntualidad va una nota pequeña «Tolerancia: N min» con el valor real de la API (consulta 4). **Por esa línea, el mosaico (y con él la página, 15 px) queda una línea más alto que en el prototipo: es decisión de Randy y se acepta como diferencia.** No están los enlaces «Catálogo» y «Reseñas» de las tarjetas (consulta 5).
3. Las fechas de Reportes son `<input type="date">` del navegador, como en el HTML.

## Alcance del cambio a dos decimales

Solo afecta a M11. Se cambiaron únicamente `MetricsView.tsx` y `AdminReportsPage.tsx` de `formatCurrencyRD` («RD$ 12,500») a `dineroRD` («RD$12,500.00»); `formatCurrencyRD` no se modificó, así que ninguna otra pantalla cambió de formato. `dineroRD` ya lo usaban las pantallas rehechas antes (Dashboard, Reservas, Catálogo, Empresas, Usuarios, Personal y Servicios). Siguen con `formatCurrencyRD` las pantallas de Finanzas (`FinancesView`, `AdminFinancesPage` y sus paneles de ajustes y liquidación), que aún no se rehacen: ahí el formato viejo se conserva hasta su módulo.

## Consultas resueltas

1. **Nota del nombre congelado:** se conserva.
2. **«Por método de pago»:** se conserva.
3. **«Reembolsado»:** se conserva.
4. **Tolerancia de puntualidad:** se devuelve como nota pequeña «Tolerancia: N min» bajo el mosaico de puntualidad, con el valor real de la API (prueba incluida).
5. **Enlaces «Catálogo» y «Reseñas»:** quedan fuera.
