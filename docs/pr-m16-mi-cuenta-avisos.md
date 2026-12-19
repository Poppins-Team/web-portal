# M16 — Mi cuenta y Avisos (empresa y administrador)

Rama `ui/poppins-cuenta-avisos`, creada el 18-dic-2026 desde `origin/dev` (`4a05daf`, que ya trae M00 a M08 y M15). Rehace «Mi cuenta» y la bandeja de avisos con el diseño del HTML aprobado (`M16_REFERENCIA_VISUAL.html`: V01 a V08, paneles P01 y P02, acciones A01 a A07), iguales para los dos roles. Sin push ni PR: solo commits locales.

## Qué trae

**Avisos — `/empresa/avisos` (M16-V05) y `/admin/avisos` (M16-V01)** (`BandejaAvisos.tsx`)

- Encabezado «Avisos» con «N sin leer» y «Marcar todos como leídos» (A01, `POST /notificaciones/leer-todas`).
- Chips **Todos / Sin leer / Leídos** con números reales y el filtro en la URL (`?estado=sin_leer|leidos`, se conserva al recargar). El filtro viaja como `leida=false|true` (BE-011). Los tres números salen de una consulta de un solo aviso (`total` y `sinLeer` de la cuenta), sin pedir todas las páginas.
- Cada aviso: punto de «Nuevo» si no está leído, ícono por tipo (reserva, ticket, verificación, liquidación, reembolso; el resto, la campana), mensaje en negrita si no está leído, fecha en hora de Santo Domingo, «Abrir» (marca como leído y lleva a su sección; el administrador solo lo ve si su nivel puede entrar) y «Marcar como leído» (A02, `PATCH /notificaciones/{id}/leida`). La campana del encabezado comparte el contador y se actualiza.
- Estados: esqueleto al cargar, «No tienes avisos» y error con «Reintentar».

**Mi cuenta — `/empresa/cuenta` (M16-V06 a V08) y `/admin/cuenta` (M16-V02 a V04)** (`MiCuenta.tsx`, `?tab=datos|acceso|sesiones`)

- Encabezado con iniciales, nombre, rol, empresa o nivel, correo, estado de la cuenta y **«Miembro desde»** (BE-001, `fechaCreacion` de `GET /yo`), acciones rápidas (Editar datos, Cambiar correo, Cambiar contraseña, Cerrar otras sesiones) y tres pestañas.
- **Datos** (A04, `PATCH /yo`): nombres y apellidos obligatorios; teléfono solo en la empresa (opcional, con el patrón del contrato; vaciarlo lo borra); el administrador no tiene teléfono. Tarjeta «Resumen de la cuenta».
- **Correo y contraseña** (A05 y A06, `PATCH /yo/credenciales`): el correo valida («Escribe un correo válido.») y rechaza el mismo; la contraseña muestra las tres reglas en vivo, activa el botón solo con las tres y, antes de cambiarla, abre el diálogo «Cambiar contraseña» («Se cerrarán todas tus sesiones, también esta…», «Cambiar y salir»). Después se cierra la sesión y vuelve al login, como ya hacía.
- **Sesiones** (A03 y A07, `POST /yo/cerrar-sesiones`): «Esta sesión · {navegador} en {sistema}» y «Cerrar sesión en otros dispositivos». **P01 (empresa) y P02 (administrador)**: diálogo «Cerrar sesión en otros dispositivos» con «Cerrar las otras sesiones» (envía `alcance: otras`; esta sesión sigue abierta).
- Los usuarios de sesión (`CompanyAuthUser` y `AdminUser`) guardan ahora `fechaCreacion` y `estadoCuenta` de `GET /yo`, así que la pantalla no hace una petición más.

**Arreglo en el diálogo compartido:** mientras el diálogo trabaja («Cerrar las otras sesiones»), el indicador de carga se veía apilado sobre el texto; `ConfirmDialog` lo ponía dentro del texto del botón y el reinicio de estilos lo volvía un bloque. Ahora usa el `isLoading` de `Button`, que lo pinta en línea y desactiva el botón; aplica a todos los diálogos de confirmación (prueba incluida).

**Archivos:** `src/features/cuenta-portal/` (`MiCuenta.tsx` y `BandejaAvisos.tsx` rehechos; `servicios.ts` con el filtro `leida`; `paginas.tsx`), `src/store/authStore.ts`, `src/features/admin/store.ts` y `types.ts` (dos campos opcionales; toca archivos compartidos solo para BE-001). Sin cambios de rutas ni de menú.

## Contrato y línea base

Sin cambios de contrato: `contrato/openapi.yaml` (backend `main` `0e25bcb`) ya trae `PerfilPropio.fechaCreacion` (BE-001) y el parámetro `leida` de `GET /notificaciones` (BE-011); ambos se usan tal como están publicados.

## Pruebas y números

| | Antes (`4a05daf`) | Ahora |
|---|---|---|
| `npx tsc -b` | 0 errores | 0 errores |
| `npx eslint src` | 0 errores, 2 avisos | 0 errores, los mismos 2 avisos (`Lista.tsx`) |
| `npx vitest run` | 44 archivos, 825 pruebas | 45 archivos, 844 pruebas |
| `npm run build` | correcto | correcto |

