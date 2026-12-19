# M09 — Verificaciones (administrador)

Rama `ui/poppins-verificaciones`, creada el 18-dic-2026 desde `origin/dev` (`fd2fc8c`, que ya trae M00 a M08, M11, M15 y M16). Rehace la lista de verificaciones y estrena la página de revisión con el diseño del HTML aprobado (`M09_REFERENCIA_VISUAL.html`: V01 a V03, paneles P01 a P04, acciones A01 a A04). Sin push ni PR: solo commits locales.

## Qué trae

**Lista — `/admin/verificaciones` (M09-V01)** (`AdminVerificationsPage.tsx`)

- Encabezado «Verificaciones», cuatro números (pendientes, empresas pendientes, aprobadas, rechazadas; cuentan todos los envíos, sin filtros) y la tarjeta de filtros: Buscar (`q`, espera de 300 ms), Tipo y «Enviada desde». «Más filtros» (A01) es el de la tarjeta compartida: solo se ve en el teléfono y despliega los campos.
- Chips Todas, Pendientes, Aprobadas y Rechazadas con el `total` real con los demás filtros. Estado, tipo, búsqueda, fecha y página van al servidor y quedan en la URL.
- Tabla: nombre con su avatar («Empresa» o «Personal»), empresa, **Documentos** (`N archivos`, de `documentos` del contrato: BE-003), estado, enviada, decidida y «Revisar» (pendientes) o «Ver». Toda la fila abre la revisión.
- Estados: esqueleto, vacío («No hay verificaciones con estos filtros») y error con «Reintentar». El pie «N verificaciones» solo sale con más de una página (el prototipo no lo trae).

**Revisión — `/admin/verificaciones/:id` (M09-V02 empresa y V03 personal, `RevisionVerificacionPage.tsx`)**

- «Volver a Verificaciones», encabezado (avatar, nombre, tipo, empresa, fecha de envío, pastilla de estado y cinco datos: tipo, empresa, estado de la empresa, documentos y decidida) y dos columnas: **Documentos enviados** y, a la derecha, **Decisión** e **Historial** (con «Ver empresa»).
- **«Ver» (A02, P01 a P04):** pide la URL firmada (`GET /admin/documentos/{tipo}/{id}/url`, `empresa` o `personal`; queda en la bitácora) y la muestra solo dentro del visor lateral; al cerrarlo no queda guardada. Sin `view_verification_documents` el botón no sale.
- **«Aprobar verificación» (A03):** certifica a la empresa (`POST /admin/empresas/{id}/certificar`) o aprueba al personal (`POST /admin/verificaciones/personal/{id}/aprobar`). Avisa «Aprobamos la verificación de …» y la pantalla pasa a mostrar el resultado.
- **«Rechazar» (A04):** exige la observación del revisor (3 a 1000 caracteres, el contrato; marca el campo y avisa «Escribe la observación para rechazar.») y envía `{ observaciones }` a `POST /admin/empresas/{id}/rechazar` o `POST /admin/verificaciones/personal/{id}/rechazar`. Las de empresa quedan pendientes, con las observaciones para la empresa.
- Un envío decidido muestra «Decisión» con resultado, fecha y observaciones; uno que ya no es el vigente se explica y no se decide; un nivel sin `certify_companies` solo lee.
- **Cómo se ubica el envío:** la lista manda a las empresas con `?tipo=empresa&empresa=<id>` y la revisión carga con `GET /admin/empresas/{id}` (la ficha ya trae `verificaciones` con sus documentos). El personal usa `GET /admin/verificaciones/personal/{id}`. Un enlace viejo sin el id de la empresa (sin `tipo`, o `tipo=empresa` sin `empresa`) muestra el aviso «Este enlace ya no sirve» con el botón «Volver a Verificaciones»; no recorre la lista.
- **Bitácora:** tarjeta «Bitácora» al final de la columna derecha, plegada por defecto (botón Mostrar / Ocultar). Solo al mostrarla pide `GET /admin/bitacora` (`verificacion_personal` con el id del envío; para empresa, `empresa` con el id de la empresa); sin `view_audit_log` sale el aviso de siempre del componente.
- Rutas y menú: ruta nueva `verificaciones/:id` en `routes.tsx`; el enlace «Revisar» que ya traía el perfil de la empresa (M08) ahora llega a una pantalla real. El panel lateral de antes (`?id=`) redirige a la página.

