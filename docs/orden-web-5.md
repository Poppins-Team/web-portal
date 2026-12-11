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
