# M08 — Empresas (administrador)

Rama `ui/poppins-empresas`, creada el 18-dic-2026 desde `dev` (`cdd96a5`, que ya trae M00 a M07). Rehace el módulo de empresas del backoffice con el diseño del HTML aprobado (`M08_REFERENCIA_VISUAL.html`: V01 a V16, paneles P01 a P12 y acciones A01 a A25). No toca el backend ni el contrato.

## Qué trae

- **M08-V01 · `/admin/empresas`** (`AdminCompaniesPage`): encabezado con «Nueva empresa», números por estado, columna «Comisión» (el porcentaje propio o «General» cuando `tasaComision` es `null`, BE-018), filtros (búsqueda de 2 o más caracteres, estado, orden) y tabla paginada por el servidor con «Ver perfil». Todo vive en la URL. El panel lateral de antes desapareció: `?id=` redirige al perfil (los enlaces que aún usan `AdminBookingDetailPage` y `AdminVerificationsPage` siguen funcionando).
- **M08-V02 a V11 · `/admin/empresas/:id`** (`EmpresaPerfilPage`, ruta nueva): encabezado con logo, estado y números, fila de acciones según el estado y pestañas (`?tab=`): Información general, Verificación (pendientes), Historial, Pagos, Personal, Reseñas, Reservas, Responsables y Servicios. Cada pestaña sale solo con su capacidad: Reservas `view_bookings`, Pagos `view_payments`, Personal `view_accounts`, Reseñas `support_operations` e Historial `view_audit_log`.
- **M08-V12 a V16 · `/admin/empresas/:id/gestion/:seccion`** (`GestionEmpresaPage`): Datos, logo y zonas; Servicios y adicionales; Cupos; Personal; Responsables. Cada sección junta sus cambios y los guarda con **un solo «Motivo del cambio»** (5 a 500 caracteres). Si una operación falla, el reintento no repite las que ya salieron bien; salir con cambios sin guardar pide confirmación (`useBlocker`). Requiere `manage_companies`; sin él redirige al perfil.
- **Paneles:** P01 Nueva empresa (alta asistida: motivo, sectores, responsable; avisa si `correoEnviado` es falso), P02 Suspender (política de reservas), P03 Comisión, P04 Subir logo, P05 Cambiar cuenta para liquidaciones, P06 y P07 ver documento, P08 Dar de alta personal, P09 Reembolsar, P10 Certificar, P11 Rechazar documentos, P12 Subir documentos de verificación.
- **Archivos nuevos en `src/features/admin/empresas/`:** `EmpresaPerfilPage`, `PerfilEmpresaPaneles`, `AccionesEmpresa`, `PanelesEmpresa`, `PanelNuevaEmpresa`, `PickerSectores`, `MenuGestion`, `useVisorDocumento`, `comun`, `PanelesGestion`, `GestionEmpresaPage`, `GestionDatos`, `GestionServicios`, `GestionCupos`, `GestionPersonal`, `GestionResponsables`; `usuarios/PanelesPersonal.tsx` (foto y documentos del personal, ver abajo); además `routes.tsx`, `types.ts`, `services.ts` y `hooks.ts` (con `useListaServidor`, genérico) y, en otras carpetas, `components/acciones.ts` y `components/ui/Persona.tsx` (el avatar admite `redondeo`).

### Permisos (según la tabla de capacidades de cada nivel)

Nueva empresa, suspender, reactivar, subir documentos y todo «Gestionar» con `manage_companies`; certificar y rechazar con `certify_companies`; comisión y reembolsar con `finance_operations`; foto y documentos del personal con `manage_staff` (superadmin y operaciones, como el backend); cada pestaña con la capacidad indicada arriba (Historial, solo superadmin). Cada botón sale solo si la capacidad de `GET /yo` lo permite; el backend valida igual. Lo que cada nivel ve queda cubierto en la prueba `M08-V02`, por nivel (superadmin, operaciones, finanzas y soporte).

## Contrato y línea base