**Archivos:** `src/features/admin/pages/AdminVerificationsPage.tsx` (rehecha), `src/features/admin/verificaciones/` (`RevisionVerificacionPage.tsx` y `revision.ts`, nuevos), `src/features/admin/services.ts` y `types.ts` (`documents` en `VerificationRow`, solo lectura de BE-003) y `src/app/routes.tsx`. Sin cambios en componentes compartidos.

## Contrato y línea base

Sin cambios de contrato: `contrato/openapi.yaml` ya trae `documentos: [{ tipo }]` en `GET /admin/verificaciones` (BE-003), así que no hizo falta regenerar los tipos. No hay brechas de cobertura.

## Pruebas y números

| | Antes (`fd2fc8c`) | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npx eslint src` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos (`Lista.tsx`) |
| `npx vitest run` | 46 archivos, 861 pruebas | 47 archivos, 887 pruebas |
| `npm run build` | correcto | correcto |

`verificacionesAdmin.test.tsx` (nuevo, 26 pruebas): lista (números, filas con documentos y acciones, chips con total real, filtros a la URL y al servidor, «Limpiar filtros», «hasta» y empresa desde la URL, enlaces con pista, redirección de `?id=`, vacío y error con «Reintentar»); revisión de personal (encabezado y documentos, «Ver» con la URL solo en el visor, error de la URL, aprobar, rechazar sin y con observación, error del servidor, envío no vigente, nivel de solo lectura, envío inexistente, bitácora plegada que pide al mostrarla); revisión de empresa (con pista, visor P01, certificar, rechazar, enlace viejo sin empresa con aviso y sin recorrer la lista, bitácora por id de empresa, varios envíos). Sin pruebas viejas modificadas.

## Comparación visual (1440 y 390 px, navegador sin interfaz, datos del prototipo)

Capturas lado a lado en `docs/m09-comparacion/`. Diferencia de píxeles: V01 3,2 % y 1,8 %; V02 0,6 % y 2,9 %; V03 0,1 % y 2,2 %; P01 a P04 entre 2,1 % y 4,9 %. V01 y los paneles tienen la misma altura que el prototipo (1 px de diferencia como mucho); V02 y V03 son más altas por la tarjeta «Bitácora» plegada (+117 px a 1440 y +136 px a 390; V02 801 contra 684 y 1381 contra 1245, V03 839 contra 722 y 1349 contra 1213), y el porcentaje se mide sobre la zona común. Sin errores ni avisos en consola. El color del avatar de una empresa sale del id (la API no trae color), como en M08; en el prototipo es fijo por empresa.

## Diferencias con el prototipo

1. La revisión trae una tarjeta «Bitácora» plegada que el prototipo no muestra (por decisión de Randy). Las capturas de V02 y V03 en `docs/m09-comparacion/` se recapturaron con ella plegada.
2. El historial de una **empresa** con más de un envío los lista (el prototipo siempre dice «Es el primer envío.»); con uno solo dice lo mismo que el prototipo.
3. Sin pie «N verificaciones» con una sola página.

## Prueba de humo

Aprobada con la API real, sin observaciones (18-dic-2026). Las 11 filas `M09-*` de la matriz quedaron en «Implementado y verificado».

## Consultas resueltas

1. **Bitácora en la revisión:** se devuelve como tarjeta plegada por defecto (arriba).
2. **Filtros `hasta`, `orden` y `idEmpresa`:** aprobado, quedan solo por URL (con chips para quitar «hasta» y la empresa).
3. **Observación al rechazar:** usa el mínimo del contrato, 3 caracteres (máximo 1000).
4. **Pie del `Paginador` con una sola página:** se mantiene oculto solo en M09; el cambio al `Paginador` compartido se hará al final como limpieza.
5. **Enlace directo de una empresa:** lleva el id de la empresa y carga con `GET /admin/empresas/{id}`; se eliminó el recorrido de la lista. Un enlace viejo sin el id avisa con un botón para volver a la lista, sin recorrer páginas.

## Consultas para Randy

Ninguna pendiente.
