# M07 — Usuarios (administrador)

Rama `ui/poppins-usuarios`, creada el 18-dic-2026 desde `dev` (`dcb86b2`, que ya trae M00 a M06). Rehace el módulo de usuarios del backoffice con el diseño del HTML aprobado (`M07_REFERENCIA_VISUAL.html`: V01 a V14 y paneles P01 a P13). No toca el backend ni el contrato.

## Qué trae

- **M07-V01 · `/admin/usuarios`** (`AdminUsersPage`): encabezado con «Nuevo hogar» y «Nuevo administrador», cuatro números por rol y subtítulo con el total (ambos sin filtros), tarjeta de filtros (búsqueda, estado, nivel, alta desde, orden), chips de rol con su cuenta real y la tabla con «Ver», «Suspender / Reactivar» y «Eliminar». Todo vive en la URL. El panel lateral de antes desapareció: `?id=rol.id` redirige al perfil.
- **M07-V02 a V14 · `/admin/usuarios/:rol/:id`** (`UsuarioPerfilPage`, ruta nueva): encabezado con iniciales, pastilla de estado y cinco números por rol, fila de acciones y pestañas que dependen del rol (`?tab=`):
  - hogar: Información general, Direcciones, Teléfonos, Métodos de pago, Reservas, Tickets, Incidencias, Credenciales, Historial;
  - personal: Información general (con «Trabajo» y «Ficha en la empresa»), Reservas, Tickets, Incidencias, Credenciales, Historial;
  - responsable: Información general (con la tarjeta de la empresa), Tickets, Incidencias, Credenciales, Historial;
  - administrador: Información general (con «Permisos del nivel»), Credenciales (correo, contraseña y nivel) e Historial.
- **Paneles:** P01 Nuevo hogar, P02 Nuevo administrador, P03 Eliminar, P04 Editar datos del hogar, P05 Suspender / Reactivar, P06 Editar datos del responsable, P07 Editar ficha del personal, P08 y P10 Agregar / Editar dirección, P11 Agregar / Editar teléfono, y P09, P12 y P13 «Motivo del cambio» al borrar dirección, teléfono o método de pago.
- **Credenciales:** «Guardar credenciales» valida y abre «¿Cambiar las credenciales de {nombre}?» con «Este cambio queda registrado en la bitácora.», Cancelar y Confirmar (ver «Consultas»).
- Archivos nuevos en `src/features/admin/usuarios/`: `comun.ts`, `AccionesCuenta.tsx` (suspender, eliminar y el 409 de reservas), `PanelesCuenta.tsx`, `PanelesHogar.tsx`, `PerfilHogar.tsx`, `PerfilPaneles.tsx` y `UsuarioPerfilPage.tsx`.
- Se retiraron las pantallas del panel lateral: `GestionHogar`, `DireccionesHogar`, `TelefonosHogar`, `MetodosPagoHogar` y `NuevoHogar`. `hogares/comun.ts` queda con lo que aún usan otras pantallas.

### Permisos (sin cambios respecto a antes)

Suspender / Reactivar con `manage_accounts`; Eliminar con `manage_admins`; credenciales con `manage_accounts` (y `manage_admins` si la cuenta es de un administrador); nivel con `manage_admins`; Nuevo hogar y direcciones, teléfonos y métodos de pago con `manage_households`; datos del responsable con `manage_companies`; ficha del personal con `manage_staff`; pestaña Historial con `view_audit_log`; pestaña y tarjeta de reservas con `view_bookings`. Las cuentas de administrador no se suspenden y el superadministrador no se elimina (botones deshabilitados con su explicación).

## Contrato y línea base

Sin cambios de contrato. Línea base antes de empezar (rama desde `dev`): tsc 0 errores; lint 0 errores y 2 avisos (`Lista.tsx`, de antes); 46 archivos y 735 pruebas; build correcto.

## Pruebas y números

| | Antes | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos |
| `npm test` | 46 archivos, 735 pruebas | 46 archivos, 755 pruebas |
| `npm run build` | correcto | correcto |

`usuariosAdmin.test.tsx` (nuevo, 29 pruebas `M07-Vnn` y `M07-Pnn`) reemplaza a `hogares.test.tsx` (PW-57 a PW-60, del panel lateral): lista y filtros, enlace viejo, permisos por nivel, alta de hogar y de administrador, perfil por rol, edición con motivo (solo los campos que cambiaron), direcciones con sector, teléfonos (máximo 5, principal, `phone_limit`), métodos de pago, personal (ficha y forzar suspensión), responsable, credenciales con su diálogo, nivel, historial y eliminar. Se actualizaron `cicloDeVida.test.tsx` (PW-51: «Suspender» ahora confirma primero) y `perfilesAdmin.test.tsx` (PW-88: los botones ya no llevan «+»). Todas las peticiones pasan por `validarContrato`.

