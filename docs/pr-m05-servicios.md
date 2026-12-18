# M05 — Servicios (empresa) y catálogo (administrador)

Rama `ui/poppins-servicios`, creada desde `dev` (`eb5156d`, que ya trae M00 a M04). Rehace los servicios de la empresa y el catálogo del administrador con el diseño del HTML aprobado (`M05_REFERENCIA_VISUAL.html`: V01, V02, V03 y los paneles P01 a P11). No toca el backend ni el contrato (la referencia de Poppins, BE-005, ya estaba en `contrato/` desde M03).

## Qué trae

- **M05-V03 · `/empresa/servicios`** (`ServicesCatalogView`): encabezado «Servicios» con «Solicitar una categoría»; cuatro mosaicos (Servicios ofrecidos, Pausados, No ofrecidos, Adicionales ofrecidos); una tarjeta por categoría con estado, precio base, duración, **«Referencia de Poppins»** (precio y duración de BE-005), «Tu descripción», interruptor «Pausado» y los botones «Editar precio y duración», «Dejar de ofrecer» u «Ofrecer este servicio». Debajo, la tabla «Servicios adicionales» (ofrecer, editar precio, pausar y quitar). Carga con esqueleto y error con «Reintentar».
  - Una categoría retirada del catálogo solo permite «Dejar de ofrecer» (el diálogo avisa que no podrá volver a ofrecerla).
  - En modo backoffice (`/admin/empresas/:id/servicios`, alcance de M08) la vista sigue siendo la misma: sin encabezado ni «Solicitar una categoría», y las escrituras piden motivo (en el panel o en el diálogo).
- **M05-P01 a P06** (empresa): «Solicitar una categoría» (abre el ticket «Solicitud de categoría»), «Editar / Ofrecer X» con referencia, «¿Dejar de ofrecer este servicio?», «Precio de X» / «Ofrecer X» de un adicional y «¿Dejar de ofrecer X?» de un adicional. Avisos de resultado con `showToast`.
- **M05-V01 y V02 · `/admin/servicios`** (`AdminCatalogPage`): encabezado, mosaicos (Categorías activas, Retiradas, Adicionales), pestañas «Categorías» y «Adicionales» (`?tab=`; `?vista=` antiguo sigue funcionando) y, con `manage_sectors`, «Sectores».
  - Categorías: chips Todas / Activas / Retiradas con cantidades reales (`?estado=`), tabla con orden, nombre y código, estado, precio y duración de referencia, y Editar / Retirar o Reactivar / Eliminar (Eliminar bloqueado mientras esté activa).
  - Adicionales: buscador (`?q=`, sin distinguir tildes, con resaltado), «Nuevo adicional», Renombrar y Eliminar.
  - Sin `manage_catalog` (soporte, finanzas) todo es de solo lectura.
- **M05-P07 a P11** (administrador): «Nueva categoría» / «Editar X» (`PanelCategoria`), «Retirar X» / «Reactivar X» / «Eliminar X», «Nuevo adicional» / «Renombrar adicional» (`PanelAdicional`) y «No se puede borrar X» (al recibir 409 `in_use` de la API; la API no permite saber de antemano si está en uso, así que el flujo es confirmar, borrar y, si responde 409, mostrar el diálogo).
- Referencia de Poppins en el repositorio: `CatalogService` suma `referencePrice` y `referenceMinutes`; `catalogRepository.mapServicio` los toma de `precioReferencialCentavos` y `duracionReferencialMinutos`. **Reemplaza la decisión DEC-17** (no mostrar referencia) ahora que el contrato la trae.

## Contrato y línea base

Sin cambios de contrato. Línea base antes de empezar: tsc 0 errores; lint 0 errores y 2 avisos (`Lista.tsx`, de antes); 45 archivos y 696 pruebas; build correcto.

## Pruebas y números

| | Antes | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos |
| `npm test` | 45 archivos, 696 pruebas | 45 archivos, 707 pruebas |
| `npm run build` | correcto | correcto |

