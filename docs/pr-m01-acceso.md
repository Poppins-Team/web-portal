# M01 — Acceso: inicio de sesión, verificación en dos pasos, registro y recuperación

Rama `ui/poppins-acceso`, creada el 16-dic-2026 desde `dev` (`3f3edd0`, que ya trae M00, PR #30). Rehace las pantallas de acceso con el diseño del HTML aprobado (`M01_REFERENCIA_VISUAL.html`): panel de marca a la izquierda y formulario a la derecha. No toca el backend ni el contrato.

## Qué trae

- **Estructura común** (`src/features/auth/componentes/`): `PaginaAcceso` (panel de marca + formulario), `CampoAcceso` y `BotonOjo` (M01-A05), `useContrasenaVisible`, `SelectorZonas`. `AuthLayout` ya no centra ni limita el ancho. Estilos: sección «Acceso» de `poppins-ui.css` (portada casi literal; la altura `100vh - 40px` del prototipo pasó a `100vh` porque la barra de 40 px del prototipo no se implementa).
- **M01-V03** `/empresa/login` (`LoginView`): misma lógica (Supabase Auth, `GET /yo`, redirección); validación previa con el aviso del prototipo; los errores de la API (cuenta suspendida, empresa pendiente…) se muestran dentro de `.lerr`.
- **M01-V01** `/admin/login` (`AdminLoginPage`) y **M01-V05** `/admin/login/verificacion` (`AdminVerificacionPage`, ruta nueva): el flujo MFA (aal2) del store no cambia; ahora son dos pantallas. Seis casillas con avance automático, pegado del código completo y retroceso; con `mfaStep = 'enroll'` se muestra el QR y la clave manual. Sin inicio de sesión pendiente, la verificación vuelve a `/admin/login`.
- **M01-V04** `/empresa/registro` (`CompanyRegisterView`) y **M01-V06** `/empresa/registro/enviado` (`RegistroEnviadoView`, ruta nueva): campos y secciones del HTML, selector de zonas con búsqueda en el servidor (espera de 300 ms) y chips quitables (M01-A06), reglas de contraseña en vivo, validación del RNC (9 u 11 dígitos), teléfono y correos con los patrones del contrato. Se envía igual que antes: `POST /registro/empresa` (multipart).
- **M01-V02** `/cuenta/recuperar` (`RecoverPasswordView`): misma lógica (`resetPasswordForEmail`, límite de intentos); el aviso `.lok` aparece sin ocultar el formulario. `CuentaLayout` ahora usa el nuevo marco, también para `/cuenta/restablecer` (su flujo no cambia).

## Contrato y línea base

Sin cambios en `contrato/` ni en `src/lib/api`. Línea base antes de empezar: tsc 0 errores; lint 0 errores y 2 avisos (`Lista.tsx`, de antes); 37 archivos y 568 pruebas; build correcto.

## Pruebas y números

| | Antes | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npm run lint` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos |
| `npm test` | 37 archivos, 568 pruebas | 40 archivos, 605 pruebas |
| `npm run build` | correcto | correcto |

Pruebas nuevas: `accesoEmpresa` (login, solicitud enviada, recuperar), `accesoAdmin` (login y verificación), `registroEmpresa` (selector de zonas y validaciones). Se actualizaron `vistas.test.tsx` (solo el bloque del registro) y `accountReset.test.tsx` (etiquetas y aviso nuevos de recuperar).

## Verificación visual

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) de M01-V01 a V06 a 1440 y 390 px en [`docs/m01-comparacion/`](m01-comparacion/) (`Vnn-ancho.jpg`). Consola sin errores ni advertencias en las seis pantallas. Diferencias esperadas: el fragmento mide 860 px de alto (900 menos la barra del prototipo) y el portal 900; V04 es más larga por la sección de documentos (ver consultas); los campos del fragmento traen valores de ejemplo.

## Consultas para Randy (respondidas el 16-dic-2026)

1. **Documentos en el registro (brecha de cobertura).** El HTML no trae campos de archivos, pero el contrato exige `rnc`, `poliza` y `representante_legal` en `POST /registro/empresa`. Decisión: se conservan los tres selectores («Documentación de certificación»).
2. **Número de expediente.** Decisión: se conserva (solo cuando se llega desde el registro).
3. **Aviso de recuperar contraseña.** Decisión: el texto del HTML más «Revisa también la carpeta de spam.».
4. **Descripción del registro.** Decisión: 2000 caracteres, como el contrato (§5 del contexto).

Quedan como notas, sin decisión pendiente: `/cuenta/restablecer` solo hereda el nuevo marco; el selector de zonas no resalta la coincidencia (la función `hl` no viene en el fragmento) y los sectores ya elegidos siguen en la lista sin duplicarse; el botón de recuperar queda desactivado con el correo vacío (comportamiento de antes).

## Nota de proceso

Los tres obreros se lanzaron en paralelo sobre el mismo árbol de trabajo y se pisaron (uno restauró archivos ajenos desde HEAD y otro borró archivos nuevos). Se rehízo lo perdido y se revisó todo el diff a mano; las pruebas del registro se reescribieron (las del obrero tenían supuestos erróneos y un `vi.mock` global dentro de una prueba que rompía otras).
