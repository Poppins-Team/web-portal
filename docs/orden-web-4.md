# ORDEN-ALAN-WEB-4 — Registro de entrega

Rama de trabajo: `feature/parte2` (partió de `main` en `f8c9c26`). Un commit por bloque; cada sección es la descripción del PR de su bloque.

## X0 — Diagnóstico y contrato

### Contrato
- `contrato/openapi.yaml`: backend `main` @ `30fce9d` (6-dic-2026). Idéntico al de `6f8dcdb` que ya estaba copiado.
- `contrato/client-guide.md`: actualizado a `30fce9d` (ya no lista `POST /personal/documentos`).
- `npm run contrato:tipos`: sin cambios en `src/lib/api/esquema.d.ts` (solo fin de línea).

### Línea base (antes de tocar código)
| Comprobación | Resultado |
|---|---|
| `tsc -b` | 0 errores |
| `npm run lint` | 0 errores, 2 avisos (`react-refresh/only-export-components` en `Lista.tsx`) |
| `npm test` | 10 archivos, 83 pruebas, todas pasan |

### Partes de la ORDEN-CC-BACKEND-2 publicadas (PR #26 → `dev`, PR #30 → `main`)
| Parte | Estado | Lo que usa esta orden |
|---|---|---|
| B1 Pruebas fuera de producción | Publicada | — |
| B2 Catálogo (código, estado, orden, ofertas `activo`, nombres congelados, `solicitud_categoria`) | Publicada | X6 |
| B3.1–B3.2 Permisos y `capacidades` en `GET /yo` | Publicada | X1 |
| B3.3–B3.4 Filtros, `q`, orden y bitácora por entidad | Publicada | X2 |
| B4 Reasignación, suspensiones, `requiereRevision` | Publicada | X7 |
| B5.2 Foto del personal | Publicada | X5 |
| B5.7 Cuenta bancaria enmascarada | Publicada (ya aplicada en el PR #13) | X4 |
| B5.11 Política versionada (`consent_required`) | Publicada | X3 |
| B5.13 Retiro de `POST /personal/documentos` | Publicada (el portal no la usaba) | — |
| B5.14 Filtros de `GET /empresa/reservas` | Publicada | X8 |

Ningún checkpoint queda esperando al backend.

### Decisiones aprobadas por Randy (5-dic-2026)
DEC-01, DEC-02, DEC-03, DEC-04, DEC-05, DEC-06, DEC-09, DEC-10, DEC-11, DEC-15, DEC-17, D-1 y D-2 de la orden, todas aprobadas.

### Alcance añadido por Randy a esta orden
- Verificación visual PW-20 a 390 px y 1280 px, con capturas.
- Reducción de peticiones en paralelo en el dashboard de administración.

## X1 — Permisos desde la API (WEB-008, TRANS-004)

- El portal guarda `capacidades` de `GET /yo` en la sesión del administrador (`AdminUser.capacidades`).
- `src/features/admin/capacidades.ts` solo dice qué capacidad pide cada sección (la misma que exige su `GET` en el backend) y cómo se llama cada una para la persona. No hay tabla nivel → permisos.
- Menú y rutas: una sección sin su capacidad no aparece en el menú; si se entra por URL se muestra "Acceso restringido" y la pantalla no se monta (no llama a la API).
- Botones: cancelar reserva (`manage_bookings`), certificar (`certify_companies`), comisión, reembolsos y liquidaciones (`finance_operations`), catálogo (`manage_catalog`), tickets y reseñas (`support_operations`), cuentas (`manage_accounts`), administradores (`manage_admins`), guardar configuración (`edit_settings`).
- Se borró `src/features/admin/permissions.ts`. La tabla de permisos de Configuración se cambió por "Lo que puede hacer tu nivel", leída de `GET /yo`.
- Cambios visibles por la matriz nueva del backend: soporte ve ahora Usuarios, Empresas, Pagos, Reportes y Configuración en solo lectura; finanzas ve Configuración en solo lectura. Pagos sin `finance_operations` solo muestra la lista (sin pestañas de conciliación ni pendientes, que no se piden).
- Pruebas: PW-36 (`permisos.test.tsx`, 7 casos) y PW-16 reescrita sobre las capacidades.

## Dashboard del administrador: menos peticiones en paralelo (pedido por Randy)

- Antes: 13 peticiones a la vez en cada carga (7 a `GET /admin/reservas`, una por estado, y 6 indicadores), sin mirar el nivel.
- Ahora:
  - Las reservas por estado salen de un solo `GET /admin/reportes/reservas` de los últimos 12 meses. El gráfico lo dice en su título.
  - El total de reservas sigue siendo el `total` de `GET /admin/reservas?limite=1`.
  - Solo se piden los indicadores que permiten las capacidades de `GET /yo`.
  - Como mucho 3 peticiones a la vez (`src/utils/enTandas.ts`).
- Resultado: superadmin hace 8 peticiones (antes 13), finanzas 4 y soporte 7, nunca más de 3 a la vez.
- Pruebas en `vistas.test.tsx`: superadmin hace 8 peticiones con una sola a `/admin/reservas`; finanzas solo pide lo suyo; el tope de 3 en vuelo; tarjeta con error.

## X2 — Filtros, búsqueda, orden y detalle lateral (WEB-005, WEB-007, WEB-011)

- Todas las listas del backoffice (cuentas, empresas, verificaciones, reservas, pagos, tickets, reseñas y bitácora) leen sus filtros, la búsqueda `q` (o `codigo`), `orden`, `direccion` y la página desde la URL y los envían tal cual a la API. Nada se filtra en el navegador.
- `armarConsulta` (`src/features/admin/services.ts`) quita los valores vacíos y convierte las fechas: `desde` es el inicio del día y `hasta` el inicio del día siguiente (el backend incluye `desde` y excluye `hasta`).
- Componentes nuevos en `src/features/admin/components/Filtros.tsx`: búsqueda con espera de 300 ms y mínimo 2 caracteres, selector de orden, rango de fechas, select de filtro y chips de filtros activos (por ejemplo, "Empresa: …" al llegar desde otra pantalla).
- Cambiar un filtro o el orden vuelve a la página 1; abrir o cerrar un detalle no la cambia.
- Detalle en un panel lateral (`PanelDetalle`) que se abre con `?id=` en la URL, así el enlace se puede compartir. Ya no se elige la primera fila sola.
- Cada detalle tiene un espacio de acciones (`EspacioAcciones`): si el nivel no tiene ninguna, dice "Tu nivel de acceso solo permite consultar este registro.".
- Historial de cambios de la bitácora en cada detalle (`HistorialBitacora`), filtrado por `entidad` e `idEntidad`. Solo superadmin tiene `view_audit_log`; los demás niveles ven un aviso y no se pide la bitácora.
- Enlaces entre pantallas: empresa → sus reservas; reserva → empresa, cliente y personal; cuenta → sus reservas; ticket → la reserva; verificación de empresa → la empresa.
- Reseñas reportadas: la lista y el detalle muestran el motivo del reporte y la fecha (BE-008).
- Se prepararon el tipo y el repositorio de incidencias (`GET /admin/incidencias`, `PATCH /admin/incidencias/{id}`) para X3.
- Límites del contrato:
  - Las reseñas no tienen `GET` de detalle; el panel usa la fila de la página actual.
  - El filtro por categoría de reservas usa `GET /catalogo/categorias`, que solo lista las activas.
- Pruebas: PW-37 (9 casos), PW-38 (3) y PW-39 (2) en `backoffice.test.tsx`, más el caso de fechas y orden en `operaciones.test.ts`.

## X3 — Incidencias, avisos y "Mi cuenta" (WEB-014, WEB-015, WEB-016, TRANS-011, TRANS-013)

- **Incidencias en Soporte.** Pestaña "Incidencias del personal" en `/admin/soporte?vista=incidencias`:
  - `GET /admin/incidencias` con estado, tipo, empresa, fechas y dirección en la URL; nada se filtra en el navegador.
  - El cambio de estado va por `PATCH /admin/incidencias/{id}`: abierta → en revisión → resuelta, y se puede reabrir.
  - El panel lateral trae el historial de la bitácora (entidad `incidencia`) y el enlace a la reserva.
  - La API no tiene un detalle de incidencia: el panel usa la fila de la página actual.
- **Avisos en los dos portales** (`src/features/cuenta-portal/`):
  - La campana del encabezado muestra el `sinLeer` real de `GET /notificaciones` (página de 1 elemento). Se actualiza cada 60 s y al volver a la pestaña.
  - La bandeja (`/empresa/avisos`, `/admin/avisos`) es paginada, con "Marcar como leído" (`PATCH /notificaciones/{id}/leida`) y "Marcar todos como leídos" (`POST /notificaciones/leer-todas`).
  - "Abrir" marca el aviso como leído y lleva a la sección de su tipo. En el backoffice solo aparece si el nivel puede entrar a esa sección.
- **Mi cuenta en los dos portales** (`/empresa/cuenta`, `/admin/cuenta`):
  - Nombres y apellidos con `PATCH /yo`, y el teléfono solo para el responsable (el backend no lo acepta del administrador).
  - Correo con `PATCH /yo/credenciales`.
  - Contraseña con la misma regla del backend: 8 caracteres o más, con letras y números. Al cambiarla, el backend cierra todas las sesiones, también la actual, así que el portal sale y pide entrar con la nueva.
  - "Cerrar sesión en otros dispositivos" pide confirmación y envía `POST /yo/cerrar-sesiones` con `alcance: 'otras'`.
- **Política nueva.**
  - Si `GET /yo` trae `versionPoliticaAceptada` anterior a `versionPoliticaVigente` (misma comparación que el backend), el portal muestra la pantalla de aceptación y no monta nada más, ni hace peticiones.
  - Al aceptar, envía `POST /yo/consentimiento` y vuelve a leer `GET /yo`.
  - Sin versión aceptada no se bloquea, igual que el backend.
  - El backend no envía las versiones a los administradores; si llegan, el backoffice aplica la misma pantalla.
- Durante las pruebas se corrigió un fallo: con la política pendiente, el portal de empresa pedía la agenda antes de aceptar.
- **Límites del contrato** (para Randy o el backend):
  - `GET /notificaciones` no trae el id de la reserva o del ticket, así que un aviso abre la sección y no el registro. Hace falta `idReserva`/`idTicket` en la respuesta.
  - No hay una URL pública con el texto de la política para enlazarla desde la pantalla de aceptación.
- **Pruebas:**
  - PW-40, PW-41 y PW-42 en `cuenta.test.tsx`, más el caso de incidencias.
  - Las 7 operaciones nuevas de `/yo` y `/notificaciones` en `operaciones.test.ts` (cobertura de rutas completa).

## X4 — Perfil y verificación de la empresa (WEB-009, TRANS-010)

- **Perfil.**
  - Datos legales de solo lectura: razón social, RNC, correo empresarial, dirección fiscal, estado y comisión.
  - Datos editables: nombre comercial, descripción, teléfono, banco y cuenta. La cuenta se muestra enmascarada y se escribe completa para cambiarla (DEC-11).
- **Logo.** `PUT /empresa/perfil/logo` con el campo `logo`. Solo acepta JPG o PNG de hasta 5 MB; el portal lo comprueba antes de enviarlo. El encabezado muestra el logo, o las iniciales si no hay.
- **Zonas** (`ZonasEmpresa.tsx`):
  - Lista con el personal asignado; alta (`POST`), edición en línea (`PATCH`, que envía solo lo que cambió) y borrado con confirmación (`DELETE`).
  - El 409 `zone_has_staff` se muestra dentro del diálogo y la zona sigue en la lista.
- **Verificación** (`VerificacionEmpresa.tsx`), visible con la empresa pendiente:
  - Lee `GET /empresa/verificacion`: historial de envíos con estado, documentos, observaciones y fecha de la decisión.
  - Si el último envío fue rechazado, muestra las observaciones y el formulario para reenviar los tres documentos (`POST /empresa/verificacion/documentos`, con los campos `rnc`, `poliza` y `representante_legal` y clave de idempotencia).
  - Si el último envío está en revisión, deja reemplazar los documentos a propósito.
- **Corrección.** Con la empresa pendiente, el backend solo deja leer el perfil y gestionar la verificación (D-30), pero la pantalla pedía también `GET /empresa/zonas` y caía en error. Ahora:
  - con la empresa pendiente no se piden las zonas;
  - el perfil queda en solo lectura;
  - un aviso explica que la edición, el logo y las zonas se habilitan al certificarse.
- **Pruebas:**
  - PW-43 y PW-44 en `perfilEmpresa.test.tsx`.
  - Las 6 operaciones nuevas en `operaciones.test.ts`: logo, zonas (crear, editar y borrar) y verificación (leer y reenviar).

## X5 — Personal y responsables (WEB-010 resto, TRANS-012, MOB-003)

- **Ficha del personal** (`FichaPersonal.tsx`, en el panel lateral de Personal):
  - Foto con `PUT /empresa/personal/{id}/foto` (campo `foto`, JPG o PNG); la lista también la muestra.
  - Datos de trabajo con `PATCH /empresa/personal/{id}`: nombres, apellidos, zona, disponibilidad, servicios y horario. Solo se envía lo que cambió.
  - Acceso a la app con `PATCH …/credenciales`: correo y contraseña, con la regla de letras y números.
  - Verificación: historial de envíos y observaciones del último rechazo. Mientras no esté aprobada, reenvío de `cedula` y `antecedentes_penales` (`POST …/documentos`).
  - Cuenta: suspender, reactivar y eliminar.
- **Suspender, reactivar y eliminar** pasan por un diálogo de confirmación que explica el efecto (`DialogoCuentaPersonal.tsx`). El botón de la lista usa el mismo diálogo.
  - DEC-05: si la API responde 409 `staff_has_assignments`, el diálogo muestra las reservas de `detalles.reservas` (código, estado y fecha) con un enlace a Reservas. La empresa no puede forzar; eso queda para el backoffice en X7.
  - Al eliminar, el aviso dice si la cuenta se borró o se anonimizó (`resultado`).
- **Usuarios del portal** (`/empresa/usuarios`, en el menú):
  - Lista de responsables (`GET /empresa/responsables`) con estado (invitado, activo o suspendido) y fechas.
  - Invitación con `POST /empresa/responsables`: contraseña inicial con la regla, confirmación de la política y `versionPolitica` = la vigente de `GET /yo` (o la del portal si no llega).
- **Accesibilidad:** el diálogo de confirmación ahora tiene como nombre su título (`aria-label`).
- **Pruebas:**
  - PW-45 y PW-46 en `personal.test.tsx`, más el caso DEC-05 de eliminar con reservas asignadas.
  - Las 7 operaciones nuevas en `operaciones.test.ts`.
  - La API falsa de pruebas ahora puede devolver `error.detalles`.

## X6 — Catálogo y servicios (WEB-012, TRANS-005)

- **Catálogo del backoffice** (`/admin/servicios`):
  - El código es obligatorio al crear (`^[a-z0-9_]{2,40}# ORDEN-ALAN-WEB-4 — Registro de entrega

Rama de trabajo: `feature/parte2` (partió de `main` en `f8c9c26`). Un commit por bloque; cada sección es la descripción del PR de su bloque.

## X0 — Diagnóstico y contrato

### Contrato
- `contrato/openapi.yaml`: backend `main` @ `30fce9d` (6-dic-2026). Idéntico al de `6f8dcdb` que ya estaba copiado.
- `contrato/client-guide.md`: actualizado a `30fce9d` (ya no lista `POST /personal/documentos`).
- `npm run contrato:tipos`: sin cambios en `src/lib/api/esquema.d.ts` (solo fin de línea).

### Línea base (antes de tocar código)
| Comprobación | Resultado |
|---|---|
| `tsc -b` | 0 errores |
| `npm run lint` | 0 errores, 2 avisos (`react-refresh/only-export-components` en `Lista.tsx`) |
| `npm test` | 10 archivos, 83 pruebas, todas pasan |

### Partes de la ORDEN-CC-BACKEND-2 publicadas (PR #26 → `dev`, PR #30 → `main`)
| Parte | Estado | Lo que usa esta orden |
|---|---|---|
| B1 Pruebas fuera de producción | Publicada | — |
| B2 Catálogo (código, estado, orden, ofertas `activo`, nombres congelados, `solicitud_categoria`) | Publicada | X6 |
| B3.1–B3.2 Permisos y `capacidades` en `GET /yo` | Publicada | X1 |
| B3.3–B3.4 Filtros, `q`, orden y bitácora por entidad | Publicada | X2 |
| B4 Reasignación, suspensiones, `requiereRevision` | Publicada | X7 |
| B5.2 Foto del personal | Publicada | X5 |
| B5.7 Cuenta bancaria enmascarada | Publicada (ya aplicada en el PR #13) | X4 |
| B5.11 Política versionada (`consent_required`) | Publicada | X3 |
| B5.13 Retiro de `POST /personal/documentos` | Publicada (el portal no la usaba) | — |
| B5.14 Filtros de `GET /empresa/reservas` | Publicada | X8 |

Ningún checkpoint queda esperando al backend.

### Decisiones aprobadas por Randy (5-dic-2026)
DEC-01, DEC-02, DEC-03, DEC-04, DEC-05, DEC-06, DEC-09, DEC-10, DEC-11, DEC-15, DEC-17, D-1 y D-2 de la orden, todas aprobadas.

### Alcance añadido por Randy a esta orden
- Verificación visual PW-20 a 390 px y 1280 px, con capturas.
- Reducción de peticiones en paralelo en el dashboard de administración.

## X1 — Permisos desde la API (WEB-008, TRANS-004)

- El portal guarda `capacidades` de `GET /yo` en la sesión del administrador (`AdminUser.capacidades`).
- `src/features/admin/capacidades.ts` solo dice qué capacidad pide cada sección (la misma que exige su `GET` en el backend) y cómo se llama cada una para la persona. No hay tabla nivel → permisos.
- Menú y rutas: una sección sin su capacidad no aparece en el menú; si se entra por URL se muestra "Acceso restringido" y la pantalla no se monta (no llama a la API).
- Botones: cancelar reserva (`manage_bookings`), certificar (`certify_companies`), comisión, reembolsos y liquidaciones (`finance_operations`), catálogo (`manage_catalog`), tickets y reseñas (`support_operations`), cuentas (`manage_accounts`), administradores (`manage_admins`), guardar configuración (`edit_settings`).
- Se borró `src/features/admin/permissions.ts`. La tabla de permisos de Configuración se cambió por "Lo que puede hacer tu nivel", leída de `GET /yo`.
- Cambios visibles por la matriz nueva del backend: soporte ve ahora Usuarios, Empresas, Pagos, Reportes y Configuración en solo lectura; finanzas ve Configuración en solo lectura. Pagos sin `finance_operations` solo muestra la lista (sin pestañas de conciliación ni pendientes, que no se piden).
- Pruebas: PW-36 (`permisos.test.tsx`, 7 casos) y PW-16 reescrita sobre las capacidades.

## Dashboard del administrador: menos peticiones en paralelo (pedido por Randy)

- Antes: 13 peticiones a la vez en cada carga (7 a `GET /admin/reservas`, una por estado, y 6 indicadores), sin mirar el nivel.
- Ahora:
  - Las reservas por estado salen de un solo `GET /admin/reportes/reservas` de los últimos 12 meses. El gráfico lo dice en su título.
  - El total de reservas sigue siendo el `total` de `GET /admin/reservas?limite=1`.
  - Solo se piden los indicadores que permiten las capacidades de `GET /yo`.
  - Como mucho 3 peticiones a la vez (`src/utils/enTandas.ts`).
- Resultado: superadmin hace 8 peticiones (antes 13), finanzas 4 y soporte 7, nunca más de 3 a la vez.
- Pruebas en `vistas.test.tsx`: superadmin hace 8 peticiones con una sola a `/admin/reservas`; finanzas solo pide lo suyo; el tope de 3 en vuelo; tarjeta con error.

## X2 — Filtros, búsqueda, orden y detalle lateral (WEB-005, WEB-007, WEB-011)

- Todas las listas del backoffice (cuentas, empresas, verificaciones, reservas, pagos, tickets, reseñas y bitácora) leen sus filtros, la búsqueda `q` (o `codigo`), `orden`, `direccion` y la página desde la URL y los envían tal cual a la API. Nada se filtra en el navegador.
- `armarConsulta` (`src/features/admin/services.ts`) quita los valores vacíos y convierte las fechas: `desde` es el inicio del día y `hasta` el inicio del día siguiente (el backend incluye `desde` y excluye `hasta`).
- Componentes nuevos en `src/features/admin/components/Filtros.tsx`: búsqueda con espera de 300 ms y mínimo 2 caracteres, selector de orden, rango de fechas, select de filtro y chips de filtros activos (por ejemplo, "Empresa: …" al llegar desde otra pantalla).
- Cambiar un filtro o el orden vuelve a la página 1; abrir o cerrar un detalle no la cambia.
- Detalle en un panel lateral (`PanelDetalle`) que se abre con `?id=` en la URL, así el enlace se puede compartir. Ya no se elige la primera fila sola.
- Cada detalle tiene un espacio de acciones (`EspacioAcciones`): si el nivel no tiene ninguna, dice "Tu nivel de acceso solo permite consultar este registro.".
- Historial de cambios de la bitácora en cada detalle (`HistorialBitacora`), filtrado por `entidad` e `idEntidad`. Solo superadmin tiene `view_audit_log`; los demás niveles ven un aviso y no se pide la bitácora.
- Enlaces entre pantallas: empresa → sus reservas; reserva → empresa, cliente y personal; cuenta → sus reservas; ticket → la reserva; verificación de empresa → la empresa.
- Reseñas reportadas: la lista y el detalle muestran el motivo del reporte y la fecha (BE-008).
- Se prepararon el tipo y el repositorio de incidencias (`GET /admin/incidencias`, `PATCH /admin/incidencias/{id}`) para X3.
- Límites del contrato:
  - Las reseñas no tienen `GET` de detalle; el panel usa la fila de la página actual.
  - El filtro por categoría de reservas usa `GET /catalogo/categorias`, que solo lista las activas.
- Pruebas: PW-37 (9 casos), PW-38 (3) y PW-39 (2) en `backoffice.test.tsx`, más el caso de fechas y orden en `operaciones.test.ts`.

## X3 — Incidencias, avisos y "Mi cuenta" (WEB-014, WEB-015, WEB-016, TRANS-011, TRANS-013)

- **Incidencias en Soporte.** Pestaña "Incidencias del personal" en `/admin/soporte?vista=incidencias`:
  - `GET /admin/incidencias` con estado, tipo, empresa, fechas y dirección en la URL; nada se filtra en el navegador.
  - El cambio de estado va por `PATCH /admin/incidencias/{id}`: abierta → en revisión → resuelta, y se puede reabrir.
  - El panel lateral trae el historial de la bitácora (entidad `incidencia`) y el enlace a la reserva.
  - La API no tiene un detalle de incidencia: el panel usa la fila de la página actual.
- **Avisos en los dos portales** (`src/features/cuenta-portal/`):
  - La campana del encabezado muestra el `sinLeer` real de `GET /notificaciones` (página de 1 elemento). Se actualiza cada 60 s y al volver a la pestaña.
  - La bandeja (`/empresa/avisos`, `/admin/avisos`) es paginada, con "Marcar como leído" (`PATCH /notificaciones/{id}/leida`) y "Marcar todos como leídos" (`POST /notificaciones/leer-todas`).
  - "Abrir" marca el aviso como leído y lleva a la sección de su tipo. En el backoffice solo aparece si el nivel puede entrar a esa sección.
- **Mi cuenta en los dos portales** (`/empresa/cuenta`, `/admin/cuenta`):
  - Nombres y apellidos con `PATCH /yo`, y el teléfono solo para el responsable (el backend no lo acepta del administrador).
  - Correo con `PATCH /yo/credenciales`.
  - Contraseña con la misma regla del backend: 8 caracteres o más, con letras y números. Al cambiarla, el backend cierra todas las sesiones, también la actual, así que el portal sale y pide entrar con la nueva.
  - "Cerrar sesión en otros dispositivos" pide confirmación y envía `POST /yo/cerrar-sesiones` con `alcance: 'otras'`.
- **Política nueva.**
  - Si `GET /yo` trae `versionPoliticaAceptada` anterior a `versionPoliticaVigente` (misma comparación que el backend), el portal muestra la pantalla de aceptación y no monta nada más, ni hace peticiones.
  - Al aceptar, envía `POST /yo/consentimiento` y vuelve a leer `GET /yo`.
  - Sin versión aceptada no se bloquea, igual que el backend.
  - El backend no envía las versiones a los administradores; si llegan, el backoffice aplica la misma pantalla.
- Durante las pruebas se corrigió un fallo: con la política pendiente, el portal de empresa pedía la agenda antes de aceptar.
- **Límites del contrato** (para Randy o el backend):
  - `GET /notificaciones` no trae el id de la reserva o del ticket, así que un aviso abre la sección y no el registro. Hace falta `idReserva`/`idTicket` en la respuesta.
  - No hay una URL pública con el texto de la política para enlazarla desde la pantalla de aceptación.
- **Pruebas:**
  - PW-40, PW-41 y PW-42 en `cuenta.test.tsx`, más el caso de incidencias.
  - Las 7 operaciones nuevas de `/yo` y `/notificaciones` en `operaciones.test.ts` (cobertura de rutas completa).

## X4 — Perfil y verificación de la empresa (WEB-009, TRANS-010)

- **Perfil.**
  - Datos legales de solo lectura: razón social, RNC, correo empresarial, dirección fiscal, estado y comisión.
  - Datos editables: nombre comercial, descripción, teléfono, banco y cuenta. La cuenta se muestra enmascarada y se escribe completa para cambiarla (DEC-11).
- **Logo.** `PUT /empresa/perfil/logo` con el campo `logo`. Solo acepta JPG o PNG de hasta 5 MB; el portal lo comprueba antes de enviarlo. El encabezado muestra el logo, o las iniciales si no hay.
- **Zonas** (`ZonasEmpresa.tsx`):
  - Lista con el personal asignado; alta (`POST`), edición en línea (`PATCH`, que envía solo lo que cambió) y borrado con confirmación (`DELETE`).
  - El 409 `zone_has_staff` se muestra dentro del diálogo y la zona sigue en la lista.
- **Verificación** (`VerificacionEmpresa.tsx`), visible con la empresa pendiente:
  - Lee `GET /empresa/verificacion`: historial de envíos con estado, documentos, observaciones y fecha de la decisión.
  - Si el último envío fue rechazado, muestra las observaciones y el formulario para reenviar los tres documentos (`POST /empresa/verificacion/documentos`, con los campos `rnc`, `poliza` y `representante_legal` y clave de idempotencia).
  - Si el último envío está en revisión, deja reemplazar los documentos a propósito.
- **Corrección.** Con la empresa pendiente, el backend solo deja leer el perfil y gestionar la verificación (D-30), pero la pantalla pedía también `GET /empresa/zonas` y caía en error. Ahora:
  - con la empresa pendiente no se piden las zonas;
  - el perfil queda en solo lectura;
  - un aviso explica que la edición, el logo y las zonas se habilitan al certificarse.
- **Pruebas:**
  - PW-43 y PW-44 en `perfilEmpresa.test.tsx`.
  - Las 6 operaciones nuevas en `operaciones.test.ts`: logo, zonas (crear, editar y borrar) y verificación (leer y reenviar).

## X5 — Personal y responsables (WEB-010 resto, TRANS-012, MOB-003)

- **Ficha del personal** (`FichaPersonal.tsx`, en el panel lateral de Personal):
  - Foto con `PUT /empresa/personal/{id}/foto` (campo `foto`, JPG o PNG); la lista también la muestra.
  - Datos de trabajo con `PATCH /empresa/personal/{id}`: nombres, apellidos, zona, disponibilidad, servicios y horario. Solo se envía lo que cambió.
  - Acceso a la app con `PATCH …/credenciales`: correo y contraseña, con la regla de letras y números.
  - Verificación: historial de envíos y observaciones del último rechazo. Mientras no esté aprobada, reenvío de `cedula` y `antecedentes_penales` (`POST …/documentos`).
  - Cuenta: suspender, reactivar y eliminar.
- **Suspender, reactivar y eliminar** pasan por un diálogo de confirmación que explica el efecto (`DialogoCuentaPersonal.tsx`). El botón de la lista usa el mismo diálogo.
  - DEC-05: si la API responde 409 `staff_has_assignments`, el diálogo muestra las reservas de `detalles.reservas` (código, estado y fecha) con un enlace a Reservas. La empresa no puede forzar; eso queda para el backoffice en X7.
  - Al eliminar, el aviso dice si la cuenta se borró o se anonimizó (`resultado`).
- **Usuarios del portal** (`/empresa/usuarios`, en el menú):
  - Lista de responsables (`GET /empresa/responsables`) con estado (invitado, activo o suspendido) y fechas.
  - Invitación con `POST /empresa/responsables`: contraseña inicial con la regla, confirmación de la política y `versionPolitica` = la vigente de `GET /yo` (o la del portal si no llega).
- **Accesibilidad:** el diálogo de confirmación ahora tiene como nombre su título (`aria-label`).
- **Pruebas:**
  - PW-45 y PW-46 en `personal.test.tsx`, más el caso DEC-05 de eliminar con reservas asignadas.
  - Las 7 operaciones nuevas en `operaciones.test.ts`.
  - La API falsa de pruebas ahora puede devolver `error.detalles`.

) y no se puede cambiar: al editar se muestra como texto y no viaja en el `PATCH`.
  - Estado Activa o Retirada. Al crear se elige; después, "Retirar" y "Reactivar" pasan por un diálogo que explica el efecto y envían solo `activa`.
  - `orden` (entero de 0 a 100000) al crear y al editar; la tabla lo muestra.
  - Filtro por estado en la URL (`?estado=activa|retirada`).
  - 409 `category_name_taken` y `category_code_taken` se muestran en el formulario, sobre el campo que corresponde.
  - Eliminar una categoría o un adicional pasa por un diálogo de confirmación (antes era `window.confirm`). Con 409 `in_use`, el aviso propone retirarla.
- **Servicios de la empresa** (`/empresa/servicios`):
  - Una oferta cuya categoría ya no está en `GET /catalogo/categorias` sale al final como "Retirada del catálogo": no se puede editar, pausar ni volver a ofrecer, solo dejar de ofrecer (el diálogo avisa que no se podrá volver a agregar).
  - Interruptor "Pausado" (`activo`) por oferta: envía solo `activo`.
  - Descripción propia por oferta (hasta 500 caracteres, el límite del backend). Si está vacía, se muestra la del catálogo.
  - Las pantallas del personal ya no ofrecen categorías retiradas como habilidad nueva.
- **Adicionales de la empresa** (`AdicionalesEmpresa.tsx`): los del catálogo con el precio y la pausa de la empresa. "Ofrecer" y "Editar precio" van por `PUT /empresa/servicios-adicionales/{id}`, la pausa por `PUT` con `activo` y "Quitar", con confirmación, por `DELETE`.
- **"Solicitar una categoría"**: formulario con el nombre y lo que incluye; abre un ticket `solicitud_categoria` (`POST /empresa/tickets`) y muestra su código.
- **Categoría congelada:** las reservas (empresa y backoffice) y el reporte por categoría ya usaban el nombre guardado en la reserva (`categoria`, `porCategoria[].clave`), no el del catálogo. El reporte ahora lo explica.
- **Límites del contrato** (para Randy o el backend):
  - `GET /admin/categorias` no tiene filtro por estado ni paginación: devuelve todas ordenadas por `orden`. El filtro se aplica sobre esa lista completa, así que el resultado es exacto. Si el catálogo crece, hace falta `?activa=` en la API.
  - `GET /admin/pagos` y `GET /empresa/pagos` no traen la categoría, así que pagos no la puede mostrar. Hace falta `categoria` en la respuesta.
  - El backend no impide hacer `PUT /empresa/servicios/{id}` sobre una categoría retirada; el portal lo evita, pero la regla debería estar también en la API.
- **Pruebas:**
  - PW-47 (4 casos), PW-48 (4) y PW-49 (3) en `catalogo.test.tsx`.
  - Las 3 operaciones nuevas de adicionales en `operaciones.test.ts`, más descripción, pausa, estado y orden.

## X7 — Ciclo de vida (WEB-013, TRANS-006, DEC-03 a DEC-06)

- **Reasignar (DEC-03).** La empresa puede reasignar mientras la reserva siga confirmada, haya confirmado o no la recepción el personal. Antes el portal esperaba la confirmación, y el backend ya no la pide. Si la API responde 409 (por ejemplo `reassignment_not_allowed` porque el personal ya salió), el detalle muestra "No se pudo reasignar:" con el motivo de la API y vuelve a leer la reserva. En camino o después, no se ofrece.
- **Suspender una empresa con reservas activas (DEC-04).** Con 409 `company_has_active_bookings`, la empresa no se suspende y se abre un diálogo con las reservas (código, estado y fecha) y dos opciones, sin ninguna marcada:
  - "Mantener": la empresa atiende lo ya reservado y no recibe nuevas.
  - "Cancelarlas y reembolsar": se cancelan las confirmadas y el hogar recibe su reembolso.
  Al confirmar, se vuelve a enviar con el mismo motivo y `politicaReservas`. Sin elegir, el diálogo lo pide y no envía nada.
- **Forzar en el backoffice (DEC-05).** Suspender o eliminar personal con reservas asignadas da 409 `staff_has_assignments`. Ahora se abre un diálogo con la lista, un enlace a sus reservas y "Forzar y suspender" (`forzar: true` en el cuerpo) o "Forzar y eliminar" (`?forzar=true`). El aviso explica que sus reservas confirmadas quedan marcadas para revisión.
  - `reservasDelConflicto` (de X5) ahora acepta los dos códigos; la lista va en `ReservasEnConflicto.tsx`.
- **Requieren revisión (DEC-06):**
  - Backoffice: tarjeta "Requieren revisión" en el dashboard (`total` de `GET /admin/reservas?requiereRevision=true&limite=1`) que lleva a Reservas filtradas; casilla "Requieren revisión" en Reservas (en la URL); marca "Revisar" en la fila con el motivo; aviso con el motivo en el detalle.
  - Empresa: la misma tarjeta en el panel (`GET /empresa/reservas?requiereRevision=true&limite=1`), la casilla en Reservas, la marca en la fila y el aviso en el detalle.
  - El dashboard del backoffice hace una consulta más: superadmin 9 (antes 8) y finanzas 5. Siguen como mucho 3 a la vez.
  - La grilla de indicadores pasa de 4 columnas fijas a `auto-fit`, para que la quinta tarjeta quepa en la misma fila. En móvil siguen las 2 columnas.
- **Pruebas:**
  - PW-50 (3 casos), PW-51 (3) y PW-52 (3) en `cicloDeVida.test.tsx`.
  - En `vistas.test.tsx` se actualizaron los conteos del dashboard.

## X8 — Landing, reservas de la empresa y entrega (WEB-017, WEB-006, D-6)

- **Landing:**
  - "Descargar para Android" lleva al APK piloto. El enlace se configura en `VITE_APK_ANDROID_URL` (Vercel; solo se acepta https; está en `.env.example`). Sin enlace, el botón avisa "El APK de Android estará disponible pronto" en vez de llevar a un enlace roto.
  - iOS dice "Próximamente" y no es un enlace. El encabezado dice "Android (piloto) · iOS próximamente".
  - Las tarifas de muestra (la comparación de empresas y el panel de la empresa) dicen "Precios de ejemplo"; el resto del contenido ilustrativo sigue como "Datos de ejemplo".
  - **Falta de Randy:** el enlace del APK.
- **Reservas de la empresa:**
  - búsqueda `q` (código o nombre del cliente; espera 300 ms y pide 2 caracteres) y filtros por servicio (`idCategoria`) y personal (`idPersonal`), además del estado y "Requieren revisión";
  - todo lo aplica la API, va en la URL y cambiar un filtro vuelve a la página 1; "Quitar filtros" los limpia;
  - los filtros quedan montados mientras carga la lista, así no se pierde lo que se está escribiendo;
  - las opciones salen de los servicios que la empresa ofrece (también los retirados, que pueden tener reservas) y de su personal.
- **Primeros pasos** (`PrimerosPasos.tsx`, en el panel de una empresa certificada que no está en solo lectura):
  - zonas, servicios activos con precio, personal aprobado (dice si hay personal esperando verificación) y cupos de los próximos 30 días (solo el `total`);
  - cada paso pendiente lleva a su sección y la tarjeta desaparece cuando todo está listo;
  - si la consulta falla, no se muestra, para no tapar el panel.
- **`docs/prueba-de-humo.md`** reescrita por rol y nivel:
  - empresa certificada, pendiente, suspendida, con política nueva, y cuenta que no es de empresa;
  - tabla de lo que ve y hace cada nivel del backoffice, sacada de la matriz de capacidades del backend;
  - los recorridos nuevos de esta orden y la landing.
- **Pruebas:**
  - PW-53 en `entrega.test.tsx` (filtros y primeros pasos, 5 casos) y en `landing.test.tsx` (descargas y enlace https, 2 casos, más "Precios de ejemplo").
  - Se ajustaron las pruebas que ahora ven las consultas de los filtros.
- `npm run build` compila. El aviso de un bundle de más de 500 kB ya estaba antes de esta orden.

## PW-20 — Revisión visual a 390 px y 1280 px

- **Cómo se hicieron las capturas:**
  - Se abrieron las pantallas reales del portal (`vite` en local) en Edge sin ventana, manejado por su protocolo de depuración. Así el ancho es exacto: con `--headless --screenshot` la ventana no baja de unos 500 px y la captura de 390 px salía recortada.
  - La sesión y las respuestas de la API se pusieron con datos de ejemplo validados contra el contrato (`validarContrato`), porque no hay backend publicado ni credenciales.
  - El arnés era temporal y no queda en el repositorio.
  - Cada captura es de la página completa. En ninguna el contenido es más ancho que la pantalla.
- **Capturas en `docs/capturas/pw-20/`:**

| Pantalla | 390 px | 1280 px |
|---|---|---|
| Entrada de la empresa | `empresa-login-390.png` | `empresa-login-1280.png` |
| Entrada del backoffice | `admin-login-390.png` | `admin-login-1280.png` |
| 2FA: código | `admin-2fa-390.png` | `admin-2fa-1280.png` |
| 2FA: alta del segundo factor (QR de muestra) | `admin-2fa-alta-390.png` | `admin-2fa-alta-1280.png` |
| Registro de empresa | `empresa-registro-390.png` | `empresa-registro-1280.png` |
| Configuración general (superadmin) | `admin-config-390.png` y `admin-config-menu-390.png` | `admin-config-1280.png` |
| Mi cuenta de la empresa | `empresa-cuenta-390.png` y `empresa-cuenta-menu-390.png` | `empresa-cuenta-1280.png` |

- **Corregido:** a 960 px o menos el menú lateral se escondía y nada lo abría. Los componentes `Header.tsx` y `Sidebar.tsx`, que tenían el botón, no se usan desde hace tiempo. En el teléfono no se podía navegar en ninguno de los dos portales, y en el de empresa tampoco cerrar sesión, que solo está en el menú.
  - Ahora la barra superior trae un botón "Abrir menú" (`BotonMenu.tsx`, con `aria-expanded` y `aria-controls`) que solo se ve en pantallas pequeñas.
  - El menú se cierra al navegar, con Escape o tocando el fondo (`useMenuMovil`).
  - La barra superior usa menos relleno en el teléfono.
  - Prueba: "PW-20 · Menú lateral en pantallas pequeñas" en `cuenta.test.tsx` (2 casos).
- **Quedan, sin corregir (detalles menores):**
  - Los campos de archivo del registro son los del navegador, así que su texto sale en el idioma del navegador ("Choose File" en el Edge de prueba). A 1280 px el nombre del archivo se recorta.
  - A 390 px la provincia de "Zonas de cobertura" se corta ("Distrito Naciona…").
  - "Código TOTP (6 dígitos)" en el 2FA y "SLA" en configuración son términos técnicos; quien los lee es el equipo de administración.

## Estado actual (10-dic-2026) — para continuar

- Hechos y con commit en `feature/parte2`: X0, X1, dashboard (menos peticiones), X2, X3, X4, X5, X6, X7, X8 y PW-20. No hay push ni PR: falta la autorización de Randy y gh no está instalado. Cada sección de este archivo sirve de descripción del PR.
- Pendiente: preguntar a Randy si se hace push y se abren los PR.
- Línea base tras PW-20: tsc 0 errores; lint 0 errores y 2 avisos (en `Lista.tsx`, de antes); 18 archivos y 156 pruebas; `npm run build` compila.
