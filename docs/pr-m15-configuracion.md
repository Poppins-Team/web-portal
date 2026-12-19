# M15 — Configuración (administrador y empresa)

Rama `ui/poppins-configuracion`, creada el 18-dic-2026 desde `origin/dev` (`9108b64`, que ya trae M00 a M08). Rehace las pantallas de configuración con el diseño del HTML aprobado (`M15_REFERENCIA_VISUAL.html`: V01 a V07, paneles P01 a P09, acciones A01 a A12). Sin push ni PR: solo commits locales.

## Qué trae

**Administrador — `/admin/configuracion` (`AdminConfiguracionPage`, pestañas `?tab=cobro|sla|sectores`)**

- **M15-V01 Parámetros de cobro** y **M15-V03 SLA de soporte** (`PestanasParametros.tsx`): barra «Cambios sin guardar», «Guardar cambios» desactivado hasta que algo cambie, validación en línea y diálogo de confirmación. Cobro envía solo sus cinco campos y SLA solo `slaHoras` (vacío = sin SLA, `null`). Sin `edit_settings` los campos son de solo lectura y el pie dice «Solo lectura».
- **M15-V02 Sectores** (`PestanaSectores.tsx`): búsqueda, estado con conteos reales, provincia, tabla paginada y «Nuevo sector» (solo con `manage_sectors`; los demás niveles no ven la pestaña).
- **P06 Nuevo sector / P07 Editar** (`PanelSector.tsx`, con «Motivo del cambio»; la edición envía solo lo que cambió), **P08 motivo al desactivar, reactivar o eliminar** (`PedirMotivo`) y **P09 «{sector} está en uso»** (409 `has_history`; ofrece «Desactivarlo» reutilizando el motivo ya escrito).

**Empresa — `/empresa/configuracion` (`ConfiguracionEmpresaPage`, pestañas `?tab=perfil|zonas|liquidaciones|verificacion`)**

- **M15-V04 Perfil** (`PestanaPerfil.tsx`) con **P01 Subir logo** (`PanelLogoEmpresa.tsx`, JPG o PNG hasta 2 MB); **V07 Zonas** (`PestanaZonas.tsx`, `PickerSectorUnico.tsx`) con **P02 «No se puede borrar {zona}»**; **V05 Cuenta para liquidaciones** (`PestanaCuenta.tsx`) con **P03 Cambiar cuenta**; **V06 Verificación** (`PestanaVerificacion.tsx`).
- Empresa pendiente: sin pestaña Zonas (D-30) y todo en solo lectura salvo la subida de documentos; suspendida: solo lectura.
- `/empresa/perfil` redirige a `/empresa/configuracion` conservando `?tab=` (`RedirigirConservandoBusqueda`); menú, título de página, guardia de empresa pendiente y el enlace de «Primeros pasos» apuntan a la ruta nueva.

**Archivos que reemplaza** (borrados): `AdminSectores.tsx`, `AdminConfigPage.tsx`, `CompanyProfileView.tsx`, `FormularioPerfilEmpresa.tsx`, `ZonasEmpresa.tsx`, `VerificacionEmpresa.tsx` y las pruebas `sectores`, `perfilEmpresa` y `cuentaBancaria` (sus casos PW-43, PW-44, PW-54, PW-55 y PW-56 se portaron a `configuracionEmpresa.test.tsx` y `configuracionAdmin.test.tsx`). `repositoriosEmpresa.ts` se conserva porque lo usan otras pantallas.

**Toca archivos de M05:** `AdminCatalogPage.tsx` pierde la pestaña temporal «Sectores» (que solo debía quedar hasta M15; ya no existe en Servicios) junto con `AdminSectores.tsx` y `BotonNuevo.tsx` (que solo la usaba; se quitaron sus dos aserciones en `gestion.test.tsx`, PW-54, y la cobertura del botón «Nuevo sector» por capacidad quedó en `configuracionAdmin.test.tsx`). Solo queda un redirect para enlaces viejos: `?tab=sectores` y `?vista=sectores` redirigen a `/admin/configuracion?tab=sectores`. `adminConfigRepo.update` ahora acepta un parcial y arma el cuerpo solo con las claves definidas.

