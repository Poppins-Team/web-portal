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

Capturas en `docs/m13-comparacion/` (app y referencia de V01–V05; app de P01–P07). Revisión a ojo, sin diferencia de píxeles: los datos no son los del prototipo. V04, V05, P01, P05 y P06 se volvieron a capturar después de tres retoques (botón «Marcar resuelta» destacado, descripción en gris y buscador a todo el ancho); las nuevas de V04 y V05 muestran la página completa. La comparación con datos reales quedó cubierta por la prueba de humo.

## Diferencias con el prototipo

1. La lista de tickets de la empresa dice «Reserva asociada» y no el código: la API no lo entrega en la lista. El detalle sí muestra «Ver reserva POP-…».
2. Manda el contrato en los límites: la resolución pide 3 caracteres (prototipo 5); el aviso admite título de 80 y mensaje de 500 (prototipo 60 y 240).
3. Se conservan la bitácora, «Nueva reserva», «Reprogramar», los cambios de estado extra de una incidencia y «Respuesta antes de …» en la empresa.
4. Las listas «Qué va a pasar» de la pantalla anterior se sustituyen por los diálogos y paneles del diseño. El motivo se sigue pidiendo donde el contrato lo exige.

## Consultas resueltas

1. **Fechas y orden de tickets e incidencias:** se quedan solo por URL (el diseño no tiene esos controles).
2. **`codigoReserva` en la lista de tickets de la empresa:** por ahora queda «Reserva asociada» sin código; se resolverá con una orden de backend aparte.

## Cierre

Prueba de humo con la API real aprobada (19-dic-2026), sin observaciones. Las 24 filas `M13-*` de la matriz de cobertura pasan a «Implementado y verificado».

«Módulo Tickets (empresa) y Soporte (administrador) actualizado al 100%. Puede continuar con el siguiente módulo»
