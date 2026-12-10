# Registro de pruebas — Conexión API y Vercel (`ORDEN-ALAN-WEB-2` y `ORDEN-ALAN-WEB-3`)

Todas las pruebas automáticas corren con `npm test` (Vitest + jsdom). Las respuestas de la API falsa (`src/tests/apiFalsa.ts`) se generan desde `contrato/openapi.yaml` y **cada petición y cada respuesta se valida contra el contrato** (`validarContrato`, ajv). Una petición fuera del contrato responde 418 y la prueba falla.

Resultado de la última corrida local (2026-12-06): `npm test` → 9 archivos, 77 pruebas en verde; `npm run lint` sin errores; `npm run build` en verde.

## WEB-2 (conexión y Vercel)

| ID | Tipo | Qué verifica | Resultado | Fecha |
|---|---|---|---|---|
| PW-01 | unitaria | `vercel.json` tiene reescritura a `/index.html`, cabeceras de seguridad y caché de `/assets` | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-02 | unitaria | `entorno.ts` detecta variables faltantes por nombre (sin valor), rechaza `http://` en prod y normaliza `/api/v1` | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-03 | compilación | `npm run build` compila con y sin variables de entorno | PASS (`tsc -b && vite build`) | 2026-12-06 |
| PW-04 | manual | `npm run preview` abre rutas profundas (`/empresa/reservas/abc`, `/admin/soporte`, `/cuenta/restablecer`) sin 404 | Pendiente verificación local / Vercel | 2026-12-04 |
| PW-05 | unitaria | Cliente HTTP envía `Authorization`, `X-Correlation-Id`, `Idempotency-Key`, JSON y `FormData` | PASS (`api.test.ts`) | 2026-12-04 |
| PW-06 | unitaria | Cliente HTTP reintenta GET una vez ante 503/red y nunca reintenta POST | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-07 | unitaria | Cliente HTTP ante 401 intenta refresh y notifica expiración de sesión | PASS (`api.test.ts`) | 2026-12-04 |
| PW-08 | unitaria | `parseApiError` soporta cuerpo vacío/no-JSON y entrega mensajes del Anexo D | PASS (`api.test.ts`, `vercelAndContract.test.ts`) | 2026-12-04 |
| PW-09 | unitaria | Validación de roles en login (`responsable`, `administrador`, rechazo `hogar`/`personal`) | PASS (`authStore.ts`, `admin/store.ts`) | 2026-12-04 |
| PW-10 | unitaria | Segundo factor TOTP (`aal2`, `unenroll` de factores sin verificar, `enroll`/`verify`) | PASS (`admin/store.ts`) | 2026-12-04 |
| PW-11 | unitaria | Guardas de ruta: sin sesión → login; empresa `pendiente` y `suspendida` | PASS (`api.test.ts`, `vistas.test.tsx` PW-32) | 2026-12-06 |
| PW-12 | unitaria | Registro de empresa: rechaza archivos > 5 MB y petición combinada > 4 MB (D-14) | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-13 | manual | Login real contra Supabase Auth con cuentas de demostración (Anexo E) | **No ejecutada**: sin credenciales en este entorno (ver `docs/prueba-de-humo.md`) | 2026-12-06 |
| PW-14 | unitaria | Cada operación de empresa y de backoffice llama a su ruta, método, query y cuerpo correctos | PASS (`operaciones.test.ts`, reemplaza `repositories.test.ts` y `admin.test.ts`) | 2026-12-06 |
| PW-15 | unitaria | Mapeo de centavos a RD$, fechas y estados en minúscula | PASS (`permisosYDinero.test.ts`, `operaciones.test.ts`) | 2026-12-06 |
| PW-16 | unitaria | Matriz de permisos para los 4 niveles (`superadmin`, `operaciones`, `soporte`, `finanzas`) sin cambios (D-7) | PASS (`permisosYDinero.test.ts`) | 2026-12-06 |
| PW-17 | unitaria | Cero datos de prueba, mocks, seeds, `DEMO_TODAY`, `localStorage.setItem` ni textos «demo» en código publicado (ampliada en WEB-3) | PASS (`vercelAndContract.test.ts`) | 2026-12-06 |
| PW-18 | unitaria | Todas las rutas de `src/lib/api/rutas.ts` existen en `contrato/openapi.yaml` | PASS (`vercelAndContract.test.ts`, `operaciones.test.ts`) | 2026-12-06 |
| PW-19 | unitaria | `scripts/probar-api.mjs` detecta salud caída y URL con `/api/v1` contra servidor local | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-20 | manual | Revisión visual a 390 px y 1280 px de pantallas de auth, 2FA, configuración y registro | PASS con API de ejemplo validada contra el contrato (capturas en `docs/capturas/pw-20/`). Se corrigió el menú lateral, que no se podía abrir en el teléfono (`cuenta.test.tsx`) | 2026-12-10 |
| PW-21 | unitaria | `/cuenta/restablecer` y `/cuenta/recuperar` funcionan sin sesión y sin `VITE_API_URL` | PASS (`accountReset.test.tsx`, `vercelAndContract.test.ts`) | 2026-12-04 |

