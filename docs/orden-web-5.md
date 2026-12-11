# ORDEN-ALAN-WEB-5: gestión total del backoffice y sectores

Cada sección es la descripción del PR de su bloque. Hay una rama por bloque y cada una sale de la anterior:
- `feature/gestion-backoffice-y0` sale de `main`;
- `feature/gestion-backoffice-y1` sale de la de Y0;
- y así con los bloques siguientes.

## Y0 — Diagnóstico y contrato

- **Contrato:**
  - `contrato/openapi.yaml` se copió del backend `main` en `665f222` (merge del 10-dic-2026, con G0 a G2 de la ORDEN-CC-BACKEND-3).
  - `contrato/client-guide.md` no cambió.
  - `contrato/ORIGEN.md` está actualizado y `npm run contrato:tipos` regeneró `src/lib/api/esquema.d.ts`.
- **Línea base con el contrato nuevo:** tsc 0 errores; lint 0 errores y 2 avisos (los de `Lista.tsx`, de antes); 18 archivos y 156 pruebas; `npm run build` compila. El contrato nuevo no rompe nada de lo que ya existía.
- **Capacidades:** el portal conoce y nombra las 6 capacidades nuevas del backend (`ADMIN_CAPABILITIES` en `665f222`). Las sesiones simuladas de las pruebas (`src/tests/sesiones.ts`) se copiaron de esa misma tabla. El portal sigue sin tener una lista de permisos por nivel: solo lee `capacidades` de `GET /yo`.

| Capacidad | Para qué (gate del backend) | Niveles |
|---|---|---|
| `manage_sectors` | Sectores (G2) | superadmin, operaciones |
| `manage_households` | Hogares (G3) | superadmin, operaciones |
| `manage_companies` | Empresas, zonas, servicios, cupos y responsables (G4) | superadmin, operaciones |
| `manage_staff` | Personal (G5) | superadmin, operaciones |
| `send_notifications` | Avisos manuales (G7) | superadmin, operaciones, soporte |
| `finance_adjustments` | Cargos y abonos (G8) | superadmin, finanzas |

- **Las pruebas ya no salen a la red** (`src/tests/setup.ts`).
  - Vitest carga `.env.local`, así que en las pruebas `VITE_API_URL` apunta al backend real.
  - Algunas pruebas terminan con una petición pendiente (el refresco de la agenda, la campana de avisos o un reintento). Después de `api.restaurar()`, esa petición llegaba al backend real: pasaba en PW-20, PW-36, PW-42 y en las incidencias de Soporte.
  - El backend respondía 401 y el portal cerraba la sesión simulada de la prueba siguiente. Por eso "PW-20 · Menú lateral" (backoffice) fallaba a veces con la suite completa.
  - Ahora `fetch` rechaza en las pruebas cualquier dirección que no sea `localhost`, con un error que pide usar `instalarApiFalsa`.
- Se quitó de `docs/orden-web-4.md` la sección "Estado actual… para continuar", que ya no aplica.

### Rutas de la ORDEN-CC-BACKEND-3 publicadas en `665f222`

El Anexo B de la ORDEN-CC-BACKEND-3 no está en los repositorios. Esta lista sale del contrato de `665f222` y de las rutas montadas en el backend (`src/interfaces/http/routes/v1/admin-sectors.ts` y `catalog.ts`).

| Gate | Ruta o cambio | Quién | Bloque del portal |
|---|---|---|---|
| G1 | Toda escritura nueva del administrador lleva `motivo` (5 a 500 caracteres) en el cuerpo, también en `DELETE` (`MotivoAdministrador`) | según la ruta, con `aal2` | Y1 |
| G1 | `GET /admin/bitacora`: campo opcional `motivo` | `view_audit_log` | Y1 |
| G1 | Borrar algo con historial responde `409 has_history` | según la ruta | Y1 |
| G2 | `GET /admin/sectores` (`q`, `provincia`, `activo`, `pagina`, `limite`) | `manage_sectors` | Y2 |
| G2 | `POST /admin/sectores` (`409 sector_name_taken`) | `manage_sectors` | Y2 |
| G2 | `GET /admin/sectores/{id}` | `manage_sectors` | Y2 |
| G2 | `PATCH /admin/sectores/{id}` (nombre, provincia, `activo`) | `manage_sectors` | Y2 |
| G2 | `DELETE /admin/sectores/{id}` (`409 has_history`: se desactiva) | `manage_sectors` | Y2 |
| G2 | `GET /catalogo/sectores` (`q`, `provincia`; solo activos) | pública | Y2 |
| G2 | `idSector` en `Direccion`, `ZonaEmpresa`, `NuevaZona`, `NuevaDireccion` y las zonas del registro. Con él, el texto de zona y provincia deja de ser obligatorio | según la ruta | Y2 |

### Esperando a que el backend las publique

En `665f222` no hay ninguna ruta de G3 a G8: el contrato solo agrega las de sectores. Los bloques Y3 a Y7 quedan esperando y no se simula ninguna ruta.

| Bloque | Gates | Qué falta en el contrato |
|---|---|---|
| Y3 Hogares | G3 | Alta y edición de hogares, direcciones, teléfonos y métodos de pago |
| Y4 Empresas y responsables | G4 | Alta asistida y edición de empresas, zonas, servicios, cupos y responsables |
| Y5 Personal | G5 | Alta y edición del personal |
| Y6 Reservas | G6 | Crear reserva desde un ticket, asignar y reasignar, reprogramar y resolver las que están en revisión |
| Y7 Tickets, incidencias, avisos y ajustes | G7, G8 | Tickets a nombre de otros, incidencias, avisos manuales y ajustes |

### Consultas para Randy

1. **Anexo B de la ORDEN-CC-BACKEND-3.** No está en ningún repositorio. La lista de arriba sale del contrato y conviene compararla con el anexo.
2. **Sectores para soporte y finanzas (decidido el 10-dic-2026).** El Anexo A de esta orden les da "Ver" en "Sectores y catálogo", pero `GET /admin/sectores` pide `manage_sectors` (solo superadmin y operaciones). Decisión: se queda así. La pantalla de sectores se muestra solo con `manage_sectors`; soporte y finanzas ven los sectores activos en los selectores, que usan la lista pública.

## Y1 — Patrón común (G1)

Rama `feature/gestion-backoffice-y1`, que sale de la de Y0.

- **`AccionAdministrativa`** (`src/features/admin/gestion/`):
  - el botón aparece solo con la capacidad de `GET /yo`;
  - el diálogo lista "Qué va a pasar" en palabras simples y pide el motivo, de 5 a 500 caracteres, con contador;
  - sin motivo válido no se envía nada;
  - al terminar, avisa del resultado y refresca el detalle (`onHecho`);
  - un 400 sobre el `motivo` queda junto al campo; cualquier otro error, en un aviso dentro del diálogo;
  - un `409 has_history` ofrece "Desactivar en su lugar" con el mismo motivo (§3.4).
- **`FormularioEntidad`:**
  - valida el cuerpo con las reglas del contrato de su operación ("MÉTODO /plantilla") antes de enviarlo;
  - pone junto a cada campo los errores de un 400 (`error.detalles.campos`) y los de negocio que se le indiquen (por ejemplo, el 409 de nombre repetido);
  - en "editar" solo envía lo que cambió;
  - los campos de solo lectura no tienen control de edición (§3.5).
- **Reglas del contrato:**
  - `npm run contrato:tipos` genera también `src/lib/api/restricciones.ts`: tipo, obligatorio, largos, rangos y opciones de cada campo de los cuerpos JSON (unos 25 KB sin comprimir). Así el portal valida sin cargar el contrato entero.
  - Una prueba comprueba que el archivo coincide con `contrato/openapi.yaml`.
- **`BotonNuevo`:** botón "Nuevo" según la capacidad de la ruta de alta. Ya lo usa "Nuevo administrador". En el resto de las listas llega con la pantalla de cada entidad: sectores en Y2; hogares, empresas, personal, reservas, tickets, avisos y ajustes cuando el backend publique sus rutas.
- **Otros cambios:**
  - `apiClient.delete` acepta cuerpo, porque el motivo también viaja al borrar.
  - La bitácora muestra el `motivo`, tanto en el historial del panel de detalle como en la página de auditoría.
- **Pruebas:** PW-54 en `src/tests/gestion.test.tsx` (10 casos), con las rutas de sectores ya publicadas y todo por `validarContrato`.
- **Números:** tsc 0 errores; lint 0 errores y 2 avisos (los de `Lista.tsx`, de antes); 19 archivos y 166 pruebas; `npm run build` compila.

