# M14 — Auditoría (administrador)

Rama `ui/poppins-auditoria`, creada el 19-dic-2026 desde `origin/dev` (`dabf844`). Commits locales, sin push.

## Qué trae

**Administrador — `/admin/auditoria` (V01, solo `view_audit_log`)**
- Filtros del servidor en la URL: Entidad, Acción, Administrador (por nombre), Desde, Hasta e ID de registro; «Limpiar filtros» y, en teléfono, «Más filtros» / «Menos filtros» (A01).
- Tabla: fecha en hora de Santo Domingo, administrador, tipo de acción con su insignia y nombre, entidad, **registro con su nombre legible** (`etiqueta`, BE-016) e identificador, «Antes y después» por campo y motivo.
- Vacío, carga y error con «Reintentar»; «Mostrando 1–25 de N eventos».
- Las pestañas Historial de una cuenta (M07) y de una empresa (M08) usan ahora un mismo componente (`LineaBitacora`); se ven igual que antes.

## Contrato y línea base

Sin cambios de contrato: `etiqueta` ya estaba publicada. Sin cambios de permisos.

| | Antes (`dabf844`) | Ahora |
|---|---|---|
| `npx tsc --noEmit` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos (`Lista.tsx`) |
| `npm test` | 51 archivos, 948 pruebas | 52 archivos, 956 pruebas |
| `npm run build` | correcto | correcto |

`auditoria.test.tsx` es nuevo (8): tabla, filtros, ID a medias, una sola página de administradores, «Más filtros», vacío y error, y acceso por nivel. La prueba PW-68 de `empresasAdmin` se adaptó a los textos nuevos.

## Comparación visual (1440 y 390 px, Edge sin interfaz, datos falsos)

Capturas en `docs/m14-comparacion/`. Revisión a ojo, sin diferencia de píxeles: los datos no son los del prototipo.

## Diferencias con el prototipo

1. El identificador real es un UUID de 36 caracteres (el prototipo usa claves cortas): se muestra completo, partido en líneas, y las celdas de esta tabla parten texto para que las siete columnas quepan a 1440 px.
2. «ID de registro» solo consulta con un identificador completo, que es lo único que acepta la API; a medias muestra un aviso.
3. Las opciones de «Acción» y «Entidad» son la lista fija de lo que escribe el backend (el prototipo las saca de sus datos de ejemplo).
4. A 1440 px con el menú lateral, «Limpiar filtros» puede pasar a un segundo renglón.
5. Se conserva la marca «Dato legal» en los cambios de razón social o RNC.

## Consultas para Randy

1. **Orden por fecha:** el diseño no tiene ese control; queda solo por URL (`?direccion=asc`), como en M13. ¿Vale?
2. **Nombres de las acciones:** la tabla usa los del diseño («Cambiar comisión») y los historiales conservan los suyos («Cambió la comisión»). ¿Se deja así?
3. **Claves de «Antes y después»:** se muestran como las guarda la bitácora (`comision`, `telefono`), igual que el prototipo. ¿Se traducen?
4. **Selector de administrador:** trae hasta 50 cuentas (máximo de la API). Con más, haría falta una búsqueda.

## Cierre

Pendiente de la prueba de humo con la API real. Las filas `M14-*` de la matriz quedan en «Implementado; pendiente prueba de humo con API real».