Pruebas nuevas o reescritas: `catalogo.test.tsx` (PW-47 y PW-48 reescritas; PW-89 y PW-90 nuevas: pestañas y URL antigua, adicionales con búsqueda, alta y renombrado, diálogo de «en uso», permisos de soporte y finanzas, error con «Reintentar», referencias y conteos, validación y errores de la API dentro del panel). Ajustadas a la interfaz nueva: PW-31 y PW-32 (`vistas`), PW-64 (`empresas`) y la de Sectores (`sectores`: ahora es una pestaña y la URL usa `tab=sectores`).

## Verificación visual

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) en [`docs/m05-comparacion/`](m05-comparacion/), a 1440 y 390 px, con servidor local de datos válidos al contrato (con los datos del fragmento) y Edge en modo headless: V01, V02, V03 y P01 a P11 (28 imágenes). Consola sin errores ni advertencias; el único 4xx es el 409 `in_use` esperado de P11. No se hizo con la API real. Los navegadores y servidores usados se cerraron al terminar.

- Las diferencias de píxeles (1 % a 11 %) son de renderizado de texto y de la barra superior del portal; estructura, textos, iconos y espaciados coinciden.
- **Marcador «Backend» (BE-005):** el fragmento dibuja un icono punteado junto a «Referencia de Poppins» y una etiqueta «Backend» en P02. Es el aviso de «pendiente de backend» del prototipo; como BE-005 ya está en el contrato, no se muestra. Por eso las tarjetas de V03 miden unos 3 px menos.
- **«Sectores»:** pestaña extra en V01 y V02 (no está en el fragmento), ver consultas.
- **P07 y P08:** sin el bloque «Motivo del cambio» (ver brecha).
- **P03, P05, P09 y P11 a 390 px:** el diálogo del portal mide 358 px y el del fragmento 338 px (margen lateral del `ConfirmDialog` compartido de M00); igual que en M04, no se toca el componente.
- Corregido tras la comparación: el código de la categoría en P07 usaba letra monoespaciada y el fragmento no.

## Diferencias conocidas respecto al HTML

- **Límites del contrato (`restricciones.ts`) sobre los del prototipo:** precio base mínimo 0 (el HTML pide 1); duración de referencia mínima 1 (el HTML pide 15); descripción de la categoría hasta 1000 y la del servicio hasta 500; solicitud de categoría con nombre hasta 120 y detalle hasta 3500 (límite del ticket, 4000 en total).
- «Estado al crearla» arranca en **Retirada**, como en el HTML.
- Los servicios retirados del catálogo que la empresa aún ofrece no cuentan en «Servicios ofrecidos» ni en «Pausados».
- La duración se muestra como «4 h» o «1.5 h» cuando no es una hora entera.
- En la tabla de categorías ya no sale la descripción bajo el nombre (el HTML no la muestra).
- Textos propios, porque el HTML no los trae: la frase extra del diálogo de un servicio retirado y los avisos de error dentro de los paneles.

## Brecha de cobertura

El contrato **no acepta `motivo`** en `POST/PATCH/DELETE /admin/categorias` ni en `/admin/servicios-adicionales`: el backend no guarda motivo en las escrituras de categorías y servicios adicionales del administrador. Por decisión de Randy, P07 y P08 salen **sin el campo «Motivo del cambio»** y con una nota fija «Este cambio queda registrado en la bitácora.», sin campo de texto. Queda anotado en la matriz de cobertura. Si el backend suma el motivo, hay que agregar el campo (el `Drawer` ya lo soporta con su prop `motivo`).

## Consultas para Randy

1. **Pestaña «Sectores»:** no está en el HTML de M05 y M15 la moverá a `/admin/configuracion?tab=sectores`. Se dejó como tercera pestaña (solo con `manage_sectors`) para no perder la función; se quita en M15.
2. **Motivo en categorías y adicionales:** ¿el backend lo va a aceptar? (ver brecha).
3. **Servicio retirado del catálogo:** se agregó una frase al diálogo de «Dejar de ofrecer» porque la empresa ya no podrá volver a ofrecerlo; el HTML no la trae.

## Prueba de humo

**Aprobada** (18-dic-2026): la prueba de humo de M05 con la API real (sección 1.1, punto 5, y 2.3, punto 1 de `docs/prueba-de-humo.md`) la hizo Randy sin observaciones. Las 29 filas `M05-*` de la matriz de cobertura pasan a «Implementado y verificado». La brecha del motivo en categorías y adicionales sigue abierta del lado del backend.
