# M06 — Personal y usuarios del portal (empresa)

Rama `ui/poppins-personal`, creada el 18-dic-2026 desde `dev` (`eb5156d`, que ya trae M00 a M04; M05 está en su propia rama y no entra aquí). Rehace el personal y los usuarios del portal de la empresa con el diseño del HTML aprobado (`M06_REFERENCIA_VISUAL.html`: V01 a V12 y paneles P01 a P04). No toca el backend ni el contrato.

## Qué trae

- **M06-V01 · `/empresa/personal`** (`StaffListView`): encabezado con «Agregar personal» (oculto con la empresa suspendida), cuatro mosaicos (Personal registrado, Aprobadas, En revisión, Disponibles para asignar), búsqueda por nombre, correo o zona, chips de verificación con su cuenta y selector de disponibilidad. Todo vive en la URL (`q`, `estado`, `disp`). La API entrega la lista completa, así que se filtra en el navegador. La zona se muestra con su provincia (`GET /empresa/zonas`).
- **M06-V02 · `/empresa/usuarios`** (`UsuariosPortalView`): responsables con búsqueda y chips Activos / Invitados / Suspendidos (URL `q`, `estado`).
- **M06-P01 · «Invitar responsable»**: panel lateral con nombres, apellidos, correo, contraseña inicial y la casilla de política (obligatoria; ver «Diferencias conocidas»). Envía la versión vigente solo con la casilla marcada.
- **M06-V03 a V07, V09 a V11 · `/empresa/personal/:id?tab=`** (`PersonalPerfilPage`): encabezado con foto o iniciales, estado y cinco números (las reservas asignadas y la próxima salen de las reservas vivas reales de la API), fila de acciones y cinco pestañas: Información general, Horario, Reservas (con total real), Verificación y Acceso y cuenta. La pestaña Reservas filtra y pagina en la API (`idPersonal`, `estado`, `q`, `pagina`).
- **M06-P02 · «Cambiar foto»**, **M06-P03 · «Suspender / Reactivar»** y **M06-P04 · «Eliminar»**. Con reservas vivas, «Suspender» las lista y lleva a la pestaña Reservas sin llamar a la API; si la API responde 409 `staff_has_assignments` (también al eliminar), se muestra la lista que ella entrega (DEC-05).
- **M06-V08 y V12 · `/empresa/personal/nuevo` y `/:id/editar`** (`PersonalFormPage`): una sola página para el alta (con acceso a la app y documentos) y la edición (con disponibilidad y foto). «Guardar cambios» se activa al cambiar algo y, con cambios sin guardar, salir (menú, «Cancelar», atrás) pide confirmación; al cerrar la pestaña, el aviso del navegador.
- Rutas nuevas en `routes.tsx`: `personal/nuevo` (antes de `:id`), `personal/:id` y `personal/:id/editar`.

### Cambios en piezas compartidas
- `ConfirmDialog`: `description` acepta `ReactNode` (la parte en negrita «Tiene N reservas asignadas.»).
- `Resaltado`: con búsqueda vacía ya no pinta un `<mark>` vacío (dejaba una raya fina antes del texto en las listas).
- Hook nuevo `useEncabezadoPropio`: la ficha y el formulario no llevan `PageHead`, pero tampoco deben mostrar el título transitorio del portal.

### Backoffice
`GestionEmpresa` (alcance de M08) incrusta la lista de personal y la de responsables. Para no romperlo, las pantallas de paneles de Y4/Y5 se conservan sin cambios como `PersonalEmbebido` y `UsuariosEmbebido`, y `StaffListView` / `UsuariosPortalView` eligen una u otra según el contexto (`useEnBackoffice`). `FichaPersonal` queda solo para el backoffice. M08 podrá borrarlos.

## Contrato y línea base

Sin cambios de contrato. Línea base antes de empezar: tsc 0 errores; lint 0 errores y 2 avisos (`Lista.tsx`, de antes); 45 archivos y 696 pruebas; build correcto.

## Pruebas y números

| | Antes | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos |
| `npm test` | 45 archivos, 696 pruebas | 46 archivos, 724 pruebas |
| `npm run build` | correcto | correcto |

`personal.test.tsx` se reescribió para la ficha en página (antes PW-45, PW-46 y DEC-05 sobre el panel): encabezado y pestañas, reservas con filtros, foto, reenvío de documentos, acceso, suspender, reactivar, eliminar con 409 y usuarios del portal. `personalListaYFormulario.test.tsx` es nuevo: lista (conteos, filtros en la URL, solo lectura, error) y los dos formularios, con un router de datos para probar el bloqueo de salida. PW-30 de `vistas.test.tsx` cambió su afirmación del botón. Las pruebas nuevas se nombran `M06-Vnn` y no `PW-nn`, para no chocar con PW-89 y PW-90 de M05. `personalAdmin.test.tsx` (backoffice) pasa sin cambios.

