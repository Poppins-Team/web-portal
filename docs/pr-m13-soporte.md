# M13 — Soporte y tickets (administrador y empresa)

Rama `ui/poppins-soporte`, creada el 19-dic-2026 desde `origin/dev` (`1301ebf`). Commits locales, sin push.
Nota: el commit de cierre de M12 (`b53d64f`, solo documentación) no está en `origin/dev`; quedó en la rama local `docs/cierre-m12`.

## Qué trae

**Administrador — `/admin/soporte`**
- Pestañas en `?tab=`: Tickets, Incidencias del personal (con lo pendiente en cada una) y Enviar aviso (`send_notifications`). Los enlaces antiguos `?vista=` siguen funcionando.
- **Tickets (V01, V02):** filtros del servidor, chips con número real, «Asignados a mí», lista con empresa (BE-004) y SLA; a la derecha el ticket escogido con su conversación y «Tipo y prioridad» (P03), «Asignarme el ticket», «Marcar resuelto» (P04), «Reabrir» (P07) y «Enviar respuesta». «Nuevo ticket» (P02) busca a la persona en el servidor. Se conservan «Nueva reserva», «Reprogramar» y la bitácora.
- **Incidencias (V04):** tabla con la acción del paso siguiente (P06), filtro por tipo y «Registrar incidencia» (P05). Tocar la fila abre el detalle con la bitácora y los demás cambios de estado.
- **Enviar aviso (V03):** formulario con vista previa; pide el motivo antes de enviar.

**Empresa — `/empresa/tickets` (V05)**
- Estado y búsqueda del servidor (BE-010), chips con número real, conversación y respuesta; estado, búsqueda y ticket en la URL.
- «Nuevo ticket» usa el panel de M03 (P01): la reserva se escoge de una lista, ya no se escribe su identificador.

## Contrato y línea base

Sin cambios de contrato: BE-004 y BE-010 ya estaban publicados. Sin cambios de permisos.

| | Antes (`1301ebf`) | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos (`Lista.tsx`) |
| `npm test` | 50 archivos, 941 pruebas | 51 archivos, 948 pruebas |
| `npm run build` | correcto | correcto |

`soporteM13.test.tsx` es nuevo (7). PW-78 a PW-80, la prueba de incidencias de `cuenta.test.tsx` y ajustes menores en `reservasAdmin`, `perfilesAdmin` y `vistas` se adaptaron a la pantalla nueva.

## Comparación visual (1440 y 390 px, Edge sin interfaz, datos falsos)

Capturas en `docs/m13-comparacion/` (app y referencia de V01–V05; app de P01–P07). Revisión a ojo, sin diferencia de píxeles: los datos no son los del prototipo. Las capturas son anteriores a tres retoques menores (botón «Marcar resuelta» destacado, descripción en gris y buscador a todo el ancho). Falta compararlo con datos reales en la prueba de humo.

## Diferencias con el prototipo

1. La lista de tickets de la empresa dice «Reserva asociada» y no el código: la API no lo entrega en la lista. El detalle sí muestra «Ver reserva POP-…».
2. Manda el contrato en los límites: la resolución pide 3 caracteres (prototipo 5); el aviso admite título de 80 y mensaje de 500 (prototipo 60 y 240).
3. Se conservan la bitácora, «Nueva reserva», «Reprogramar», los cambios de estado extra de una incidencia y «Respuesta antes de …» en la empresa.
4. Las listas «Qué va a pasar» de la pantalla anterior se sustituyen por los diálogos y paneles del diseño. El motivo se sigue pidiendo donde el contrato lo exige.

## Consultas para Randy

1. **Filtros que dejan de verse:** las fechas y el orden de tickets e incidencias funcionan por la URL, pero el diseño no tiene esos controles (mismo criterio aprobado en M12). ¿Se quedan así?
2. **Brecha de cobertura:** ¿se agrega `codigoReserva` a `GET /empresa/tickets`?

## Cierre

Pendiente la prueba de humo con la API real (`docs/prueba-de-humo.md`, punto 18).
