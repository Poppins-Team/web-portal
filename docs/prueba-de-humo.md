# Prueba de humo contra el backend publicado (`§7`)

Lista de verificación manual una vez que el backend esté publicado en Vercel y configuradas las variables (`VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) más `CORS_ORIGINS` y `Site URL` de Supabase.

## 0. Comprobación automática del backend
```bash
npm run probar-api -- https://<direccion-del-backend> --origen https://<direccion-del-portal>
```
**Esperado:** Todas las filas en `OK` y código de salida `0`.

## 1. Portal de empresa (`rol: responsable`)
1. **Empresa certificada:** iniciar sesión en `/empresa/login` → debe cargar `/empresa/dashboard`, `/empresa/reservas`, `/empresa/reservas/:id` (sin botones de avance móvil, con desglose de subtotal/ITBIS/comisión/neto), `/empresa/servicios` (solo Express, Profunda, Mudanza), `/empresa/personal` (estados `pendiente/aprobada/rechazada`), `/empresa/ingresos` y `/empresa/tickets`.
2. **Empresa pendiente:** iniciar sesión → aviso de empresa en revisión; solo consulta de perfil y documentos.
3. **Empresa suspendida:** iniciar sesión → aviso de empresa suspendida en modo solo lectura.
4. **Cuenta hogar/personal:** intentar entrar en `/empresa/login` → mensaje `"Esta cuenta es de la app Poppins. Inicia sesión desde tu teléfono."` y cierre de sesión.

## 2. Backoffice administrativo (`rol: administrador`, `aal2`)
1. **Enrolamiento y verificación TOTP:** iniciar sesión en `/admin/login` → enrolar QR (o ingresar código de 6 dígitos si ya tiene factor) → elevar a `aal2` y entrar a `/admin/dashboard`.
2. **Operaciones:** certificar/rechazar empresas en `/admin/empresas`, aprobar/rechazar personal en `/admin/verificaciones`, cancelar reserva por intervención (reembolso 100%) en `/admin/reservas`, gestionar catálogo en `/admin/servicios`. No ve `/admin/pagos`, `/admin/auditoria` ni `/admin/configuracion`.
3. **Soporte:** atender y resolver tickets en `/admin/soporte` (prioridad solo lectura), moderar reseñas en `/admin/resenas`.
4. **Finanzas:** ver pagos, emitir reembolsos, registrar liquidaciones, consultar conciliación diaria y ajustar comisión por empresa en `/admin/pagos` y `/admin/empresas`.
5. **Superadmin (Randy):** consultar `/admin/auditoria`, editar `/admin/configuracion`, y crear/gestionar administradores en `/admin/usuarios`.

## 3. Restablecimiento de contraseña (`/cuenta/recuperar` y `/cuenta/restablecer`)
1. Pedir enlace desde `/cuenta/recuperar` con un correo registrado (idealmente correo INTEC para verificar que Microsoft SafeLinks no consuma el token).
2. Abrir el enlace recibido → ver pantalla **Continuar** (sin consumir el token al abrir).
3. Pulsar **Continuar** → verificar que el token desaparece de la URL → crear nueva contraseña → confirmar redirección según rol y que las sesiones previas quedaron cerradas.