## Contrato y línea base

Sin cambios de contrato: se usa `contrato/openapi.yaml` tal como llegó en M08 (backend `main` `0e25bcb`). Datos relevantes:

- `PATCH /admin/configuracion` **no acepta `motivo`**; el servidor audita cada clave como `cambiar_parametro` y el cambio aplica solo a operaciones nuevas.
- `/admin/sectores`: motivo de 5 a 500; nombre y provincia de 2 a 100; duplicado → 409 `sector_name_taken`; borrar uno en uso → 409 `has_history`.
- `PATCH /empresa/perfil`, `PUT /empresa/perfil/logo`, `/empresa/zonas` y `GET /empresa/verificacion` existen; el último devuelve solo los tipos de documento, sin URL.

## Pruebas y números

| | Antes (`9108b64`) | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npx eslint src` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos (`Lista.tsx`) |
| `npx vitest run` | 45 archivos, 797 pruebas | 44 archivos, 825 pruebas |
| `npm run build` | correcto | correcto |

`configuracionAdmin.test.tsx` (14 pruebas) y `configuracionEmpresa.test.tsx` (19) son nuevos. Se ajustaron `perfilesAdmin.test.tsx` (fila Configuración con «Guardar cambios» y área nueva «Sectores»), `permisos.test.tsx`, `entrega.test.tsx`, `marco.test.tsx` y `vistas.test.tsx` por las rutas nuevas. La suite completa pasó **3 veces seguidas** (44 archivos, 823 pruebas, sin fallos); tras agregar el aviso de suspendida pasó otra vez completa con 825 pruebas, y `tsc -b` y `npm run build` siguen en 0.

## Verificación visual

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) en [`docs/m15-comparacion/`](m15-comparacion/), a 1440 y 390 px, con un servidor local de datos válidos al contrato y Edge en modo sin interfaz (sin errores ni avisos de consola en ninguna corrida). Servidores y navegadores cerrados al terminar.

Diferencia de píxeles (informativa) a 1440 / 390 px: V01 0,8 / 3,9 · V02 sin cifra comparable (el fragmento trae 5 filas) · V03 1,6 / 3,2 · V04 1,2 / 4,7 · V05 1,3 / 6,2 · V06 3,2 / 9,3 · V07 6,0 / 12,7 · P01 1,3 / 2,8 · P02 5,2 / 10,4 · P03 4,4 / 4,5 · P06 2,4 / 2,1 · P07 1,8 / 5,5 · P08 3,7 / 11,0. P09 no se capturó (la respuesta 409 no está en el servidor de prueba); su texto y flujo están cubiertos por pruebas.

- **V01 es más alta** que el fragmento (1290 contra 709 px a 1440): conserva la tarjeta «Lo que puede hacer tu nivel» (ver consultas).
- **V07 es más alta** (537 contra 508 px) por el enlace «Cambiar sector» de cada zona (ver consultas).
- **V06:** los documentos son etiquetas y no botones «Ver …» (brecha de cobertura, abajo).
- Los diálogos (P02, P08) miden 20 px más a 390 px: margen del `ConfirmDialog` compartido, ya aceptado en M04, M06, M07 y M08.
- La fecha de «Última actualización» de V01 se corrigió al formato del fragmento («27 nov 2026, 10:00 a. m.»).

## Diferencias conocidas respecto al HTML

- **Parámetros y SLA sin «Motivo del cambio»:** el HTML abre un diálogo de motivo, pero el contrato no acepta `motivo` en `PATCH /admin/configuracion`. Se usa un diálogo de confirmación («Aplica a las operaciones nuevas…», botón «Confirmar»). Misma decisión que la comisión en M08.
- **SLA:** un valor debe ser mayor que 0 y hasta 8760; vacío significa sin SLA.
- **Límites del contrato sobre el prototipo:** descripción de la empresa hasta **2000** caracteres (el HTML dice 500); número de cuenta `^[0-9-]{4,34}$` (el HTML, `^\d{6,20}$`); teléfono `^\+?[0-9 ()-]{7,20}$`; nombre comercial de 2 a 200.
- **Eliminar un sector:** el texto del diálogo dice «Si nadie lo usa, se borra para siempre» (el HTML afirma «Nadie lo usa»), porque el uso solo se sabe cuando el servidor responde 409; ahí aparece P09.
- **Tamaño de página de Sectores:** 25 (el estándar del backoffice); el fragmento muestra 8.
- **P01 y P03 sin motivo:** la empresa edita lo suyo y esos endpoints no aceptan motivo (el HTML tampoco lo pide).
- Textos propios, porque el HTML no los trae: errores de carga y reintento de cada pestaña y los avisos de validación de cobro y SLA.

## Brecha de cobertura (backend)

**M15-P04, M15-P05, M15-A07 y M15-A08 (ver póliza de seguro y representante legal) no se pueden implementar para la empresa.** `GET /empresa/verificacion` devuelve solo los tipos de documento enviados, y no existe un endpoint de la empresa que dé la URL de su propio documento (`GET /admin/documentos/{tipo}/{id}/url` es del administrador). La pestaña Verificación muestra cada documento como etiqueta de texto, sin botón. Si se agrega el endpoint, el panel es un cambio pequeño.

## Cambio sobre M05

Aprobado por Randy (18-dic-2026): la pestaña temporal «Sectores» de Servicios (M05) se quitó, junto con `AdminSectores.tsx` y `BotonNuevo.tsx`, y los sectores viven en Configuración (M15-V02). `AdminCatalogPage.tsx` solo conserva un redirect de `?tab=sectores` y `?vista=sectores` hacia `/admin/configuracion?tab=sectores`.

## Consultas resueltas (18-dic-2026)

1. **Tarjeta «Lo que puede hacer tu nivel» (V01):** se queda como está.
2. **«Cambiar sector» y «Escoger sector» en las zonas (V07):** se quedan como están.
3. **Línea de estado bajo la insignia (V04)** («Certificada el …» y «4,8 ★ · n reseñas»): aprobada, se conserva.
4. **Subida de los tres documentos para empresa pendiente (V06):** aprobada, se conserva.
5. **Sectores salió de Catálogo (M05):** aprobada; ver «Cambio sobre M05».
6. **403 en `GET /empresa/verificacion`:** la pestaña muestra «La verificación no está disponible mientras tu empresa esté suspendida. Si crees que es un error, escríbenos desde Soporte.» (con el título «Verificación no disponible», texto propio, sin botón de reintento) **solo** cuando el 403 trae el código `company_suspended`; cualquier otro error, incluido otro 403, usa el mensaje genérico con reintento. Dos pruebas nuevas en `configuracionEmpresa.test.tsx`. Nota: en el backend actual (`authorization.ts`, D-30) la empresa suspendida conserva las lecturas (`GET`), así que hoy ese 403 no debería salir de este endpoint; el aviso queda listo por si el contrato lo exige, como dice su descripción.

## Limpieza posible (no incluida)

Pueden haber quedado sin uso otras piezas que usaban `AdminConfigPage` (`FormularioEntidad` sigue en uso por `UsuariosEmbebido`). No se borraron para no mezclar limpieza con el módulo.

## Prueba de humo

**Aprobada** el 18-dic-2026, con la API real y sin observaciones (pasos en la sección 1, punto 8, y la sección 2.3, punto 11, de `docs/prueba-de-humo.md`). Las 24 filas `M15-*` implementadas pasaron a «Implementado y verificado»; P04, P05, A07 y A08 quedan «Pendiente» por la brecha de cobertura (la API de la empresa no entrega la URL de sus documentos).