Al correr `personalListaYFormulario.test.tsx` aparece un «Unhandled Rejection: x» que ya estaba (es de M06: la prueba rechaza a propósito); no hace fallar nada.

## Verificación visual

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) en [`docs/m07-comparacion/`](m07-comparacion/), a 1440 y 390 px, con un servidor local de datos válidos al contrato y Edge en modo headless (cerrados el navegador y los dos servidores al terminar): V01 a V14 y P01 a P13. Consola sin errores ni advertencias. No se hizo con la API real.

- Diferencia de píxeles entre 0 % y 17 %; las altas son de diálogos a 390 px (ver abajo) y de texto. Estructura, textos, iconos y espaciados coinciden.
- Se corrigió el título transitorio «Dashboard global» que salía sobre el perfil (`useEncabezadoPropio`).
- **Diálogos a 390 px (P03, P05, P09, P12, P13):** el diálogo mide 358 px y el del fragmento 338 px (margen del `ConfirmDialog` compartido, ya aceptado en M04 y M06); no se tocó. En P13 el cuadro de texto del motivo sale algo más bajo que el del fragmento.
- La paginación del fragmento dice «Mostrando 1–8 de 16»; el servidor de prueba devolvió páginas de 8 para igualarlo. Con la API real la página es de 25 (`TAMANO_PAGINA_ADMIN`).
- Los datos de la comparación son los del fragmento; los administradores se sirvieron con estado `activa` / `invitada` solo para ver cómo se pinta (ver «Consultas», punto 2).

## Diferencias conocidas respecto al HTML

- **Credenciales con confirmación (decisión de Randy, 18-dic-2026):** el HTML guarda directo. Aquí se pide confirmar antes («¿Cambiar las credenciales de …?» / «Este cambio queda registrado en la bitácora.», Cancelar y Confirmar), porque cambiar el correo o la contraseña de otra persona es delicado. No hay campo de motivo (ver «Brechas»).
- «Permisos del nivel» es la lista descriptiva fija del HTML, no sale de la API (`GET /yo` solo entrega las capacidades de quien inicia sesión).
- La columna «Reserva» de las incidencias muestra «Ver reserva» (la API entrega `idReserva`, no el código).
- El filtro `hasta` de la URL se conserva aunque el HTML solo trae «Alta desde».
- Textos propios, porque el HTML no los trae: «No hay cambios que guardar.» en los paneles de edición, «Elige al menos un servicio.» y los errores de carga de cada pestaña.
- Con permisos de solo lectura (soporte y finanzas) desaparecen todos los botones de escritura y la pestaña Credenciales.

## Consultas para Randy

1. **Quién puede eliminar:** el contrato dice «superadmin y operaciones» para `DELETE /admin/cuentas/{rol}/{id}`, pero el portal siempre lo ha ligado a `manage_admins` (solo superadmin), y se conservó así. ¿Operaciones debe poder eliminar cuentas?
2. **Estado de los administradores:** la API entrega `estado: null` para las cuentas de administrador. El HTML pinta «Activa» o «Invitada». El portal muestra «—» (y no pinta la pastilla del encabezado). Si el backend las entrega con estado, se verán solas.
3. **Permisos del nivel:** ¿se deja la lista fija del HTML o el backend publicará las capacidades de cada nivel?
4. **Incidencias:** ¿puede la lista traer el código de la reserva (`codigoReserva`) para no mostrar solo el enlace?

## Brechas de cobertura (ver matriz)

- **Motivo en credenciales, suspender, reactivar, eliminar y cambiar nivel:** el contrato no acepta `motivo` en `PATCH /admin/cuentas/{rol}/{id}/credenciales` (`additionalProperties: false`) ni en esas otras operaciones, y el HTML tampoco lo pide. Por eso esas escrituras no llevan «Motivo del cambio» (todas las demás de M07 sí, de 5 a 500 caracteres). El servidor registra la de credenciales en la bitácora (`editar_credenciales`). Si se quiere el motivo en todas, hay que ampliar el contrato.
- La pestaña Historial de un hogar, personal o responsable usa `entidad` e `idEntidad`; la de un administrador, además, cuenta sus acciones con `idAdministrador`.

## Prueba de humo

Pendiente: la hace Randy con la API real y sesión de cada nivel (superadmin, operaciones, soporte, finanzas); pasos en la sección 2.3, puntos 8 y 9, de `docs/prueba-de-humo.md`. Las filas `M07-*` de la matriz quedan en «Implementado; pendiente prueba de humo con API real».