## Y2 — Sectores (G2, DEC-08)

Rama `feature/gestion-backoffice-y2`, que sale de la de Y1.

- **Backoffice → Catálogo → Sectores** (`AdminSectores`):
  - pestaña propia que pide `manage_sectors`; la vista queda en la URL (`?vista=sectores`). Soporte y finanzas no la ven, según lo decidido (consulta 2 de Y0);
  - lista del servidor con búsqueda, provincia y estado en la URL y en la consulta; nada se filtra en el navegador. Las provincias del filtro salen de `GET /catalogo/sectores`;
  - "+ Nuevo sector" abre `FormularioEntidad` con `POST /admin/sectores`; el `409 sector_name_taken` sale junto al nombre; al crear, abre el sector nuevo;
  - en el panel de detalle: editar (solo viaja lo cambiado), desactivar o reactivar, y eliminar. Todo con motivo. Si el sector tiene zonas o direcciones (`409 has_history`), ofrece desactivarlo en su lugar;
  - el historial del sector y la página de auditoría reconocen la entidad `sector` y sus cinco acciones.
- **`SelectorSector`** (`src/features/sectores/`): busca por nombre y filtra por provincia contra `GET /catalogo/sectores` (pública, solo sectores activos). Marca "(ya agregado)" los que ya están escogidos.
- **Sin texto libre** en las zonas:
  - Zonas de la empresa (portal): se agrega una zona escogiendo un sector y viaja `{ idSector }`. Las zonas escritas a mano antes de Y2 muestran "Escrita a mano: escoge su sector de la lista" y un botón "Escoger sector" que envía `PATCH` con `idSector`.
  - Registro de empresa: cada zona es un selector; `datos.zonas` lleva `[{ idSector }]`. Sin escoger ninguna, no se envía.
  - Formularios del backoffice: hoy ninguno pide zona o dirección. Los de hogares y empresas (Y3, Y4) usarán este mismo selector.
- **Pruebas:**
  - PW-55 en `src/tests/sectores.test.tsx` (4 casos): lista y filtros, alta con el 409, edición y desactivar con motivo, y la pestaña oculta sin `manage_sectors`.
  - PW-56: zonas de la empresa en `perfilEmpresa.test.tsx` y registro en `vistas.test.tsx` (sin campo de texto libre; sin sector no se envía; el cuerpo lleva `idSector`).
  - `operaciones.test.ts` cubre las seis rutas nuevas; la lista pública se pide sin sesión.
- **Números:** tsc 0 errores; lint 0 errores y 2 avisos (los de `Lista.tsx`, de antes); 20 archivos y 172 pruebas; `npm run build` compila.

## Y3 — Hogares (G3)

Rama `feature/gestion-backoffice-y3`, que sale de `main` (`ed3bbfd`, con Y0 a Y2 ya integrados).

### Contrato y línea base

- `contrato/openapi.yaml` copiado del backend `1913594` (G3 en `main`); `contrato/ORIGEN.md` actualizado. `client-guide.md` no cambió.
- `npm run contrato:tipos` regeneró `esquema.d.ts` y `restricciones.ts`.
- Rutas nuevas, todas bajo `/admin/cuentas/hogar`: `POST` (alta), `PATCH /{id}`, `GET`, `POST`, `PATCH` y `DELETE` de `direcciones` y de `telefonos`, y `GET` y `DELETE` de `metodos-pago`. El detalle `Cuenta` de un hogar trae además `direcciones` y `telefonos`.
- **Capacidades nuevas: ninguna.** `ADMIN_CAPABILITIES` no cambió en `1913594`. Las escrituras piden `manage_households` (superadmin y operaciones) y las lecturas `view_accounts` (superadmin, operaciones y soporte).
- Línea base con el contrato nuevo, antes de tocar código: tsc 0 errores; lint 0 errores y 2 avisos (los de `Lista.tsx`); 20 archivos y 172 pruebas; `npm run build` compila.

### Qué trae

Todo sobre el patrón de Y1 (`FormularioEntidad` y `AccionAdministrativa`), siempre con motivo. Vive en `src/features/admin/hogares/` y se ve en Usuarios.

- **Alta de hogar** ("+ Nuevo hogar", con `manage_households`): nombres, apellidos, correo y teléfono opcional. `versionPolitica` viaja fija con la política vigente. Al crear, abre el hogar nuevo.
  - Si la respuesta trae `correoEnviado: false`, el detalle muestra: "La cuenta se creó, pero el correo no salió. Pídele que use «Olvidé mi contraseña»".
  - Un `409 account_not_created` sale junto al correo.
- **Edición del hogar** ("Editar datos del hogar"): nombres, apellidos, teléfono principal y correo. Solo viaja lo que cambió; vaciar el teléfono lo borra (`null`). Un `409 email_not_changed` sale junto al correo.
- **Direcciones:** listar, agregar, editar, hacer principal y borrar. El sector se escoge con `SelectorSector` y viaja `idSector`; sin sector no se envía. Las direcciones escritas a mano antes muestran "Sin sector del catálogo" y se corrigen con Editar. El diálogo de borrar avisa que es para siempre y que las reservas guardan su propia copia.
- **Teléfonos:** listar ("N de 5"), agregar, editar, hacer principal y borrar. Con 5 ya no se ofrece agregar; un `409 phone_limit` sale junto al número.
- **Métodos de pago:** solo listar, tal como llegan enmascarados (tipo, marca, últimos 4 dígitos y vencimiento), y borrar. No hay botón de agregar.
- **Permisos:** las secciones se ven con `view_accounts`; cada botón aparece con `manage_households`.
- **Bitácora:** el historial y la página de auditoría reconocen las acciones de G3 (`crear_cuenta`, `editar_perfil`, `crear_direccion`, `editar_direccion`, `eliminar_direccion`, `crear_telefono`, `editar_telefono`, `eliminar_telefono` y `eliminar_metodo_pago`). La auditoría agrega los filtros "Dirección de hogar", "Teléfono de hogar" y "Método de pago", porque el backend anota esos cambios con su propia entidad.
- **Patrón común:** `FormularioEntidad` acepta valores fijos (`fijos`), campos cuyo control guarda un objeto y envía otra cosa (`aCuerpo`) y campos obligatorios que el esquema no exige (`obligatorio`).
- **Pruebas sin red:** la API falsa resuelve la plantilla del contrato también por método, como el servidor. Sin eso, `GET /admin/cuentas/hogar/{id}` caía en `/admin/cuentas/hogar/{id}`, que solo tiene `PATCH`, en lugar de `/admin/cuentas/{rol}/{id}`.

### Pruebas

En `src/tests/hogares.test.tsx` (9 casos), todo por `validarContrato`:

- **PW-57 Hogares:** alta (validación, `409` junto al correo, cuerpo con `versionPolitica` y sin teléfono vacío, aviso con `correoEnviado: false`); alta con `correoEnviado: true` sin aviso; edición que solo envía lo cambiado; soporte ve sin botones y finanzas no ve ni pide las secciones.
- **PW-58 Direcciones:** agregar exige un sector de la lista y envía `idSector`; editar una dirección escrita a mano le pone sector; borrar avisa, lleva el motivo y la quita de la lista.
- **PW-59 Teléfonos:** agregar, hacer principal y borrar con motivo; `409 phone_limit` junto al número; con 5 no se ofrece agregar.
- **PW-60 Métodos de pago:** lista enmascarada, sin agregar, borrar con motivo.

Además, `operaciones.test.ts` cubre las 12 rutas nuevas.

### Números

tsc 0 errores; lint 0 errores y 2 avisos (los de `Lista.tsx`, de antes); 21 archivos y 182 pruebas; `npm run build` compila.

### Consultas para Randy

1. **Finanzas y `view_accounts`.** La orden de Y3 dice que soporte y finanzas solo ven, con `view_accounts`. En el backend `1913594`, `view_accounts` es de superadmin, operaciones y soporte, no de finanzas, y las lecturas de G3 la exigen. El portal sigue a `GET /yo`: hoy finanzas no ve direcciones, teléfonos ni métodos de pago del hogar. Si debe verlos, el cambio va en el backend.
2. **Apellidos en la edición.** La orden nombra "nombres, teléfono y correo"; el contrato también acepta `apellidos` y el formulario lo incluye. Si no debe editarse, se quita.

## Y4 — Empresas y responsables (G4)

Trabajo en la rama `feature/newest1`, que sale de `main` (`a8d810e`, con Y0 a Y3 ya integrados). Por indicación de Alan no se creó otra rama: solo commit local, sin push ni PR.