**Contrato:** se copió de `Poppins-Team/backend` `main` (`0e25bcb`, PR #48) a `contrato/openapi.yaml` y `contrato/client-guide.md` (registrado en `contrato/ORIGEN.md`) y se regeneraron `esquema.d.ts` y `restricciones.ts` con `npm run contrato:tipos`. Lo único nuevo respecto a `a628e6c` es BE-018: `GET /admin/empresas` devuelve `tasaComision` en cada elemento (aditivo). Línea base antes de empezar (`dev`, `cdd96a5`): tsc 0 errores; lint 0 errores y 2 avisos (`Lista.tsx`, de antes); 46 archivos y 759 pruebas; build correcto.

## Pruebas y números

| | Antes | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npx eslint src` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos |
| `npx vitest run` | 46 archivos, 759 pruebas | 45 archivos, 797 pruebas (la suite completa pasó 3 veces seguidas con 791, antes de la columna Comisión y del personal) |
| `npm run build` | correcto | correcto |

`empresasAdmin.test.tsx` (nuevo, 53 pruebas `M08-Vnn`, `M08-Pnn` y `PW-68`) reemplaza a `empresas.test.tsx` y `personalAdmin.test.tsx` (PW-61 a PW-72, del panel lateral): lista y redirección de `?id=`, alta (orden motivo → sector, `duplicate_company`, correo no enviado), botones y pestañas por nivel, certificar, rechazar, suspender en dos pasos (409), reactivar, comisión, verificación y documentos, pagos y reembolso, reservas, reseñas, historial, gestión común (un solo motivo, RNC, bloqueo al salir, reintento parcial), zonas, logo, cuenta, servicios y adicionales, cupos, personal (incluido `staff_company_change`), responsables y bitácora. Todas las peticiones pasan por `validarContrato`.

Se ajustaron `backoffice.test.tsx` (PW-37 usa la etiqueta «Orden» y descuenta las peticiones de conteo `limite=1`; se quitaron los casos de empresa de PW-38 y PW-39), `cicloDeVida.test.tsx` (se quitó el caso de empresa de PW-51), `perfilesAdmin.test.tsx` y `vistas.test.tsx` (PW-33 y PW-34).

- **PW-70 (foto y cédula del personal desde el backoffice), repuesta:** la prueba vivía en `personalAdmin.test.tsx` y desapareció en el commit `19e5f20` (de esta rama, M08), al reemplazar las pruebas viejas de empresas; no se perdió en M06 ni en M07. Desde M07 y M08 el backoffice no tenía pantalla para esas subidas (`PersonalEmbebido` quedó sin ruta y ni el HTML de M07 ni el de M08 la traen). Se devolvió **por decisión de Randy (18-dic-2026)** en el perfil `/admin/usuarios/personal/:id`: «Cambiar foto» (`PUT /admin/personal/{id}/foto`) y «Subir documentos» (`POST /admin/personal/{id}/documentos`, cédula y antecedentes penales juntos, solo mientras la trabajadora no esté verificada; 409 `staff_verified` se explica), ambos en paneles laterales con «Motivo del cambio» (5 a 500) en el multipart, con `manage_staff` y los límites del contrato (JPG o PNG para la foto; PDF, JPG o PNG hasta 5 MB cada archivo y 4 MB en total). Los botones no están en el HTML de M07 (se agregan en la fila de acciones con el mismo estilo que «Editar ficha») y no se compararon con un fragmento. Pruebas: `M07-P14` en `usuariosAdmin.test.tsx` (5 casos: foto con validación y motivo, imagen no permitida y error del servidor, documentos con validación y motivo, 409 `staff_verified`, y permisos por nivel y estado), más la de repositorio `operaciones.test.ts` (Y5).
- **Prueba inestable (`ajustesAdmin.test.tsx`), no reproducida:** en una corrida completa durante el desarrollo falló al cargar el módulo bajo carga paralela (1 archivo, el resto en verde); sola pasó (9 pruebas) y las corridas siguientes también. Se corrió la suite completa 3 veces seguidas (45 archivos y 791 pruebas cada vez) y otras dos con el código final (797 pruebas) y no volvió a fallar, así que no hay causa que corregir.

## Verificación visual

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) en [`docs/m08-comparacion/`](m08-comparacion/), a 1440 y 390 px, con un servidor local de datos válidos al contrato y Edge en modo sin interfaz (navegador y servidores cerrados al terminar): V01 a V16 y P01 a P12. Consola sin errores ni advertencias. No se hizo con la API real.

Diferencia de píxeles (informativa) a 1440 / 390 px: V01 7,2 / 7,5 (con la columna «Comisión») · V02 1,9 / 2,4 · V03 3,2 / 2,9 · V04 0,5 / 2,9 · V05 0,9 / 5,0 · V06 6,7 / 9,6 · V07 3,0 / 2,8 · V08 3,7 / 7,8 · V09 3,9 / 4,1 · V10 0,8 / 3,1 · V11 1,8 / 3,4 · V12 2,0 / 2,8 · V13 1,3 / 6,7 · V14 1,6 / 3,2 · V15 0,5 / 4,9 · V16 0,2 / 1,3 · P01 7,7 / 4,5 · P02 12,6 / 14,9 · P03 4,1 / 7,7 · P04 6,3 / 8,2 · P05 3,0 / 3,8 · P06 2,7 / 4,7 · P07 3,1 / 2,3 · P08 5,5 / 6,6 · P09 2,3 / 5,9 · P10 6,1 / — · P11 2,9 / 7,3 · P12 3,3 / 6,2. Las altas son de texto de datos de prueba, colores de avatar y las diferencias de abajo; estructura, textos, iconos y espaciados coinciden.

- Se corrigió en esta pasada el espacio extra de P10 y de «Reactivar» (un `FormError` vacío sumaba 14 px) y el nombre completo del día en Cupos («Lunes 14 dic»).
- Los avatares de empresa usan el color que da `colorEmpresa` (según el nombre), no el fijo del fragmento.
- Los diálogos de 390 px miden 20 px más que en el fragmento (margen del `ConfirmDialog` compartido, ya aceptado en M04, M06 y M07).
- La pestaña Reservas muestra 8 filas en la comparación y el fragmento 5 (datos de prueba, no estructura).

## Diferencias conocidas respecto al HTML

- **Comisión sin «Motivo del cambio», pero con confirmación (decisión de Randy, 18-dic-2026):** `PATCH /admin/empresas/{id}/comision` no acepta `motivo` (`additionalProperties: false`) y el HTML tampoco lo pide. Es la única escritura de M08 sin motivo. «Guardar comisión» abre «¿Cambiar la comisión de …?» con «Este cambio queda registrado en la bitácora.» (el backend la registra como `cambiar_comision`) y solo al confirmar envía; Cancelar deja el cajón abierto. Pruebas: `M08-P03` (dos casos más el de la comisión general).
- **Suspender en dos pasos:** el HTML muestra la política de reservas desde el principio; el contrato responde 409 si hay reservas futuras, así que el diálogo primero confirma y, si el servidor lo pide, muestra «mantener o cancelar» y vuelve a confirmar.
- **Rechazar documentos:** la UI exige observaciones de al menos 10 caracteres; el contrato acepta de 3 a 1000. Se mantuvo el 10 de la orden.
- **Pagos:** los mosaicos salen del `resumen` de todo el filtro (no de la página) y el subtítulo dice «N pagos», no «N pagos aprobados».
- **Reseñas:** la API entrega `idReserva` pero no el código; la columna muestra el botón «Ver reserva». El promedio sale del detalle de la empresa (por eso difiere del número del prototipo).
- **Documentos (P12 y V13):** solo se pueden subir los tres juntos; no hay «Reemplazar» por fila ni nombre del archivo (la API no lo entrega; se muestra «Enviado <fecha>»).
- **Límites del contrato que mandan sobre el prototipo:** cupos de 1 a 50 por día y rango de hasta 31 días; servicios con duración de 15 a 1440 minutos y precio hasta RD$ 1,000,000; descripción hasta 500 caracteres; logo JPG o PNG de hasta 2 MB; RNC de 9 u 11 dígitos.
- **Respuesta de `PATCH /admin/empresas/{id}`:** devuelve la forma del perfil y no la del detalle; tras guardar se vuelve a pedir el detalle.
- El ancho del panel lateral en el portal es 680 px (`.drw.wide` del CSS real); el 760 px del fragmento viene solo de `fragmento.css`.
- Textos propios, porque el HTML no los trae: errores de carga y reintento de cada pestaña y el mensaje de `staff_company_change` (`PERSONAL_OTRA_EMPRESA`) en el alta de personal.

## Consultas resueltas (18-dic-2026)

1. **Columna «Comisión» en la lista:** BE-018 ya está en producción (`tasaComision` en `GET /admin/empresas`); se agregó la columna y se quitó la diferencia.
2. **Comisión sin motivo, suspender en dos pasos, «Ver reserva» en reseñas y documentos los tres juntos:** diferencias aprobadas por Randy. La comisión además pide confirmar con «Este cambio queda registrado en la bitácora.».
3. **Foto y documentos del personal en el backoffice:** Randy pidió devolverlos (ver «PW-70» arriba).

## Limpieza posible (no incluida)

Quedaron sin uso desde M08 `src/features/staff/PersonalEmbebido.tsx` y `UsuariosEmbebido.tsx`, y las ramas de administrador de `StaffListView`, `UsuariosPortalView`, `CompanyProfileView` y `repositoriosEmpresa.ts`. No se borraron para no mezclar la limpieza con este PR.

## Prueba de humo

**Aprobada** el 18-dic-2026, con la API real y sin observaciones (pasos en la sección 2.3, punto 10, de `docs/prueba-de-humo.md`). Las 53 filas `M08-*` de la matriz y las cuatro de la foto y los documentos del personal (`M07-P14`, `M07-P15`, `M07-A18` y `M07-A19`, devueltas por decisión de Randy) pasan a «Implementado y verificado».
