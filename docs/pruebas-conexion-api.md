# Registro de pruebas — Conexión API y Vercel (`ORDEN-ALAN-WEB-2`)

| ID | Tipo | Qué verifica | Resultado | Fecha |
|---|---|---|---|---|
| PW-01 | unitaria | `vercel.json` tiene reescritura a `/index.html`, cabeceras de seguridad y caché de `/assets` | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-02 | unitaria | `entorno.ts` detecta variables faltantes por nombre (sin valor), rechaza `http://` en prod y normaliza `/api/v1` | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-03 | compilación | `npm run build` compila con y sin variables de entorno | PASS (`tsc -b && vite build`) | 2026-12-04 |
| PW-04 | manual | `npm run preview` abre rutas profundas (`/empresa/reservas/abc`, `/admin/soporte`, `/cuenta/restablecer`) sin 404 | Pendiente verificación local / Vercel | 2026-12-04 |
| PW-05 | unitaria | Cliente HTTP envía `Authorization`, `X-Correlation-Id`, `Idempotency-Key`, JSON y `FormData` | PASS (`api.test.ts`) | 2026-12-04 |
| PW-06 | unitaria | Cliente HTTP reintenta GET una vez ante 503/red y nunca reintenta POST | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-07 | unitaria | Cliente HTTP ante 401 intenta refresh y notifica expiración de sesión | PASS (`api.test.ts`) | 2026-12-04 |
| PW-08 | unitaria | `parseApiError` soporta cuerpo vacío/no-JSON y entrega mensajes del Anexo D | PASS (`api.test.ts`, `vercelAndContract.test.ts`) | 2026-12-04 |
| PW-09 | unitaria | Validación de roles en login (`responsable`, `administrador`, rechazo `hogar`/`personal`) | PASS (`authStore.ts`, `admin/store.ts`) | 2026-12-04 |
| PW-10 | unitaria | Segundo factor TOTP (`aal2`, `unenroll` de factores sin verificar, `enroll`/`verify`) | PASS (`admin/store.ts`) | 2026-12-04 |
| PW-11 | unitaria | Guardas de ruta: sin sesión → login; empresa `pendiente` y `suspendida` | PASS (`api.test.ts`, `PortalLayout.tsx`) | 2026-12-04 |
| PW-12 | unitaria | Registro de empresa: rechaza archivos > 5 MB y petición combinada > 4 MB (D-14) | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-13 | manual | Login real contra Supabase Auth con cuentas de demostración (Anexo E) | Pendiente credenciales en `.env.local` | 2026-12-04 |
| PW-14 | unitaria | Cada repositorio HTTP llama a su ruta, método, query y payload correctos | PASS (`repositories.test.ts`, `admin.test.ts`) | 2026-12-04 |
| PW-15 | unitaria | Mapeo de centavos a RD$, fechas y estados en minúscula | PASS (`repositories.test.ts`, `admin.test.ts`) | 2026-12-04 |
| PW-16 | unitaria | Matriz de permisos para los 4 niveles (`superadmin`, `operaciones`, `soporte`, `finanzas`) | PASS (`admin.test.ts`) | 2026-12-04 |
| PW-17 | unitaria | Cero datos de prueba, mocks, seeds, `prototypeAssets` o `localStorage.setItem` en código publicado | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-18 | unitaria | Todas las rutas de `src/lib/api/rutas.ts` existen en `contrato/openapi.yaml` | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-19 | unitaria | `scripts/probar-api.mjs` detecta salud caída y URL con `/api/v1` contra servidor local | PASS (`vercelAndContract.test.ts`) | 2026-12-04 |
| PW-20 | manual | Revisión visual a 390 px y 1280 px de pantallas de auth, 2FA, configuración y registro | Pendiente capturas manuales | 2026-12-04 |
| PW-21 | unitaria | `/cuenta/restablecer` y `/cuenta/recuperar` funcionan sin sesión y sin `VITE_API_URL` | PASS (`accountReset.test.tsx`, `vercelAndContract.test.ts`) | 2026-12-04 |