### Contrato y línea base

- `contrato/openapi.yaml` se copió del backend en `caf1bdf`: el `main` del backend con G4, que integra `9f4a61d` "BACKEND-3 G4". También se actualizó `contrato/ORIGEN.md`. `client-guide.md` no cambió.
- `npm run contrato:tipos` regeneró `esquema.d.ts` y `restricciones.ts`.
- **Rutas nuevas (21 operaciones):**
  - Bajo `/admin/empresas`:
    - `POST /admin/empresas` (alta asistida) y `PATCH /admin/empresas/{id}`;
    - `PUT /{id}/logo` y `POST /{id}/verificacion/documentos`, los dos multipart;
    - `GET` y `POST /{id}/zonas`, `PATCH` y `DELETE /{id}/zonas/{idZona}`;
    - `GET /{id}/servicios`, `PUT` y `DELETE /{id}/servicios/{idCategoria}`;
    - `GET /{id}/servicios-adicionales`, `PUT` y `DELETE /{id}/servicios-adicionales/{idServicioAdicional}`;
    - `GET` y `POST /{id}/cupos`, `PATCH` y `DELETE /{id}/cupos/{idCupo}`;
    - `GET` y `POST /{id}/responsables`.
  - Aparte: `PATCH /admin/responsables/{id}`.
- **Capacidades nuevas: ninguna.** `ADMIN_CAPABILITIES` no cambió en `caf1bdf`:
  - las escrituras piden `manage_companies` (superadmin y operaciones);
  - las lecturas piden `view_companies` (los cuatro niveles).
- **Línea base** con el contrato nuevo, antes de tocar código:
  - tsc: 0 errores;
  - lint: 0 errores y 2 avisos (los de `Lista.tsx`);
  - pruebas: 21 archivos y 182 pruebas;
  - `npm run build` compila.

### Qué trae

El backoffice usa las mismas pantallas del portal de la empresa; no hay una segunda versión.

- **Repositorios con destino.** Los repositorios de empresa, catálogo, cupos y responsables reciben un destino (`src/repositories/destinoEmpresa.ts`):
  - **portal:** rutas `/empresa/...`, sin motivo;
  - **backoffice:** rutas `/admin/empresas/{id}/...`, con motivo.
- **El motivo.** En los formularios se escribe en el mismo formulario (patrón de Y1). En las acciones de un clic sale en un diálogo que muestra qué va a pasar (`ProveedorEmpresaAdmin`). Si se cierra el diálogo, no se envía nada.
- **Multipart.** El motivo viaja como campo de texto.
- **Formularios compartidos:**
  - `FormularioPerfilEmpresa`, sobre `FormularioEntidad`;
  - `FormularioCupo`, que sale de la agenda.

Cada parte de la empresa:

- **Alta asistida** ("+ Nueva empresa", con `manage_companies`). Usa `FormularioEntidad` sobre `POST /admin/empresas` y pide:
  - razón social, nombre comercial, RNC, correo empresarial, teléfono, dirección fiscal y descripción opcional;
  - los sectores, con `SelectorSector`, que viajan en `idSectores`;
  - el responsable principal: nombres, apellidos, correo y teléfono opcional. Viaja anidado en `responsable`, con `versionPolitica` fija.

  Al crear, abre la empresa nueva. Con `correoEnviado: false` muestra el mismo aviso de Y3. Errores:
  - un `409 duplicate_company` sale junto al RNC y junto al correo empresarial;
  - un `409 account_not_created` sale junto al correo del responsable.
- **Datos de la empresa.** Es el mismo formulario del portal.
  - En el backoffice se editan todos los datos: también razón social, RNC, correo empresarial, dirección fiscal, banco y cuenta.
  - Solo viaja lo que cambió.
  - La cuenta solo viaja si se escribe una nueva.
  - Un `409 duplicate_company` sale junto al RNC y al correo.
- **Logo y documentos:**
  - el logo usa el mismo botón del portal;
  - los tres documentos usan la misma sección "Verificación" del portal, y solo con la empresa pendiente.
- **Zonas.** Se agregan, cambian y borran con `SelectorSector`. Un `409 zone_has_staff` se explica así: "No se puede borrar: esta zona tiene personal asignado. Pasa a esas personas a otra zona y vuelve a intentarlo."
- **Servicios y adicionales.** La misma pantalla del portal: precio, duración, descripción, pausa y quitar. El formulario avisa: "El precio nuevo aplica a las reservas que se hagan desde ahora; las que ya existen conservan su precio." "Solicitar una categoría" no aparece en el backoffice.
- **Cupos.** Muestra la lista de los próximos 30 días y usa el mismo formulario de cupo de la agenda para crear, editar y borrar.
  - Si la respuesta trae `advertencia` (la capacidad supera al personal), el cupo se guarda y el aviso queda a la vista.
  - Los errores `409 duplicate_slot`, `409 slot_has_bookings` y `slot_in_past` (`400` al crear, `409` al editar) se explican con palabras simples.
- **Responsables.**
  - Se listan e invitan sin contraseña, con `versionPolitica` y motivo. Con `correoEnviado: false` sale el aviso.
  - Nombres, apellidos y teléfono se editan con `PATCH /admin/responsables/{id}`, enviando solo lo que cambió; vaciar el teléfono lo borra.
  - Suspender, reactivar y borrar siguen en Usuarios: cada fila lleva un enlace "Cuenta".
- **Permisos.** La gestión se ve con `view_companies` y los botones salen con `manage_companies`, según `GET /yo`. Soporte y finanzas ven todo de solo lectura.
- **Bitácora.**
  - El historial y la auditoría nombran las acciones de G4: `crear_empresa`, `editar_empresa`, `editar_datos_legales_empresa`, `cambiar_logo_empresa`, `subir_documentos_empresa`, `crear_zona_empresa`, `editar_zona_empresa`, `eliminar_zona_empresa`, `editar_servicio_empresa`, `eliminar_servicio_empresa`, `editar_adicional_empresa`, `eliminar_adicional_empresa`, `crear_cupo`, `editar_cupo` y `eliminar_cupo`.
  - `editar_datos_legales_empresa` lleva la marca "Dato legal".
  - La auditoría agrega los filtros "Zona de empresa", "Servicio de empresa", "Adicional de empresa" y "Cupo".
- **Patrón común:**
  - `restricciones.ts` ahora incluye los objetos anidados, los patrones y el tamaño de las listas;
  - `validarCuerpo` valida campos anidados (`responsable.correo`);
  - `FormularioEntidad` acepta:
    - nombres con punto;
    - errores de negocio en varios campos;
    - títulos de sección;
    - modo de solo lectura;
    - un aviso fijo;
    - formularios sin botón "Cancelar".

**Cambios que también se ven en el portal:**

- El perfil ahora solo envía lo que cambió. Sin cambios dice "No hay cambios que guardar." PW-54 se ajustó: cambia el teléfono para que haya un guardado.
- El `409 zone_has_staff` ya no muestra el texto del servidor, sino la explicación simple. PW-44 se ajustó.
- Al crear o editar un cupo, la agenda también muestra la `advertencia`.

### Pruebas

En `src/tests/empresas.test.tsx` hay 11 casos, todos por `validarContrato`:

- **PW-61 Alta asistida:**
  - valida antes de enviar;
  - arma el cuerpo con `responsable` anidado, `idSectores` y `versionPolitica`;
  - con `correoEnviado: false` muestra el aviso; con `true`, no;
  - el `409 duplicate_company` sale junto al RNC y al correo empresarial.
- **PW-62 Datos de la empresa:**
  - sin cambios no envía nada;
  - sin motivo no envía;
  - envía solo RNC, nombre comercial y motivo;
  - el `409 duplicate_company` sale en RNC y correo;
  - después de guardar se ve la cuenta enmascarada.
- **PW-63 Logo y documentos:**
  - cancelar el motivo no envía nada;
  - el logo y los tres documentos llevan `motivo` como campo del multipart.
- **PW-64 Zonas y servicios:**
  - el `409 zone_has_staff` se explica con palabras simples y el `DELETE` lleva el motivo;
  - el servicio avisa que el precio nuevo no toca las reservas y envía el motivo.
- **PW-65 Cupos:** cubre `duplicate_slot`, `slot_in_past`, la advertencia de capacidad y `slot_has_bookings` al editar y al borrar.
- **PW-66 Responsables:**
  - la invitación va sin contraseña, con `versionPolitica` y motivo, y avisa con `correoEnviado: false`;
  - la edición envía `{ telefono: null, motivo }`;
  - el enlace "Cuenta" va a Usuarios.
