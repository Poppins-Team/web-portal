# M14 — Auditoría (administrador)

Rama `ui/poppins-auditoria`, creada el 19-dic-2026 desde `origin/dev` (`dabf844`). Commits locales, sin push.

## Qué trae

**Administrador — `/admin/auditoria` (V01, solo `view_audit_log`)**
- Filtros del servidor en la URL: Entidad, Acción, Administrador (por nombre), Desde, Hasta e ID de registro; «Limpiar filtros» y, en teléfono, «Más filtros» / «Menos filtros» (A01).
- Tabla: fecha en hora de Santo Domingo, administrador, tipo de acción con su insignia y nombre, entidad, **registro con su nombre legible** (`etiqueta`, BE-016) e identificador, «Antes y después» por campo y motivo.
- Vacío, carga y error con «Reintentar»; «Mostrando 1–25 de N eventos».
- Las pestañas Historial de una cuenta (M07) y de una empresa (M08) usan ahora un mismo componente (`LineaBitacora`); muestran «Antes y después» con el mismo formato que la tabla.
- Los textos de las acciones salen de un solo diccionario en pasado («Cambió la comisión»), compartido por la tabla, el filtro «Acción» y los historiales.
- Las claves de «Antes y después» se muestran con etiquetas legibles (`telefono` → «Teléfono»); una clave desconocida se muestra tal cual.
- Los campos terminados en «Centavos» se muestran en RD$ y los estados conocidos con su nombre; los identificadores, tal cual.
- Verdadero/falso se lee «Sí»/«No», las fechas usan el formato del portal y los códigos conocidos (tipo de teléfono, de ticket, de incidencia, de pago y de ajuste, prioridad, rol, destino, documentos) salen con su nombre; lo desconocido, tal cual.
- El «Historial (bitácora)» de los paneles de reserva, pago, reseña, incidencia y ticket usa el mismo formato, también en la fecha de cada evento.
- Los horarios del personal se leen un día por línea («Lun 8:00 a. m. – 5:00 p. m.») y la marca de la tarjeta con mayúscula inicial («Visa»).

## Contrato y línea base

Sin cambios de contrato: `etiqueta` ya estaba publicada. Sin cambios de permisos.

| | Antes (`dabf844`) | Ahora |
|---|---|---|
| `npx tsc --noEmit` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos (`Lista.tsx`) |
| `npm test` | 51 archivos, 948 pruebas | 52 archivos, 964 pruebas |
| `npm run build` (completo) | correcto (`dabf844`, instalación limpia) | correcto |

`auditoria.test.tsx` es nuevo (16): tabla, dinero y estados, historiales, textos legibles, filtros, ID a medias, una sola página de administradores, «Más filtros», vacío y error, y acceso por nivel. La prueba PW-68 de `empresasAdmin` se adaptó a los textos nuevos.

## Comparación visual (1440 y 390 px, Edge sin interfaz, datos falsos)

Capturas en `docs/m14-comparacion/`. Las `historial-*` son del componente de historial dentro de su tarjeta, no de la página completa del perfil; `historial-panel-*` es el bloque que comparten los cinco paneles. Revisión a ojo, sin diferencia de píxeles: los datos no son los del prototipo.

## Diferencias con el prototipo

1. El identificador real es un UUID de 36 caracteres (el prototipo usa claves cortas): se muestra completo, partido en líneas, y las celdas de esta tabla parten texto para que las siete columnas quepan a 1440 px.
2. «ID de registro» solo consulta con un identificador completo, que es lo único que acepta la API; a medias muestra un aviso.
3. Las opciones de «Acción» y «Entidad» son la lista fija de lo que escribe el backend (el prototipo las saca de sus datos de ejemplo).
4. A 1440 px con el menú lateral, «Limpiar filtros» puede pasar a un segundo renglón.
5. Se conserva la marca «Dato legal» en los cambios de razón social o RNC.

## Consultas resueltas

1. **Orden por fecha:** aprobado que quede solo por URL (`?direccion=asc`).
2. **Nombres de las acciones:** un solo diccionario en pasado para la tabla y los historiales.
3. **Claves de «Antes y después»:** se traducen con un diccionario de etiquetas; las desconocidas se muestran tal cual.
4. **Selector de administrador:** se deja el máximo de 50 (ver «Límites conocidos»).

## Límites conocidos

- El selector «Administrador» trae una sola página de hasta 50 cuentas (máximo de la API). Si hay más, las restantes no se pueden elegir ahí.
- El texto libre se muestra como se guarda, igual que unos horarios que no tengan la forma esperada.

## Cierre

Prueba de humo con la API real aprobada (19-dic-2026), sin observaciones. Las 2 filas `M14-*` de la matriz de cobertura pasan a «Implementado y verificado».

«Módulo Auditoría (administrador) actualizado al 100%. Puede continuar con el siguiente módulo»