## WEB-3 (alineación con el contrato)

| ID | Tipo | Qué verifica | Resultado | Fecha |
|---|---|---|---|---|
| PW-22 | unitaria | Los tipos se generan desde `contrato/openapi.yaml` y el validador acepta ejemplos del contrato y rechaza campos faltantes, tipos erróneos y enums inválidos | PASS (`contrato.test.ts`) | 2026-12-06 |
| PW-23 | unitaria | Portal de empresa: cada operación del contrato envía petición válida y mapea la respuesta válida (todas pasan por `validarContrato`; un test de cobertura falla si una ruta de `RUTAS` no se probó) | PASS (`operaciones.test.ts`) | 2026-12-06 |
| PW-24 | unitaria | Backoffice: ídem para las operaciones `/admin/*` (listas paginadas, filtros, acciones con cuerpo `{}`, reembolso con `montoRD`) | PASS (`operaciones.test.ts`) | 2026-12-06 |
| PW-25 | integración | Con el reloj fijado en una fecha cualquiera, el panel pide la agenda del día y las métricas desde el primero del mes (hora de Santo Domingo, `-04:00`); a las 23:30 locales sigue siendo el mismo día | PASS (`vistas.test.tsx`) | 2026-12-06 |
| PW-26 | integración | Registro de empresa: política sin marcar y obligatoria (no se envía nada), varias zonas en `datos`, `versionPolitica`, pantalla de éxito con el `idEmpresa` | PASS (`vistas.test.tsx`) | 2026-12-06 |
| PW-27 | integración | Agenda pinta los cupos reales (`ocupados/capacidad`) de `GET /empresa/agenda` | PASS (`vistas.test.tsx`; altas/ediciones/borrado y el 409 validados por contrato en `operaciones.test.ts`) | 2026-12-06 |
| PW-28 | integración | Asignación: solo se ofrece `personalSugerido`; si viene vacío se muestra el mensaje y no hay selector | PASS (`vistas.test.tsx`) | 2026-12-06 |
| PW-29 | integración | Métricas: cifras y tasas tal como las manda la API (sin sumas en el navegador); si falla se ve el error, nunca ceros | PASS (`vistas.test.tsx`) | 2026-12-06 |
| PW-30 | integración | Personal: lista sin paginar con el estado de verificación de la API; si falla, error visible | PASS (`vistas.test.tsx`) | 2026-12-06 |
| PW-31 | integración | Servicios: una categoría sin ofrecer muestra «—» (no inventa precio ni duración) | PASS (`vistas.test.tsx`) | 2026-12-06 |
| PW-32 | integración | Empresa `pendiente` → solo Perfil; `suspendida` → solo lectura (sin Editar/Ofrecer/Dejar de ofrecer) | PASS (`vistas.test.tsx`) | 2026-12-06 |
| PW-33 | integración | Backoffice: `pagina=1&limite=25`, siguiente página y filtro de estado viajan al servidor | PASS (`vistas.test.tsx`) | 2026-12-06 |
| PW-34 | integración | Errores visibles con «Reintentar» en listas; en el dashboard una tarjeta que falla muestra «—» y las demás siguen | PASS (`vistas.test.tsx`) | 2026-12-06 |
| PW-35 | integración | D-5: `useRefresco` llama cada 60 s y al volver a la pestaña, y se detiene al desmontar; los tickets de la empresa se vuelven a pedir | PASS (`vistas.test.tsx`) | 2026-12-06 |
| PW-54 | integración | Guardar el perfil sin tocar la cuenta no envía `numeroCuenta` (ni `null`); la pantalla muestra la cuenta enmascarada | PASS (`cuentaBancaria.test.tsx`) | 2026-12-06 |
| PW-55 | integración | Cambiar la cuenta envía solo el valor nuevo (validado `^[0-9-]{4,34}$`) y la pantalla vuelve a mostrar la enmascarada | PASS (`cuentaBancaria.test.tsx`) | 2026-12-06 |
| PW-36 | integración | Para cada nivel, el menú y los botones coinciden con las capacidades simuladas de `GET /yo`; ruta sin capacidad → acceso denegado sin llamar a la API; no hay matriz local | PASS (`permisos.test.tsx`) | 2026-12-09 |
| PW-37 | integración | Cada lista del backoffice envía a la API los filtros, `q`/`codigo`, `orden`, `direccion` y la página leídos de la URL; cambiar el orden o la búsqueda (300 ms, mínimo 2 caracteres) actualiza la URL y vuelve a la página 1 | PASS (`backoffice.test.tsx`) | 2026-12-09 |
| PW-38 | integración | `?id=` abre el detalle en un panel lateral; superadmin ve el historial de `GET /admin/bitacora?entidad=…&idEntidad=…`; otro nivel ve un aviso y no se pide; la reseña reportada muestra el motivo | PASS (`backoffice.test.tsx`) | 2026-12-09 |
| PW-39 | integración | Soporte no ve "Cancelar por intervención" en la reserva (operaciones sí); finanzas ve la empresa pendiente sin certificar ni rechazar, con la comisión | PASS (`backoffice.test.tsx`) | 2026-12-09 |
| PW-40 | integración | La campana muestra el `sinLeer` real y lleva a la bandeja; marcar uno y todos baja el contador; "Abrir" marca leído y va a la sección del tipo; en el backoffice solo se abre lo que el nivel puede ver | PASS (`cuenta.test.tsx`) | 2026-12-09 |
| PW-41 | integración | "Mi cuenta": una contraseña sin letras y números no llega a la API; la válida va a `PATCH /yo/credenciales` y el portal pide volver a entrar; "Cerrar sesión en otros dispositivos" confirma y envía `alcance: 'otras'`; el nombre se guarda con `PATCH /yo` | PASS (`cuenta.test.tsx`) | 2026-12-09 |
| PW-42 | integración | Con la política aceptada anterior a la vigente, el portal muestra la aceptación sin montar nada ni pedir datos; al aceptar envía `POST /yo/consentimiento` y entra; sin versión aceptada entra directo | PASS (`cuenta.test.tsx`) | 2026-12-09 |
| PW-43 | integración | La empresa pendiente con el último envío rechazado ve las observaciones; "Reenviar documentos" exige los tres archivos y los envía como `rnc`, `poliza` y `representante_legal`; no se piden las zonas ni se ofrece editar | PASS (`perfilEmpresa.test.tsx`) | 2026-12-09 |
| PW-44 | integración | Zonas: alta con `POST`, edición con `PATCH` (solo lo cambiado) y borrar una zona con personal muestra el 409 `zone_has_staff` sin quitarla | PASS (`perfilEmpresa.test.tsx`) | 2026-12-09 |
| PW-45 | integración | La ficha del personal sube la foto (JPG o PNG, campo `foto`) y la muestra; un GIF no llega a la API | PASS (`personal.test.tsx`) | 2026-12-09 |
| PW-46 | integración | La ficha muestra las observaciones del rechazo y reenvía `cedula` y `antecedentes_penales`; "Usuarios del portal" lista los responsables e invita uno con la regla de contraseña y la versión vigente de la política | PASS (`personal.test.tsx`) | 2026-12-09 |