- **PW-67 Soporte:** ve todo sin botones y no hace ninguna escritura.
- **PW-68 Bitácora:**
  - el historial nombra y resalta `editar_datos_legales_empresa`;
  - la auditoría nombra `crear_cupo` y filtra por "Cupo" en el servidor.

Además, `operaciones.test.ts` cubre las 21 rutas nuevas, con el motivo en JSON y en multipart.

### Números

- tsc: 0 errores;
- lint: 0 errores y 2 avisos (los de `Lista.tsx`, de antes);
- pruebas: 22 archivos y 194 pruebas;
- `npm run build` compila. El aviso de un bundle de más de 500 kB ya estaba antes.

### Consultas para Randy

1. **La ficha del backoffice no trae banco, cuenta ni logo.** `GET /admin/empresas/{id}` (`EmpresaAdmin`) no trae `banco`, `numeroCuentaEnmascarado` ni `logoUrl`. Por eso el formulario dice "No se ve desde el backoffice" hasta que un guardado devuelva el perfil completo. ¿Se agregan a `EmpresaAdmin`? La cuenta, solo enmascarada.
2. **`duplicate_company` no dice qué dato chocó.** El aviso sale junto al RNC y al correo empresarial. Si el backend mandara el campo en `detalles`, saldría solo en el que corresponde.
3. **La alta asistida no reusa el registro público.** El formulario de `/registro/empresa` lleva contraseña, los tres documentos y el consentimiento, y se envía como multipart. La alta del backoffice es JSON y no lleva nada de eso. Por eso usa su propio formulario sobre `FormularioEntidad`; los documentos se suben después, desde la misma sección del portal. Lo demás (datos, zonas, servicios, cupos y responsables) usa los formularios del portal.
4. **Cupos de solo 30 días.** La lista del backoffice muestra los próximos 30 días, porque el servidor acepta hasta 31. ¿Hace falta escoger otro rango?
5. **Repetir cada semana.** Si se crea un cupo para varias semanas, cada `POST` lleva el mismo motivo y la bitácora anota una fila por cupo. ¿Está bien así?

### Respuestas de Randy (2026-12-11)

1. **Banco, cuenta y logo en la ficha:** sí. Se pide a CC como adenda: `banco`, `numeroCuentaEnmascarado` y `logoUrl` como campos opcionales de lectura en `GET /admin/empresas/{id}`, con la cuenta solo enmascarada. El portal los usa cuando estén en el contrato; mientras tanto sigue el aviso "No se ve desde el backoffice".
2. **`duplicate_company` sin campo:** se queda así. El error junto al RNC y al correo es suficiente; no hay cambio de backend.
3. **Alta asistida con su propio formulario:** aprobado. El registro público lleva contraseña, documentos y consentimiento.
4. **Cupos de 30 días:** aprobado. Si luego hace falta más rango, se agrega un selector de fechas.
5. **Mismo motivo en cada cupo repetido:** aprobado. Una fila de bitácora por cupo, con el mismo motivo.

## Y5 — Personal (G5)

Sigue en la rama `feature/newest1`, sin rama nueva: solo commit local, sin push ni PR.

### Contrato y línea base

