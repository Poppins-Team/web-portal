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
| `npm test` | 49 archivos, 910 pruebas | 50 archivos, 925 pruebas |
| `npm run build` | correcto | correcto |

`resenas.test.tsx` (nuevo, 15). Se ajustaron dos pruebas antiguas al texto y al diálogo del fragmento (`backoffice.test.tsx`, `soporteAdmin.test.tsx`).

## Comparación visual (1440 y 390 px, Edge sin interfaz, datos del prototipo)

Capturas lado a lado en `docs/m12-comparacion/`. Diferencia de píxeles a 1440 y 390 px: V01 7,8 % y 20,5 %; V02 0,5 % y 2,9 %; P01 7,1 % y 16,0 %; P02 9,9 % y 19,8 %; P03 5,7 % y 13,1 %. V02 es prácticamente idéntica. En V01 la diferencia sale de «Ver reserva» en lugar del código (a 390 px dos nombres largos pasan a otra línea y lo de abajo se desplaza). En los diálogos, el fragmento los dibuja en un contenedor más angosto. Las capturas P02 y P03 son anteriores a la línea de efecto.

## Diferencias con el prototipo

1. **Brecha de cobertura:** `GET /admin/resenas` no trae `codigoReserva`. Donde el fragmento muestra «POP-2120» va el enlace «Ver reserva» (como en M08) y el diálogo nombra a la empresa. No se consulta cada reserva porque el detalle queda escrito en la bitácora.
2. El motivo del reporte se valida con el mínimo del contrato (3 caracteres; el prototipo pide 5).
3. La reseña oculta de la empresa lleva la insignia «Oculta» (el prototipo solo dibuja «Reportada»).
4. El pie del paginador solo sale con más de una página.
5. El diálogo de moderación agrega una línea con el efecto (consulta resuelta 4).

## Agregado fuera del fragmento (pedido del 19-dic)

**Buscador de empresa** en `/admin/resenas` (`components/BuscadorEmpresa.tsx`): barra con el aspecto del `Buscador`, sugerencias por nombre sin tildes ni mayúsculas (hasta 8) y teclado. Al escoger filtra por `idEmpresa`; usa la lista de empresas que la pantalla ya carga. Solo el administrador; la lista desplegable «Empresa» se conserva.

## Funciones que ya existían y el diseño no muestra

- El panel de detalle `?id=` (etiquetas, fecha del reporte e historial de la bitácora) se conserva y se abre tocando la reseña.
- El código de la reserva de la empresa sigue enlazando a la reserva (se ve igual que en el fragmento).
- `hasta` y `direccion` ya no tienen control, pero se respetan si llegan en la URL.

## Consultas resueltas

1. **Código de la reserva en el administrador:** se queda «Ver reserva» por ahora; el backend no se toca en esta rama.
2. **Panel de detalle con el historial:** se conserva.
3. **«Hasta» y dirección del orden:** aprobado que queden solo por URL.
4. **Diálogo de moderación:** texto del fragmento más una línea aparte con el efecto, según el caso. Verificado en el backend (`0e25bcb`): moderar solo cambia `estado_moderacion` y lo anota en la bitácora; el promedio y el total de la empresa cuentan lo no oculto (M-004); el perfil público muestra visibles y reportadas; el motivo del reporte se conserva; solo se puede reportar una reseña visible. La línea usa la propiedad nueva y opcional `efecto` de `PedirMotivo`.

Observación: el «Promedio general» del administrador (BE-013) promedia todas las reseñas del filtro, **incluidas las ocultas**, así que ocultar una no lo cambia (sí cambia el de la empresa). Coincide con el prototipo.

## Prueba de humo

Pendiente con la API real (`docs/prueba-de-humo.md`, punto 17).