`miCuentaAvisos.test.tsx` (nuevo, 19 pruebas) cubre los chips con números reales y el filtro en la URL y en la API, marcar uno y todos, el vacío y el error con reintento, el administrador por nivel, el encabezado con «Miembro desde», las pestañas en la URL, guardar datos (teléfono mal escrito, vacío, rechazo del servidor), correo (inválido, igual, cambio y refresco), reglas de contraseña en vivo, cancelar y confirmar los dos diálogos y el error al cerrar sesiones. `cuenta.test.tsx` se ajustó al diseño nuevo (pestañas, etiquetas con asterisco, botón de contraseña desactivado hasta cumplir las reglas, diálogo antes de cambiarla y el tipo del aviso como `title` del ícono).

La suite completa pasó 3 veces seguidas con el código final, con una excepción: en una corrida completa `operaciones.test.ts` falló al cargar el módulo bajo carga paralela (23 pruebas en 2 a 5 ms cada una); sola pasó (23 de 23) y las dos corridas completas siguientes pasaron (843 de 843). **Falla intermitente no reproducida**, vinculada a la de M08 (`ajustesAdmin.test.tsx`, mismo síntoma: el módulo no carga bajo carga paralela). Por decisión de Randy se revisará aparte, al cerrar todos los módulos.

## Verificación visual

Comparación lado a lado (fragmento a la izquierda, portal a la derecha) en [`docs/m16-comparacion/`](m16-comparacion/), a 1440 y 390 px, con un servidor local de datos válidos al contrato (datos del fragmento: avisos y cuentas de Randy) y Edge en modo sin interfaz (sin errores ni avisos de consola en ninguna corrida). Servidores y navegadores cerrados al terminar.

Diferencia de píxeles (informativa) a 1440 / 390 px, con el mismo alto en casi todas: V01 1,6 / 4,0 · V02 2,4 / 2,8 · V03 0,8 / 4,9 · V04 1,8 / 3,0 · V05 0,2 / 3,0 · V06 2,3 / 3,8 · V07 0,9 / 4,0 · V08 0,6 / 4,8 · P01 5,6 / 24 · P02 5,6 / 24.

- Se corrigieron en esta pasada: el título «Mi cuenta» del marco (la pantalla tiene su encabezado propio), el espacio de 12 px sobre y bajo las notas de Correo y contraseña, el espacio antes del punto en «Hoy entras con …» y el texto «N resultados» del paginador (ahora solo sale con más de una página).
- Los diálogos de 390 px miden 20 px más de ancho que en el fragmento (margen del `ConfirmDialog` compartido, ya aceptado desde M04); por eso la diferencia de P01 y P02 a 390 px y su alto, que baja porque el texto cabe en menos líneas.
- «Esta sesión · …» sale con el navegador real («Edge en Windows» en la captura; el fragmento dice «Chrome en Linux»): es dato, no estructura.

## Diferencias conocidas respecto al HTML

- **Cambiar contraseña con diálogo:** el cuadro de acciones del HTML dice «cambia la pantalla», pero el script del prototipo abre el diálogo «Cambiar contraseña» («Cambiar y salir»). Se implementó el diálogo, como pide la orden (6.1).
- **Teléfono con validación:** el prototipo no valida; se usa el patrón del contrato (`^\+?[0-9 ()-]{7,20}$`) con el aviso «Escribe un teléfono válido, por ejemplo 809 555 0101.».
- **Marcas de backend (`data-req`, «Backend»):** no se pintan; BE-001 y BE-011 ya están integrados, así que «Miembro desde» y los chips salen sin marca.
- **«Miembro desde» sin dato:** si `GET /yo` no lo trajera, se muestra «—».
- Textos propios, porque el HTML no los trae: errores de carga y reintento de avisos, «Escribe un teléfono válido…», «Ese ya es tu correo de acceso.» y «Las contraseñas no coinciden.» (conservados de antes).

## Consultas resueltas (18-dic-2026)

1. **«Responsable principal» o «Responsable»:** se deja «Responsable»; no se cambia el backend.
2. **Tipo del aviso:** se conserva como texto del ícono (al pasar el puntero y para el lector de pantalla).
3. **Paginación de avisos:** se conserva, de 20 por página.
4. **Estado de la cuenta no activo:** correcto; la pastilla muestra el estado real (activa, suspendida o invitada).

## Brechas de cobertura

Ninguna: las 17 filas M16 se implementaron con operaciones del contrato publicado.

## Limpieza posible (no incluida)

Nada que dependa de M16 quedó sin uso: se reemplazó el contenido de `MiCuenta.tsx` y `BandejaAvisos.tsx` sin borrar archivos.

## Prueba de humo

Pendiente con la API real, a la espera de la prueba de Randy (pasos en la sección 1, punto 9, y la sección 2.3, punto 12, de `docs/prueba-de-humo.md`). Las 17 filas `M16-*` de la matriz quedan en «Implementado; pendiente prueba de humo con API real». No se declara el módulo al 100 % hasta que se apruebe.
