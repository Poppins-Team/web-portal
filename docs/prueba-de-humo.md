# Prueba de humo contra el backend publicado (`§7`)

Lista de verificación manual una vez que el backend esté publicado en Vercel y configuradas las variables (`VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) más `CORS_ORIGINS` y `Site URL` de Supabase.

## 0. Comprobación automática del backend
```bash
npm run probar-api -- https://<direccion-del-backend> --origen https://<direccion-del-portal>
```
**Esperado:** Todas las filas en `OK` y código de salida `0`.

> **Estado:** este recorrido no se ha podido ejecutar contra el backend publicado desde el entorno de desarrollo (no hay credenciales). Las pruebas automáticas (`npm test`) usan una API falsa validada contra `contrato/openapi.yaml`; esta lista es lo que debe confirmar una persona con cuentas reales antes de dar por cerrada la entrega.

**Criterio común en todas las pantallas:** sin filas vacías, sin `undefined`/`NaN`/`null` en pantalla, sin errores 400 en la consola de red, montos con formato RD$ (la API manda centavos) y, si una consulta falla, un mensaje de error con **Reintentar** (nunca ceros ni listas vacías).

## 1. Portal de empresa (`rol: responsable`)
1. **Empresa certificada:** iniciar sesión en `/empresa/login` → debe cargar `/empresa/dashboard`, `/empresa/reservas`, `/empresa/reservas/:id` (sin botones de avance móvil, con desglose de subtotal/ITBIS/comisión/neto; en una reserva confirmada, asignar solo desde «Personal sugerido»), `/empresa/servicios` (lista todo el catálogo de categorías con las acciones Ofrecer, Editar y Dejar de ofrecer; precio y duración «—» mientras no se ofrezca), `/empresa/personal` (estados `pendiente/aprobada/rechazada`), `/empresa/agenda` (cupos con `ocupados/capacidad`; crear, editar y borrar cupo y el mensaje del 409), `/empresa/metricas` (cambiar de periodo y exportar CSV), `/empresa/resenas`, `/empresa/perfil` (campos legales de solo lectura), `/empresa/ingresos` y `/empresa/tickets`.
2. **Empresa pendiente:** iniciar sesión → aviso de empresa en revisión; solo consulta de perfil y documentos.
3. **Empresa suspendida:** iniciar sesión → aviso de empresa suspendida en modo solo lectura.
4. **Cuenta hogar/personal:** intentar entrar en `/empresa/login` → mensaje `"Esta cuenta es de la app Poppins. Inicia sesión desde tu teléfono."` y cierre de sesión.

## 2. Backoffice administrativo (`rol: administrador`, `aal2`)

En cada lista: pasar a la página 2 (25 por página), aplicar un filtro y recargar la página (filtros y página viven en la URL). En Reservas, Verificaciones y Soporte, dejar la pestaña en segundo plano, volver a ella y comprobar que se actualiza (también cada 60 s). En el detalle de reserva, de ticket y en la agenda, ídem.
1. **Enrolamiento y verificación TOTP:** iniciar sesión en `/admin/login` → enrolar QR (o ingresar código de 6 dígitos si ya tiene factor) → elevar a `aal2` y entrar a `/admin/dashboard`.
2. **Operaciones:** certificar/rechazar empresas en `/admin/empresas`, aprobar/rechazar personal en `/admin/verificaciones`, cancelar reserva por intervención (reembolso 100%) en `/admin/reservas`, gestionar catálogo en `/admin/servicios`. No ve `/admin/pagos`, `/admin/auditoria` ni `/admin/configuracion`.
3. **Soporte:** atender y resolver tickets en `/admin/soporte` (prioridad solo lectura), moderar reseñas en `/admin/resenas`.
4. **Finanzas:** ver pagos, emitir reembolsos, registrar liquidaciones, consultar conciliación diaria y ajustar comisión por empresa en `/admin/pagos` y `/admin/empresas`.
5. **Superadmin (Randy):** consultar `/admin/auditoria`, editar `/admin/configuracion`, y crear/gestionar administradores en `/admin/usuarios`.

## 3. Restablecimiento de contraseña (`/cuenta/recuperar` y `/cuenta/restablecer`)
1. Pedir enlace desde `/cuenta/recuperar` con un correo registrado (idealmente correo INTEC para verificar que Microsoft SafeLinks no consuma el token).
2. Abrir el enlace recibido → ver pantalla **Continuar** (sin consumir el token al abrir).
3. Pulsar **Continuar** → verificar que el token desaparece de la URL → crear nueva contraseña → confirmar redirección según rol y que las sesiones previas quedaron cerradas.
