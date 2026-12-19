# M12 — Reseñas (empresa y administrador)

Rama `ui/poppins-resenas`, creada el 19-dic-2026 desde `origin/dev` (`3ff0a5b`). Commits locales, sin push.
Nota: el `dev` local tiene 2 commits de documentación de M09 (`155437e` y el merge `bfbc09f`) que no están en `origin/dev`; esta rama no los incluye.

## Qué trae

**Administrador — `/admin/resenas` (M12-V01)**
- Cuatro números de todas las reseñas: Reseñas, Reportadas por empresas, Ocultas y **Promedio general** (BE-013).
- Tarjeta de filtros (Empresa, Calificación, Desde, Orden), chips Todas, Reportadas, Visibles y Ocultas con el `total` real y «Limpiar filtros». Todo queda en la URL.
- Lista de reseñas con estrellas, empresa, «Ver reserva», fecha, estado, motivo del reporte, «Ocultar» y «Dejar visible» (M12-P02 y P03, «Motivo del cambio», 5 a 500).

**Empresa — `/empresa/resenas` (M12-V02)**
- Resumen con promedio, total y distribución por estrellas (BE-012).
- Chips Todas, 5, 4, 3 y 1–2 estrellas con número real; orden Más recientes, Mejor y Menor calificación; todo en la URL.
- «Reportar» (M12-P01) con motivo. Sin botón en reseñas reportadas u ocultas ni con la empresa suspendida.

**Compartido:** `buildQueryString` repite el parámetro cuando recibe un arreglo (`calificacion=1&calificacion=2`); la API falsa de las pruebas anota todos los valores (`valores`).

## Contrato y línea base

Sin cambios de contrato: BE-012 y BE-013 ya estaban en `contrato/openapi.yaml`.

| | Antes (`3ff0a5b`) | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos (`Lista.tsx`) |
| `npm test` | 49 archivos, 910 pruebas | 50 archivos, 921 pruebas |
| `npm run build` | correcto | correcto |

`resenas.test.tsx` (nuevo, 11). Se ajustaron dos pruebas antiguas al texto y al diálogo del fragmento (`backoffice.test.tsx`, `soporteAdmin.test.tsx`).

## Comparación visual (1440 y 390 px, Edge sin interfaz, datos del prototipo)

Capturas lado a lado en `docs/m12-comparacion/`. Diferencia de píxeles a 1440 y 390 px: V01 7,8 % y 20,5 %; V02 0,5 % y 2,9 %; P01 7,1 % y 16,0 %; P02 9,9 % y 19,8 %; P03 5,7 % y 13,1 %. V02 es prácticamente idéntica. En V01 la diferencia sale de «Ver reserva» en lugar del código (a 390 px dos nombres largos pasan a otra línea y lo de abajo se desplaza). En los diálogos, el fragmento los dibuja en un contenedor más angosto.

## Diferencias con el prototipo

1. **Brecha de cobertura:** `GET /admin/resenas` no trae `codigoReserva`. Donde el fragmento muestra «POP-2120» va el enlace «Ver reserva» (como en M08) y el diálogo nombra a la empresa. No se consulta cada reserva porque el detalle queda escrito en la bitácora.
2. El motivo del reporte se valida con el mínimo del contrato (3 caracteres; el prototipo pide 5).
3. La reseña oculta de la empresa lleva la insignia «Oculta» (el prototipo solo dibuja «Reportada»).
4. El pie del paginador solo sale con más de una página.

## Funciones que ya existían y el diseño no muestra

- El panel de detalle `?id=` (etiquetas, fecha del reporte e historial de la bitácora) se conserva y se abre tocando la reseña.
- El código de la reserva de la empresa sigue enlazando a la reserva (se ve igual que en el fragmento).
- `hasta` y `direccion` ya no tienen control, pero se respetan si llegan en la URL.

## Consultas para Randy

1. ¿Se agrega `codigoReserva` a `GET /admin/resenas` en el backend?
2. ¿Se conserva el panel de detalle al tocar la reseña o se quita?
3. ¿Se necesitan de vuelta los controles «Hasta» y dirección del orden en el administrador?
4. El diálogo anterior de moderación decía qué iba a pasar («se descarta el reporte de la empresa…»); ahora usa el texto del fragmento. ¿Conforme?

## Prueba de humo

Pendiente con la API real (`docs/prueba-de-humo.md`, punto 17).