- `contrato/openapi.yaml` se copió del backend en `ad840e5` (rama `feature/newest1` del backend, PR #37): G6 sobre G5 (`c5afc12`) sobre `main` (`caf1bdf`). Se usa el mismo contrato para Y5 y Y6. `contrato/ORIGEN.md` quedó con ese commit.
- `npm run contrato:tipos` regeneró `esquema.d.ts` y `restricciones.ts`.
- **Rutas nuevas de G5 (6 operaciones):**
  - `GET` y `POST /admin/empresas/{id}/personal`;
  - `GET` y `PATCH /admin/personal/{id}`;
  - `PUT /admin/personal/{id}/foto` y `POST /admin/personal/{id}/documentos`, los dos multipart con `motivo` como campo de texto.
- **Capacidades nuevas: ninguna.** `ADMIN_CAPABILITIES` es igual en `caf1bdf` y en `ad840e5`:
  - las escrituras piden `manage_staff` (superadmin y operaciones);
  - las lecturas piden `view_companies` (los cuatro niveles).
- **Línea base** con el contrato `ad840e5`, antes de tocar código:
  - tsc: 0 errores;
  - lint: 0 errores y 2 avisos (los de `Lista.tsx`);
  - pruebas: 22 archivos y 194 pruebas;
  - `npm run build` compila.

### Qué trae

El backoffice usa las mismas pantallas de personal del portal (`StaffListView` y `FichaPersonal`); no hay una segunda versión.

- **Repositorio con destino.** `StaffRepository` extiende `ConDestino`, como los de Y4:
  - **portal:** `/empresa/personal/...`, sin motivo;
  - **backoffice:** `/admin/empresas/{id}/personal` y `/admin/personal/{id}/...`, con motivo.
- **Pestaña "Personal"** en la gestión de la empresa (detalle de Empresas), dentro de `ProveedorEmpresaAdmin`. Se lee con `view_companies`; los botones salen con `manage_staff`, tal como los entrega `GET /yo` (`soloLecturaPersonal` en el contexto, aparte del `manage_companies` del resto de la empresa).
- **"Nueva trabajadora"** abre el mismo formulario de la empresa, con estas diferencias en el backoffice:
  - no pide contraseña: Auth le envía el correo para fijarla (D-1);
  - no pide cédula ni antecedentes: se suben después desde la ficha;
  - lleva `versionPolitica`, zona, categorías, horario y el motivo escrito en el mismo formulario;
  - con `correoEnviado: false` muestra el aviso de siempre ("Pídele que use «Olvidé mi contraseña»").
- **Ficha:** datos, zona, categorías, horario, disponibilidad, foto y documentos.
  - Guardar envía solo lo que cambió. El motivo sale en el diálogo "Qué va a pasar"; si se cierra, no se envía nada.
  - La foto y los documentos llevan el motivo como campo del multipart. Si todavía no hay envíos, el botón dice "Subir documentos".
  - Suspender, reactivar, eliminar y el acceso a la app no salen aquí: siguen en Cuentas (`/admin/cuentas/personal/{id}`). La ficha enlaza a la cuenta.
- **Errores en palabras simples:**
  - `409 staff_company_change`: "Esa zona es de otra empresa y una trabajadora no cambia de empresa. Dale de baja en esta y de alta en la otra."
  - `400 invalid_zone`: "Esa zona ya no existe. Elige otra de la lista."
- **Bitácora:** etiquetas para `editar_personal`, `subir_documentos_personal` y `cambiar_foto_personal` (`crear_cuenta` ya estaba).

### Pruebas

En `src/tests/personalAdmin.test.tsx` hay 5 casos, todos por `validarContrato`:

- **PW-69 Alta de trabajadora desde el backoffice con el mismo formulario de la empresa** (PW-60 del anexo):
  - el formulario no tiene contraseña, cédula ni antecedentes;
  - sin motivo no envía;
  - el cuerpo lleva nombres, apellidos, correo, `versionPolitica`, zona, categorías, horario y motivo;
  - con `correoEnviado: false` muestra el aviso.
- **PW-70 Ficha:**
  - envía solo `estadoDisponibilidad` y el motivo;
  - la foto y los documentos llevan `motivo` en el multipart, en las rutas `/admin/personal/{id}/...`;
  - no salen "Acceso a la app" ni "Cuenta", y el enlace lleva a la cuenta en Usuarios;
  - cerrar el diálogo del motivo no envía nada.
- **PW-71** El `409 staff_company_change` se explica con palabras simples.
- **PW-72 Soporte:** ve la lista y la ficha sin botones y no hace ninguna escritura.

Además, `operaciones.test.ts` cubre las 6 rutas nuevas, con el motivo en JSON y en multipart y sin `Idempotency-Key` en el alta del backoffice.

### Números

- tsc: 0 errores;
- lint: 0 errores y 2 avisos (los de `Lista.tsx`, de antes);
- pruebas: 23 archivos y 200 pruebas;
- `npm run build` compila. El aviso de un bundle de más de 500 kB ya estaba antes.

### Consultas para Randy

1. **Finanzas ve el personal.** El anexo A dice que finanzas solo ve empresas, pero G5 lee el personal con `view_companies`, que finanzas tiene. El portal sigue a `GET /yo`, así que finanzas ve la pestaña "Personal" sin botones. Si no debe verla, el cambio va en el backend (por ejemplo, leer con `view_accounts`) y el portal lo toma solo.
2. **Documentos del alta.** El alta del backoffice no lleva documentos; quedan para la ficha. Mientras no se suban, la trabajadora está "Pendiente" sin envíos. ¿Hace falta un aviso en la lista para las que no tienen documentos?

### Respuestas de Randy (2026-12-11)

1. **Finanzas y el personal:** finanzas dejará de ver "Personal" cuando CC cambie el permiso de lectura en G8. El portal no se toca: sigue a `GET /yo`.
2. **Aviso para el personal sin documentos:** no hace falta.

## Y6 — Reservas (G6)

Sigue en la rama `feature/newest1`: solo commit local, sin push ni PR. Mismo contrato que Y5 (`ad840e5`).

### Contrato

- **Rutas nuevas de G6 (7 operaciones):**
  - `POST /admin/reservas`, con la cabecera `Idempotency-Key` obligatoria;
  - `PATCH /admin/reservas/{id}` (solo `instrucciones`);
  - `GET /admin/reservas/{id}/personal-sugerido`;
  - `POST /admin/reservas/{id}/asignar`, `/reasignar`, `/reprogramar` y `/resolver-revision`.
- **Cambios que pidió Alan:**
  - cancelar exige un motivo de 5 a 500 caracteres (antes 3);
  - el reembolso de la revisión se llama `montoReembolsoCentavos`;
  - crear no lleva `idEmpresa`: la empresa sale del cupo;
  - reprogramar deja la reserva confirmada sin personal cuando la persona asignada no puede (`personalRetirado: true`);
  - no hay notas internas: solo se editan las instrucciones.
- **Capacidades nuevas: ninguna.** Las escrituras piden `manage_bookings` (superadmin y operaciones); las lecturas, `view_bookings` (los cuatro niveles).

### Qué trae

Todas las escrituras usan el patrón de Y1 (`AccionAdministrativa`): botón según `GET /yo`, diálogo "Qué va a pasar" y motivo de 5 a 500. `AccionAdministrativa` ahora acepta campos propios (personal, cupo, monto), una validación previa y un mensaje de éxito que depende de la respuesta.

- **"Nueva reserva"** (`reservas/NuevaReserva.tsx`), solo en el detalle de un ticket abierto por un hogar y sin resolver:
  - el cliente es el del ticket (`idUsuario`);
  - dirección y método de pago salen de lo que el hogar ya guardó; vienen escogidos la dirección principal y el método predeterminado;
  - categoría del catálogo; empresa buscada en el servidor entre las certificadas; cupo, servicio y adicionales de esa empresa;
  - el resumen muestra servicio, adicionales, subtotal, ITBIS (el porcentaje de la configuración, redondeado hacia arriba como el servidor) y total antes de confirmar;
  - envía `idTicket`, `idUsuario` e `idMetodoPago`, sin `idEmpresa`, con una `Idempotency-Key` fija mientras el formulario esté abierto (un reintento no duplica);
  - al crear, muestra el código, que queda agendada hasta que el hogar pague, y el enlace de pago con su vencimiento.
- **Detalle de la reserva** (`reservas/AccionesReserva.tsx`):
  - "Asignar personal" o "Reasignar personal" (solo confirmada), escogiendo de `personal-sugerido`;
  - "Editar instrucciones" (mientras no esté completada ni cancelada);
  - "Cancelar por intervención", ahora con el diálogo común y motivo de 5 a 500.
- **"Reprogramar"** (`reservas/ReprogramarReserva.tsx`), solo en el detalle de un ticket ligado a la reserva (del hogar o de la empresa), y solo si está agendada o confirmada:
  - ofrece los cupos de los próximos 30 días de la empresa de la reserva (los llenos salen deshabilitados);
  - si hay personal asignado, el diálogo avisa antes que puede perder la asignación y que la reserva quedaría confirmada sin personal;
  - si la API responde `personalRetirado: true`, el ticket lo dice: "Ana Gómez no puede en el horario nuevo y perdió la asignación. La reserva sigue confirmada sin personal: asigna a otra persona desde la reserva."
- **Bandeja "Requieren revisión"** (el filtro `requiereRevision=true` del servidor). En una reserva marcada:
  - "Marcar como completada", con fecha y hora de fin (se envía en hora de Santo Domingo);
  - "Cancelar y reembolsar", total (lo cobrado que no se ha devuelto) o parcial, con ese mismo tope.
- **Bitácora:** etiquetas para `crear_reserva`, `editar_reserva`, `asignar_personal`, `reasignar_personal`, `reprogramar_reserva` y `resolver_revision_reserva`.

### Pruebas

En `src/tests/reservasAdmin.test.tsx` hay 8 casos, todos por `validarContrato`:

- **PW-73 Nueva reserva** (PW-61 del anexo):
  - sale en el ticket del hogar, no en uno de la empresa ni en la lista de reservas;
  - la búsqueda de empresas va al servidor con `estado=certificada`;
  - el resumen da 1,800 + 500 = 2,300; ITBIS 18 % = 414; total 2,714;
  - sin motivo no envía; el cuerpo lleva `idTicket` y no `idEmpresa`, con `Idempotency-Key`;
  - muestra el enlace de pago y el enlace a la reserva.
- **PW-74 Reprogramar** (PW-62 del anexo):
  - no aparece en el detalle de la reserva;
  - desde el ticket de la empresa avisa antes de la asignación, pide el cupo, envía `idCupo`, `idTicket` y motivo, y muestra el aviso de `personalRetirado`.
- **PW-75 Revisión** (PW-63 del anexo):
  - la bandeja pide `requiereRevision=true` al servidor;
  - completar envía `horaFinReal` con `-04:00`;
  - el reembolso parcial no pasa de lo cobrado y envía `montoReembolsoCentavos`.
- **PW-76** Asignar escoge del personal sugerido; las instrucciones se editan; un motivo de 2 caracteres no cancela.
- **PW-77 Soporte:** ve la reserva y el ticket sin acciones de reservas y no hace ninguna escritura.

Además, `operaciones.test.ts` cubre las 7 rutas nuevas.

### Números

- tsc: 0 errores;
- lint: 0 errores y 2 avisos (los de `Lista.tsx`, de antes);
- pruebas: 24 archivos y 209 pruebas;
- `npm run build` compila. El aviso de un bundle de más de 500 kB ya estaba antes.

### Consultas para Randy

1. **No hay búsqueda del administrador como la de la app.** `/hogar/empresas` y `/hogar/empresas/{id}/cupos` son del rol hogar, y `GET /admin/empresas` no filtra por sector ni por categoría. Por eso la empresa se busca por nombre entre las certificadas y, al escogerla, se ve si ofrece la categoría; el servidor valida la cobertura al crear. ¿Se pide a CC una lectura `GET /admin/reservas/opciones?idUsuario&idDireccion&idCategoria` (o permitir esas dos rutas al administrador a nombre del hogar)?
2. **El total del resumen es un cálculo del portal.** Usa los precios de la empresa y el ITBIS de la configuración, redondeado como el servidor; el total real llega en la respuesta. ¿Hace falta una lectura de cotización en el servidor?
3. **El aviso de personal retirado sale en el ticket.** El diálogo avisa antes de confirmar que puede pasar; después de reprogramar, el aviso definitivo (`personalRetirado: true`) queda en el ticket, porque el diálogo se cierra al terminar. ¿Está bien así?
4. **Pago de la reserva del administrador.** Queda agendada hasta que el hogar pague con el enlace (consulta 5 del PR del backend). El portal muestra el enlace para pasárselo al hogar. ¿Se le envía también por aviso?

### Respuestas de Randy (2026-12-11)

1. **Búsqueda del administrador:** no se pide ruta nueva. Se queda la búsqueda por nombre entre las certificadas.
2. **Total del resumen:** el resumen se rotula "Total estimado", y al crear la reserva se muestra el total real que devuelve la API (`totalCentavos`). Hecho en `d3f55ad` (PW-73 lo comprueba con un total de la API distinto del estimado).
3. **Aviso de personal retirado en el ticket:** bien así.
4. **Enlace de pago por aviso:** no se envía por aviso; el administrador se lo pasa al hogar.

## Y7 — Tickets, incidencias y avisos (G7)

Sigue en la rama `feature/newest1`: solo commit local, sin push ni PR. Cubre los puntos 1 a 3 de Y7. El punto 4 (ajustes de dinero, PW-66 del anexo) espera a G8.

### Contrato y línea base

- **Contrato:** backend `1c02c0c` (PR #39, rama `feature/backend3-g7`, apilada sobre G6). `contrato/ORIGEN.md` está al día, y `esquema.d.ts` y `restricciones.ts` se regeneraron.
- **Línea base con el contrato nuevo:** tsc daba 4 errores, y eran justo lo que cambió en el contrato:
  - moderar una reseña ahora exige `motivo`;
  - `GET /notificaciones` trae el tipo nuevo `aviso_administrador` (3 tablas de etiquetas y destinos).
- **Rutas nuevas de G7 (5 operaciones):**
  - `POST /admin/tickets`;
  - `POST /admin/tickets/{id}/reabrir`;
  - `PATCH /admin/tickets/{id}`;
  - `POST /admin/incidencias`;
  - `POST /admin/notificaciones`, que responde `202`.
- **Cambios en rutas existentes:**
  - `POST /admin/resenas/{id}/moderar` pide `motivo` de 5 a 500;
  - `aviso_administrador` en la bandeja.
- **Capacidades:**
  - tickets, incidencias y moderación usan `support_operations`;
  - avisos usan `send_notifications`;
  - las dos las tienen superadmin, operaciones y soporte. Finanzas no las tiene.
- **Tipos del portal:** `Respuesta<>` ahora acepta un éxito `202`. La API falsa responde con el código de éxito que declara el contrato (`codigoExito`), en vez de deducirlo de la ruta.

### Qué trae

Todas las escrituras usan el patrón de Y1 (`AccionAdministrativa`): botón según `GET /yo`, diálogo "Qué va a pasar" y motivo de 5 a 500. Los avisos también llegan a la app, así que no salen sin confirmar ni sin motivo.

- **"+ Nuevo ticket"** (`soporte/NuevoTicket.tsx`), en la lista de tickets de Soporte:
  - a nombre de un hogar o de una empresa; la persona se busca en el servidor (`GET /admin/cuentas?rol=hogar|responsable&q=`). Para una empresa se escoge el responsable y se ve su empresa;
  - reserva opcional, de las de ese hogar (`idUsuario`) o de esa empresa (`idEmpresa`);
  - tipo, prioridad (la escoge el administrador), asunto y mensaje. Un hogar no ofrece "Solicitud de categoría", porque la API respondería 400;
  - el diálogo dice a nombre de quién se abre, que soporte recibe el aviso y cuándo vence el SLA, con las horas de la configuración;
  - al abrirlo, el panel muestra el ticket nuevo.
- **Detalle del ticket** (`soporte/AccionesTicket.tsx`):
  - "Reabrir", solo en un ticket resuelto. Dice si vuelve a "Abierto" o a "En proceso", que se borra la resolución y que el SLA no cambia;
  - "Cambiar tipo o prioridad", mientras no esté resuelto. Envía solo lo que cambió, explica el SLA nuevo (desde la creación) y no se envía si no cambió nada.
- **"Nueva incidencia"** (`soporte/NuevaIncidencia.tsx`), en el detalle de la reserva. Solo sale en camino o durante el servicio y con personal asignado (las reglas del personal), y se registra a su nombre con tipo, descripción y motivo.
- **"Enviar aviso"** (`soporte/EnviarAviso.tsx`), una pestaña nueva de Soporte (`?vista=avisos`) que solo sale con `send_notifications`:
  - a un hogar, un responsable, una trabajadora, una empresa (sus responsables activos) o un rol (todas sus cuentas activas);
  - la vista previa muestra a quién le llega, cómo se ve en la bandeja (`título: mensaje`) y cómo llega al teléfono (título y mensaje aparte);
  - el diálogo dice que no se puede retirar y que nadie lo puede silenciar; a un rol, que es un aviso masivo.
- **Moderar reseñas**: "Ocultar" y "Dejar visible" ahora pasan por el diálogo con motivo, en la tabla y en el panel.
- **Bandeja de avisos** (empresa y backoffice): `aviso_administrador` sale como "Aviso de Poppins" y no tiene "Abrir", porque todo está en el mensaje.
- **Hilo del ticket:** los mensajes respetan los saltos de línea, así que el asunto de un ticket abierto por el administrador sale en su propia línea.
- **Bitácora:** etiquetas para `crear_ticket`, `reabrir_ticket`, `editar_ticket`, `crear_incidencia` y `enviar_aviso`. `moderar_resena` ya tenía la suya.

### Pruebas

En `src/tests/soporteAdmin.test.tsx` hay 11 casos, todos por `validarContrato`:

- **PW-78 Nuevo ticket a nombre de otro** (PW-64 del anexo):
  - a nombre de un hogar: búsqueda en el servidor, reserva del hogar, sin "Solicitud de categoría", SLA de 4 horas en el diálogo, nada sin motivo, cuerpo con `idUsuario` y el ticket nuevo abierto en el panel;
  - a nombre de una empresa: responsable con su empresa, reservas de la empresa, "Solicitud de categoría" disponible y cuerpo con `idResponsable`.
- **PW-79 Reabrir y prioridad** (PW-64 del anexo):
  - un ticket resuelto solo ofrece "Reabrir" y envía `{ motivo }`;
  - cambiar la prioridad no envía nada sin cambios, y con el cambio envía solo `prioridad` y `motivo`.
- **PW-80 Aviso manual con vista previa** (PW-65 del anexo):
  - a un hogar, con la vista previa de la bandeja y del teléfono, sin enviar nada sin motivo;
  - a una empresa, con `idDestino` de la empresa;
  - a un rol, con el aviso de envío masivo y sin `idDestino`;
  - finanzas no ve la pestaña.
- **PW-81 Nueva incidencia:** en camino envía tipo, descripción y motivo. Confirmada, o sin personal, no aparece.
- **PW-82 Moderar** pide motivo y envía `estado` y `motivo`.

Además:

- `cuenta.test.tsx`: el aviso del administrador en la bandeja de la empresa sale como "Aviso de Poppins" y sin "Abrir";
- `operaciones.test.ts`: cubre las 5 rutas nuevas y el motivo de moderar.

### Números

- tsc: 0 errores;
- lint: 0 errores y 2 avisos (los de `Lista.tsx`, de antes);
- pruebas: 25 archivos y 222 pruebas;
- `npm run build` compila. El aviso de un bundle de más de 500 kB ya estaba antes.

### Adenda de G7 en la ficha de la empresa (consulta 1 de Y4)

Va en su propio commit, después del de Y7. `GET /admin/empresas/{id}` ya trae `banco`, `numeroCuentaEnmascarado` y `logoUrl`:

- el formulario del perfil en el backoffice muestra el banco y la cuenta enmascarada, como en el portal; ya no sale "No se ve desde el backoffice";
- la pestaña "Datos, logo y zonas" muestra el logo actual;
- se quitó `sinDatosBancarios`; el banco viaja solo si cambia, como los demás campos;
- PW-62 (`empresas.test.tsx`) y el caso de Y4 de `operaciones.test.ts` lo comprueban.

### Consultas para Randy

1. **El resumen de `GET /admin/empresas` en el contrato dice "superadmin y operaciones"**, pero el backend la protege con `view_companies`, que tienen los cuatro niveles. El portal sigue a `GET /yo`: soporte busca empresas para un aviso. ¿Le pedimos a CC que corrija el texto del contrato?
2. **No hay una lista de avisos enviados.** El aviso queda en la bitácora (`enviar_aviso`, con título y destino), pero no hay un `GET` de los avisos del administrador ni de su entrega. ¿Hace falta una pantalla de avisos enviados?
3. **El asunto del ticket va en el primer mensaje** (consulta 9 del backend). El portal lo muestra en su propia línea del hilo. Si se agrega una columna `asunto`, el portal la mostraría en el encabezado del ticket.

### Respuestas de Randy (2026-12-11)

1. **Texto de `GET /admin/empresas` en el contrato:** lo corrige CC.
2. **Lista de avisos enviados:** no hace falta.
3. **Asunto del ticket:** se queda en el primer mensaje.

## Y7.4 — Ajustes de dinero (G8)

Sigue en la rama `feature/newest1`: solo commit local, sin push ni PR. Cubre el punto 4 de Y7 (PW-66 del anexo).

### Contrato y línea base

- **Contrato:** backend `7101aa8` (PR #39, rama `feature/newest1` del backend; G7 llegó ahí por avance rápido). `contrato/ORIGEN.md` está al día, y `esquema.d.ts` y `restricciones.ts` se regeneraron con `npm run contrato:tipos`.
- **Línea base con el contrato nuevo:** tsc daba 3 errores, todos por el tipo de aviso nuevo `reserva_reprogramada` (2 en `destinos.ts` y 1 en `servicios.ts`). Las pruebas pasaban (25 archivos y 222).
- **Rutas nuevas de G8 (3 operaciones), con `finance_adjustments` (superadmin y finanzas):**
  - `GET /admin/ajustes`;
  - `POST /admin/ajustes`;
  - `POST /admin/ajustes/{id}/anular`.
- **Cambios en rutas existentes:**
  - `POST /admin/liquidaciones` responde además `ajustes` y `empresas` (neto de los pagos, cargos, abonos y total por empresa);
  - la conciliación del día y el reporte de ingresos traen `ajustes`;
  - `GET /notificaciones` puede traer `reserva_reprogramada`;
  - leer el personal desde el administrador pide `view_accounts`.

### Qué trae

- **Pestaña "Ajustes" en Finanzas** (`finanzas/AjustesFinanzas.tsx`, `?vista=ajustes`), solo con `finance_adjustments`:
  - filtros en la URL, resueltos en el servidor: tipo, liquidación (por liquidar o liquidada), anulados, fechas y empresa (el nombre de la empresa en la tabla filtra por ella);
  - la tabla muestra fecha, empresa, reserva, tipo, monto (− para un cargo, + para un abono), motivo y estado: "Por liquidar", "Liquidada el …" o "Anulado".
- **"+ Nuevo ajuste"** (`finanzas/NuevoAjuste.tsx`):
  - cargo o abono, con lo que significa cada uno para la empresa;
  - la empresa se busca en el servidor, como en los avisos;
  - reserva opcional, de las de esa empresa (solo si el nivel puede ver reservas);
  - monto en pesos, de RD$ 0.01 a RD$ 1,000,000; viaja en centavos;
  - el diálogo dice cuánto se le descuenta o se le suma en su próxima liquidación y pide el motivo.
- **"Anular"**: solo en un ajuste por liquidar y sin anular. El diálogo dice que no se puede deshacer y que ya no entra en ninguna liquidación, y pide el motivo.
- **Liquidar con ajustes** (`finanzas/LiquidarPagos.tsx`):
  - antes de confirmar, el diálogo lee en el servidor los ajustes por liquidar de cada empresa de los pagos escogidos y muestra, por empresa, el neto de los pagos, los cargos, los abonos y el total, más la lista de ajustes que entran;
  - si el total de una empresa sale negativo, el diálogo lo advierte antes de confirmar: "Poppins debe cobrar RD$ X a la empresa.";
  - ese cálculo es una vista previa del portal. Al confirmar, el resultado ("Liquidación registrada") muestra lo que devolvió el servidor: el total por empresa, la misma advertencia si sale negativo y los ajustes incluidos.
- **Conciliación:** una sección "Ajustes del día", aparte de los pagos revisados.
- **Reporte de ingresos:** una sección "Ajustes del periodo", con los cargos y los abonos (cantidad y monto).
- **Bandeja de avisos:** `reserva_reprogramada` sale como "Reserva reprogramada", y "Abrir" lleva a las reservas (`/empresa/reservas` o `/admin/reservas`).
- **Bitácora:** etiquetas para `crear_ajuste`, `anular_ajuste`, `liquidar_ajuste` y `liquidar_pago`.
- **Pestaña "Personal" de la empresa:** ahora pide `view_accounts`. Ver la corrección de abajo.

### Corrección de lo que dijo Y5

En Y5 escribí que, si el backend cambiaba el permiso para leer el personal, el portal lo tomaría solo. **No era cierto:** la pestaña "Personal" de la ficha se mostraba con `view_companies`, que finanzas sigue teniendo. Con el permiso nuevo, finanzas habría visto la pestaña y un error 403 al abrirla. Ahora la pestaña pide `view_accounts`, que viene de `GET /yo`, y finanzas no la ve ni pide el personal. Lo comprueba `personalAdmin.test.tsx`.

### Pruebas

En `src/tests/ajustesAdmin.test.tsx` hay 6 casos, todos por `validarContrato`:

- **PW-83 Ajustes:**
  - operaciones no ve la pestaña ni pide ajustes;
  - finanzas crea un cargo ligado a una reserva: empresa buscada en el servidor, reservas de esa empresa, consecuencias en el diálogo, nada sin motivo y el cuerpo exacto en centavos.
- **PW-84 Anular:** sin "Anular" en un ajuste liquidado ni en uno anulado. Anular envía `{ motivo }` y el ajuste sale anulado.
- **PW-85 Liquidación con ajustes:**
  - con 3 pagos de 2 empresas, el diálogo pide los ajustes por liquidar de cada empresa, muestra RD$ −200 y RD$ 500, y solo advierte a la empresa en negativo ("Poppins debe cobrar RD$ 200 a la empresa."). No se envía nada antes de confirmar; al confirmar envía `idsPago` y muestra el resultado del servidor con los 2 ajustes incluidos;
  - sin saldo negativo no hay advertencia.
- **PW-86 Conciliación:** los ajustes del día salen aparte, con su estado.

Además:

- `personalAdmin.test.tsx`: finanzas no ve "Personal" ni pide el personal;
- `cuenta.test.tsx`: "Reserva reprogramada" en la bandeja de la empresa, y "Abrir" lleva a las reservas;
- `operaciones.test.ts`: cubre las 3 rutas nuevas, el monto en centavos y la respuesta nueva de la liquidación.

### Números

- tsc: 0 errores;
- lint: 0 errores y 2 avisos (los de `Lista.tsx`, de antes);
- pruebas: 26 archivos y 231 pruebas;
- `npm run build` compila. El aviso de un bundle de más de 500 kB ya estaba antes.

### Pendiente

- **Y8, prueba de humo** contra la API publicada.

### Consultas para Randy

1. **Saldo negativo (consulta 12 del backend).** El portal advierte "Poppins debe cobrar RD$ X a la empresa", pero no hay ruta para cobrarlo ni para pasarlo a la siguiente liquidación: queda solo en la respuesta y en los ajustes liquidados. ¿Cómo se cobra? Mientras se decide, ¿basta con la advertencia?
2. **Ajustes de una empresa sin pagos por liquidar (consulta 11 del backend).** Solo entran en una liquidación que tenga algún pago de esa empresa. Un abono a una empresa que ya no recibe reservas no se paga nunca. Si CC agrega `idsEmpresa` a la liquidación, el portal necesitaría un botón "Liquidar solo ajustes".
3. **La vista previa es del portal.** El total por empresa del diálogo se calcula con los pagos escogidos y los ajustes leídos al abrirlo. Si otro administrador crea o anula un ajuste mientras tanto, el resultado del servidor puede ser distinto. El resultado que se muestra después es siempre el del servidor. ¿Basta así?

### Respuestas de Randy (2026-12-11)

Y0 a Y7.4 aprobados y en `main`, sin correcciones. El backend publicó G9 y M-023 está aplicada. Lo que dice el backend sobre las consultas de Y7.4: la 1 (saldo negativo) se resuelve en el contrato de G9, donde el saldo se cobra fuera del sistema y la liquidación sigue; la 2 (ajustes sin pagos) la decidió Randy el 11-dic y se hizo en G9 con `idsEmpresa`. La 3 (vista previa) no tuvo cambios.

## Y7 (cierre) — "Liquidar solo ajustes" (G9)

PR aparte, rama `feature/web-5-liquidar-solo-ajustes`, desde `main`. Cierra la consulta 2 de Y7.4.

### Contrato

- **Contrato:** backend publicado en `main` (`ebe8642`, PR #42); el cambio es el commit `207c706` (G9). `contrato/ORIGEN.md` está al día y los tipos se regeneraron con `npm run contrato:tipos`.
- **Línea base:** con el contrato nuevo, tsc daba 0 errores y las pruebas seguían en verde (`idsPago` pasó a opcional y nada del portal dependía de que fuera obligatorio).
- **Qué cambia en la API:**
  - `POST /admin/liquidaciones` acepta `idsEmpresa` (1 a 100) y `idsPago` pasa a opcional; hay que enviar al menos uno. Con `idsEmpresa` se liquidan los ajustes pendientes de esas empresas aunque no tengan pagos. Una empresa que no existe responde 404 `company_not_found`;
  - el total de una empresa puede ser negativo: se devuelve tal cual, la liquidación sigue y el saldo se cobra fuera del sistema;
  - `GET /admin/empresas` y `GET /admin/empresas/{id}` dicen `view_companies` en el contrato, que ya era lo que exigían.

### Qué trae

- **"Liquidar solo ajustes"**, en Finanzas → Ajustes, junto a "+ Nuevo ajuste" (`finanzas/LiquidarSoloAjustes.tsx`). Sale con `finance_operations` y `finance_adjustments` (superadmin y finanzas):
  - al abrirlo lee en el servidor todos los ajustes por liquidar y sin anular (`GET /admin/ajustes?estadoLiquidacion=por_liquidar&anulado=false`, sin `idEmpresa`) y los agrupa por empresa;
  - se escoge empresa por empresa (hasta 100, el tope del contrato); no hay "todas" a propósito, porque liquidar es irreversible;
  - para las escogidas muestra la misma tabla que "Liquidar seleccionados" (cargos, abonos y total). Si el total de una empresa sale negativo, advierte antes de confirmar: "Poppins debe cobrar RD$ X a la empresa.";
  - el diálogo dice que no se liquida ningún pago, que los ajustes quedan liquidados y ya no se pueden anular, y que un saldo negativo se cobra fuera del sistema;
  - envía `{ idsEmpresa }` sin `idsPago`, y sin motivo (la ruta no lo pide);
  - el resultado sale bajo los filtros: "Liquidación de ajustes registrada: N ajustes", los totales del servidor y los ajustes incluidos.
- **"Liquidar seleccionados"** ahora dice también que, si el total de una empresa sale negativo, la liquidación sigue y el saldo se cobra fuera del sistema.

### Pruebas

- **PW-87** (`ajustesAdmin.test.tsx`, 3 casos, por `validarContrato`):
  - lee los pendientes de todas las empresas (sin `idEmpresa`), no envía nada sin escoger empresa, advierte solo a la que queda en negativo, envía exactamente `{ idsEmpresa: [...] }` y muestra el resultado del servidor;
  - un 404 `company_not_found` se muestra y no deja ninguna liquidación en pantalla;
  - sin ajustes por liquidar, el diálogo lo dice.
- `operaciones.test.ts`: la liquidación con `idsPago` y la de `idsEmpresa` envían cada una su cuerpo exacto.

### Consultas para Randy

1. **Un abono sin pagos:** "Liquidar solo ajustes" liquida el abono, pero no hay ninguna ruta que registre el pago real a la empresa. ¿Se paga fuera del sistema, como el saldo negativo?
2. **Confirmación extra:** la advertencia del saldo negativo no bloquea. Si Randy prefiere que pida una confirmación extra cuando el total sale negativo, es un cambio pequeño; hoy solo advierte.

## Y8 — Prueba de humo y entrega

PR aparte, rama `feature/web-5-y8-prueba-de-humo`, apilada sobre `feature/web-5-liquidar-solo-ajustes` (el cierre de Y7): si ese PR entra primero a `main`, este queda limpio. Usa el contrato de `207c706` (G9), que es el publicado.

### Lo que NO se pudo hacer, y por qué

**El recorrido con sesión de cada perfil contra la API publicada no se hizo.** En este entorno no hay cuentas de demostración:

- la lista de credenciales la entrega Randy por un canal seguro y no está en ningún repositorio (`client-guide.md`, "Cuentas de demostración");
- los administradores de demostración no traen el segundo factor: cada uno registra su TOTP al entrar y eleva la sesión (`aal2`), y todo `/admin` lo exige;
- no hay superadmin de demostración; el superadmin es la cuenta real de Randy.

Sin eso, no hay forma de que yo abra una sesión de administrador. No intenté otra vía (no usé claves de servicio ni toqué la base): no corresponde. Lo que sigue es lo que sí se comprobó.

### Contra la API publicada, sin sesión

- `npm run probar-api` contra el backend publicado: 5 de 5 en OK (URL válida, `GET /salud`, `GET /salud/listo`, `GET /catalogo/categorias` con 3 categorías y `GET /yo` sin token con 401 y el error del contrato). No se pasó `--origen`, así que no se probó CORS.
- **Las 111 operaciones `/admin` del contrato existen en lo publicado.** Se llamó a cada una sin token (con ids de relleno y cuerpo vacío): las 111 respondieron 401, ninguna 404. Quedan incluidas las de G5 a G9 (`/admin/ajustes`, `/admin/liquidaciones`, `/admin/sectores`, `/admin/notificaciones`, `/admin/tickets`, `/admin/incidencias`, etc.). Sin sesión no se pudo ver nada más de ellas.

### Perfiles (PW-88, antes PW-67)

`src/tests/perfilesAdmin.test.tsx`: 48 casos, 4 perfiles × 12 pantallas reales dentro del `AdminLayout`. Cada fila del Anexo A es una pantalla: "Todo" muestra sus botones de escritura, "Ver" muestra la pantalla sin ellos y no manda ninguna escritura, y "—" muestra "Acceso restringido" sin pedir nada a `/admin`.

- Las capacidades de cada nivel son la respuesta simulada de `GET /yo`. Comprobé que son **idénticas** a `ADMIN_CAPABILITIES` del backend en `207c706` para los cuatro niveles (superadmin, operaciones, soporte y finanzas: ni falta ni sobra ninguna).
- Lo que se ve por perfil (lo que debe ver quien haga el recorrido en vivo):

| Pantalla | Superadmin | Operaciones | Soporte | Finanzas |
|---|---|---|---|---|
| Usuarios (hogares) | "+ Nuevo hogar" | "+ Nuevo hogar" | solo ve | no entra |
| Administradores (en Usuarios) | "+ Nuevo administrador" | solo ve la lista | solo ve la lista | no entra |
| Empresas | "+ Nueva empresa" | "+ Nueva empresa" | solo ve | solo ve (sin pestaña "Personal") |
| Verificaciones | entra | entra | no entra | no entra |
| Servicios y sectores | "+ Nuevo sector" | "+ Nuevo sector" | no entra | no entra |
| Reservas | entra | entra | solo ve | solo ve |
| Soporte (tickets, avisos) | "+ Nuevo ticket", "Enviar aviso" | "+ Nuevo ticket", "Enviar aviso" | "+ Nuevo ticket", "Enviar aviso" | no entra |
| Pagos y finanzas | pestaña "Ajustes", liquidar | solo ve los pagos | solo ve los pagos | pestaña "Ajustes", liquidar |
| Ajustes | "+ Nuevo ajuste", "Liquidar solo ajustes" | no | no | "+ Nuevo ajuste", "Liquidar solo ajustes" |
| Reportes | ve | ve | ve | ve |
| Configuración | "Guardar configuración" | solo lectura | solo lectura | solo lectura |
| Auditoría (bitácora) | entra | no entra | no entra | no entra |

- Las acciones de detalle (cancelar una reserva, reprogramar, moderar, certificar…) ya tienen su prueba por perfil en PW-39 y en las pruebas de cada bloque (PW-72, PW-78 a PW-87); esta prueba cubre las pantallas y los botones de entrada.

### Dónde el Anexo A y el backend no coinciden

La prueba no lo esconde: `DESVIACIONES` dice lo que hace hoy el portal, que sigue a `GET /yo`. Son tres, y las tres son consultas para Randy.

### Números

- tsc: 0 errores;
- lint: 0 errores y 2 avisos (los de `Lista.tsx`, de antes);
- pruebas: 27 archivos y 282 pruebas;
- `npm run build` compila. El aviso de un bundle de más de 500 kB ya estaba antes.

### Consultas para Randy

1. **Sectores y catálogo (Anexo A: soporte y finanzas "Ver").** El backend lee sectores con `manage_sectors` y el catálogo con `manage_catalog`, y ninguna la tienen soporte ni finanzas. El portal no les muestra "Servicios". Si deben verlo, hace falta una capacidad de lectura en el backend (por ejemplo `view_catalog`); si no, el Anexo A se corrige a "—".
2. **Configuración (Anexo A: solo superadmin).** `view_settings` la tienen los cuatro niveles, así que operaciones, soporte y finanzas ven la configuración en solo lectura. ¿Se deja así o `view_settings` pasa a solo superadmin?
3. **Administradores (Anexo A: solo superadmin).** `GET /admin/cuentas` pide `view_accounts` sin importar el `rol`, así que operaciones y soporte listan a los administradores desde el filtro "Administradores" de Usuarios. Crear administradores y cambiar su nivel sí es solo de superadmin. ¿Se deja la lista visible o se restringe `rol=administrador` a superadmin?
4. **El recorrido en vivo.** Para hacerlo faltan las credenciales de las cuentas de demostración y el segundo factor de los administradores (no hay superadmin de demostración). ¿Quién lo hace, o cómo se me entregan sin ponerlas en el repositorio? Con eso se completa la tabla de arriba, perfil por perfil, y se prueban las acciones de dinero y los avisos solo con cuentas y registros de prueba.