## Verificación visual

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) en [`docs/m06-comparacion/`](m06-comparacion/), a 1440 y 390 px, con un servidor local de datos válidos al contrato y Edge en modo headless (cerrado al terminar): V01 a V12 y P01 a P04. Consola sin errores ni advertencias. No se hizo con la API real.

- Las diferencias de píxeles (0,3 % a 7 %) son de renderizado de texto; estructura, textos, iconos y espaciados coinciden. Durante la comparación se corrigieron: el título transitorio del portal sobre la ficha, la raya de `Resaltado`, el horario en dos columnas (`#sched`), el espacio sobrante en los diálogos sin lista, y la fila Nombres/Apellidos y la nota del panel de invitar.
- **V06:** el fragmento muestra 5 filas aunque dice «7 reservas»; el portal muestra las 7 de los datos de prueba.
- **P03 y P04 a 390 px:** el diálogo mide 358 px y el del fragmento 338 px (margen del `ConfirmDialog` compartido, ya aceptado en M04); no se tocó.
- La ficha usa la fecha de hoy para decidir cuál es la «próxima reserva»; la comparación fijó el reloj en el 14-dic-2026 para coincidir con el prototipo.

## Diferencias conocidas respecto al HTML

- **M06-P01 · casilla de política al invitar (diferencia aprobada por Randy, se aparta del HTML):** el HTML no tiene casilla en «Invitar responsable». El portal la mantiene, obligatoria, con el texto «Confirmo que el responsable invitado conoce y acepta la política de privacidad vigente» (estilo `.ck` del sistema). Sin marcarla, el panel marca el error («Revisa los campos marcados.») y no llama a la API; solo marcada se envía `versionPolitica` (la vigente, `versionPoliticaVigente`). Prueba: `M06-P01: la casilla de política es obligatoria y solo marcada se envía versionPolitica` en `personal.test.tsx`; la prueba general del panel también marca la casilla.
- «Personal de limpieza» es texto fijo (la API no entrega cargo).
- El encabezado dice «1 bloques a la semana» con un solo bloque, igual que el HTML.
- La foto del encabezado y de la ficha usa la foto real si la hay (el HTML solo muestra iniciales); con foto, el título del bloque dice «Foto actual».
- Textos propios, porque el HTML no los trae: «No hay cambios que guardar.», el vacío «Aún no hay personal registrado» y el aviso si los datos se guardan pero la foto no se pudo subir.
- Con la empresa suspendida (solo lectura): sin «Agregar personal», sin acciones de escritura y sin la pestaña «Acceso y cuenta»; el formulario redirige a la ficha.
- La foto elegida en «Editar ficha» se sube al guardar, después del `PATCH`.

## Consultas para Randy

1. **Política de privacidad (resuelta, 18-dic-2026):** el HTML quita la casilla al invitar a un responsable. Decisión de Randy: se mantiene, obligatoria y con el texto «Confirmo que el responsable invitado conoce y acepta la política de privacidad vigente»; solo marcada se envía `versionPolitica`. Registrada como diferencia aprobada.
2. **Reservas asignadas (resuelta, 18-dic-2026):** cuenta las reservas confirmadas, en camino y en ejecución (las mismas que impiden suspender o eliminar); las agendadas no cuentan. Aprobado por Randy, igual que la reescritura de las pruebas y los nombres `M06-Vnn`.
3. **Backoffice (informativa):** `PersonalEmbebido` y `UsuariosEmbebido` quedan hasta que M08 rediseñe `GestionEmpresa`.
4. **A06 de la matriz** también nombra `PUT /empresa/perfil/logo` y las rutas `/admin/...`; aquí solo se cubre la foto del personal del portal.

## Brecha de cobertura

El contrato no ofrece un total de reservas por persona ni un filtro de «reservas vivas»; el encabezado hace tres consultas (una por estado, hasta 50 cada una) y el total de la pestaña otra con `limite=1`. Si una persona tuviera más de 50 reservas vivas en un mismo estado, el número del encabezado se quedaría en 50 por estado.

## Estado de M05

M05 (Servicios y catálogo) está nítida: cerrada al 100 % el 18-dic-2026, con la prueba de humo con la API real aprobada sin observaciones, sus filas `M05-*` de la matriz en «Implementado y verificado» y su documentación en `docs/pr-m05-servicios.md` (rama `ui/poppins-servicios`, commit local `6334e08`). Esta rama no la incluye; no se tocó.

## Prueba de humo

**Aprobada** por Randy el 18-dic-2026, con la API real y sesión de empresa (sección 1.1, puntos 6 y 7 de `docs/prueba-de-humo.md`, incluida la casilla de política al invitar), sin observaciones. La de M05 se aprobó en la misma fecha. Las 28 filas `M06-*` de la matriz pasan a «Implementado y verificado».