## Lo que NO se pudo comprobar

- **PW-13** (login real), la revisión visual con datos reales del backend y el recorrido de `docs/prueba-de-humo.md` contra el backend publicado: no hay credenciales ni acceso al backend desde este entorno. Las pruebas automáticas usan una API falsa validada contra el contrato, así que garantizan que el portal cumple el contrato, no que el backend publicado lo cumpla.
- La pantalla de **Verificación de la empresa pendiente** y los filtros de búsqueda/servicio/personal de la lista de reservas de la empresa quedaron hechos en WEB-4 (X4 y X8).

## Consultas para Randy

1. `POST` de suspender/reactivar usuario, certificar/aprobar empresa y aprobar verificación: el contrato no define cuerpo, pero el servidor exige JSON; el portal envía `{}`.
2. `GET /admin/empresas` no tiene filtro `q` (búsqueda por nombre/RNC).
3. `GET /empresa/reservas` no trae datos del hogar (nombre/dirección) ni permite buscar por servicio o personal.
4. `GET /empresa/tickets` solo admite paginación: no hay filtro por `estado`, por lo que la bandeja de la empresa muestra todos los tickets de la página.
5. Reseñas del backoffice: faltan autor y motivo del reporte; el motivo del reporte de la empresa se pierde (BE-008).
