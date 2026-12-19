# Prueba de humo contra el backend publicado (`§7`)

Lista de verificación manual una vez que el backend esté publicado en Vercel y configuradas las variables (`VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) más `CORS_ORIGINS` y `Site URL` de Supabase. Para la landing, `VITE_APK_ANDROID_URL` con el enlace https del APK piloto.

## 0. Comprobación automática del backend
```bash
npm run probar-api -- https://<direccion-del-backend> --origen https://<direccion-del-portal>
```
**Esperado:** Todas las filas en `OK` y código de salida `0`.

> **Estado:** este recorrido no se ha podido ejecutar contra el backend publicado desde el entorno de desarrollo (no hay credenciales). Las pruebas automáticas (`npm test`) usan una API falsa validada contra `contrato/openapi.yaml`; esta lista es lo que debe confirmar una persona con cuentas reales antes de dar por cerrada la entrega.

**Criterio común en todas las pantallas:** sin filas vacías, sin `undefined`/`NaN`/`null` en pantalla, sin errores 400 en la consola de red, montos con formato RD$ (la API manda centavos) y, si una consulta falla, un mensaje de error con **Reintentar** (nunca ceros ni listas vacías).

## 1. Portal de empresa (`rol: responsable`)

Hacer cada recorrido con una cuenta real de ese estado. Marcar ✔ o anotar lo que falló, con la hora, para buscarlo en los registros.

### 1.1 Empresa certificada
1. **Entrada.** `/empresa/login` (panel de marca a la izquierda y formulario a la derecha; en el teléfono el panel se apila arriba; con correo o contraseña vacíos avisa «Escribe tu correo y tu contraseña.» y el ojo muestra la contraseña) → carga `/empresa/dashboard` con la campana de avisos (un punto cuando hay avisos sin leer; el número queda en su descripción accesible) y "Mi cuenta" en el encabezado. "Cerrar sesión" está al pie de la barra lateral; en pantallas angostas la barra se abre con el botón de menú y se cierra con un toque en el fondo.
2. **Panel.**
   - Si falta configurar algo, aparece "Primeros pasos para recibir reservas" con zonas, servicios con precio, personal aprobado y cupos de los próximos 30 días. Cada botón lleva a su sección. Cuando todo está listo, la tarjeta desaparece.
   - Mosaicos: «Servicios hoy», «Reservas por asignar», «Ingresos del mes», «Requieren revisión» (lleva a Reservas con ese filtro) y «Calificación». Cada bloque (mosaicos, categorías, indicadores, panel de atención, agenda, reservas recientes) carga por separado: si uno falla se ve «—» o un aviso con «Reintentar» y los demás siguen. Un clic en una reserva reciente abre su detalle.
   - «Servicios completados por categoría» muestra la dona con la lista y la frase de la categoría líder; «Indicadores del mes» muestra los anillos de puntualidad y de hogares que repiten, y el ticket promedio por reserva pagada.
3. **Reservas** (`/empresa/reservas`, M03-V03 y V04):
   - encabezado con el total real («N reservas de <empresa>»), tres mosaicos (Confirmadas, Requieren revisión, Completadas) y el botón «Ver en la agenda»;
   - cada chip de estado (Todas, **Agendadas**, Confirmadas, En camino, En ejecución, Completadas, Canceladas) muestra el total real que entrega la API con los mismos filtros; si un conteo falla, el chip queda sin número;
   - «Requieren revisión» (también con `?rev=1`) y **«Sin asignar»** (`sinPersonal=true`): activar uno de los dos con un personal escogido apaga el otro, porque la API rechaza combinarlos;
   - búsqueda por código o nombre del cliente (espera a que se deje de escribir y pide 2 caracteres), servicio, personal, **Desde** y **Hasta**;
   - recargar la página conserva los filtros; «Limpiar filtros» los limpia; error con «Reintentar»;
   - el nombre del servicio es el que tenía la reserva, aunque la categoría se haya renombrado o retirado.
4. **Detalle de reserva** (`/empresa/reservas/:id`, M03-V10 a V12).
   - Sin botones de avance móvil; desglose de subtotal, ITBIS, comisión y neto, con los porcentajes calculados de los montos de la API.
   - En una reserva **confirmada** se asigna desde «Personal sugerido» y se puede **reasignar con motivo (3 o más caracteres) aunque el personal no haya confirmado la recepción**. En camino o después, ya no; una **agendada** es solo de consulta (sin dirección completa, sin pago, sin asignar ni cancelar).
   - «Cancelar por falta de personal» solo aparece si está confirmada **y sin personal**; pide motivo y reembolsa el 100 %.
   - Si la API rechaza la acción (409), se ve el motivo en español debajo de los botones.
   - La cronología usa los hitos del servidor: creada, personal asignado, recepción confirmada, en camino, llegada, inicio y servicio completado.
   - «Abrir ticket» abre el panel «Crear ticket de soporte» con la reserva ya escogida (`POST /empresa/tickets`).
   - Una reserva marcada muestra «Requiere revisión» con su motivo.
5. **Servicios** (`/empresa/servicios`, M05-V03 y P01 a P06):
   - cuatro mosaicos (Servicios ofrecidos, Pausados, No ofrecidos, Adicionales ofrecidos) que coinciden con las tarjetas y la tabla; una tarjeta por categoría del catálogo con su estado, precio, duración, «Referencia de Poppins» (precio y duración que fija Poppins, BE-005) y tu descripción;
   - «Ofrecer este servicio» y «Editar precio y duración» abren el panel con la referencia, precio, duración (15 a 1440 min) y descripción (hasta 500); al guardar sale «Guardamos X.» y las reservas ya hechas conservan su precio;
   - interruptor «Pausado» (avisa «X queda pausado.» / «X vuelve a estar visible.») y «Dejar de ofrecer» con confirmación;
   - una categoría retirada aparece como «Retirada del catálogo» y solo permite dejar de ofrecerla (el diálogo avisa que ya no podrá volver a ofrecerla);
   - adicionales (tabla): ofrecer con precio, editar precio, pausar y quitar con confirmación;
   - «Solicitar una categoría» abre un ticket «Solicitud de categoría» que luego aparece en Soporte y avisa «Enviamos la solicitud. La verás en Tickets.»;
   - si la carga falla se ve el aviso con «Reintentar».
6. **Personal** (`/empresa/personal`, M06):
   - lista con mosaicos, búsqueda por nombre, correo o zona, chips de verificación y selector de disponibilidad (todo en la URL); cada fila abre la ficha;
   - «Agregar personal» (`/empresa/personal/nuevo`): alta con documentos y política vigente; «Guardar cambios» espera a que algo cambie y salir con cambios pide confirmación;
   - ficha (`/empresa/personal/:id`) con las pestañas Información general, Horario, Reservas (filtros y búsqueda por código), Verificación (historial y reenvío de documentos rechazados) y Acceso y cuenta (correo y contraseña de la app);
   - «Editar ficha», «Cambiar foto», suspender, reactivar y eliminar con confirmación. Con reservas vivas, el diálogo muestra la lista y lleva a la pestaña Reservas; no permite forzar.
7. **Usuarios del portal** (`/empresa/usuarios`, M06): lista de responsables con búsqueda y estado; «Invitar responsable» abre el panel lateral; sin marcar la casilla de política («Confirmo que el responsable invitado conoce y acepta la política de privacidad vigente») no deja enviar.
8. **Configuración de la empresa** (`/empresa/configuracion`, M15-V04 a V07; `/empresa/perfil` y sus `?tab=` redirigen aquí):
   - pestañas `?tab=perfil|zonas|liquidaciones|verificacion`. **Perfil:** logo (JPG o PNG hasta 2 MB, panel «Subir logo»), datos comerciales con barra «Cambios sin guardar» (descripción hasta 2000, contador visible; solo viajan los campos que cambiaron) y datos legales de solo lectura. **Zonas:** tarjetas con «Borrar»; si la zona tiene personal, el 409 se ve en el diálogo «No se puede borrar {zona}»; «Agregar zona» exige escoger un sector de la lista y avisa si ya está. **Cuenta para liquidaciones:** banco y número enmascarado, «Cambiar cuenta» pide el número dos veces. **Verificación:** línea de tiempo con el estado y los documentos enviados (solo nombres; ver brecha en `pr-m15-configuracion.md`).
   - con la empresa pendiente solo hay Perfil, Cuenta y Verificación (sin Zonas); suspendida, todo en solo lectura.
9. **Resto:**
   - agenda (`/empresa/agenda`):
     - vistas Día, Semana y Mes, con «Anterior», «Hoy» y «Siguiente»; la vista y la fecha quedan en la URL; los mosaicos (cupos abiertos, servicios programados, servicios sin personal) coinciden con lo que se ve;
     - «Abrir cupo» abre el panel «Abrir cupos»: marcar días con clic y arrastre, atajos del mes, horario, capacidad y resumen; crear varios días de una vez y comprobar que un día repetido se omite y que un 409 de un día deja los demás creados;
     - clic en un cupo abre «Editar cupo»: cambiar capacidad (no baja de los ocupados), cambiar horario, y «Eliminar cupo» solo se ofrece si no tiene reservas (si alguien reserva justo antes, el 409 se ve dentro del panel);
     - «Asignar todo» con reservas sin personal: se asignan las que tienen a alguien sugerido; el aviso final dice «Asignamos N de M» y nombra las que quedaron sin asignar con su motivo;
     - con la empresa suspendida: sin «Abrir cupo», panel de edición en solo lectura;
   - **Métricas** (`/empresa/metricas`, M11-V05): chips Semana, Mes, Trimestre y Todo (el periodo queda en la URL, `?periodo=`) y cada cambio vuelve a consultar; cuatro mosaicos (ingresos brutos con «netos», ticket promedio, puntualidad «N de M a tiempo» y recompra «N de M hogares») que coinciden con lo que calcula el backend; gráfica de barras de servicios completados por categoría y línea de calificación por semana (semanas sin reseñas en cero, con la nota). «Exportar reporte (CSV)» descarga el archivo del periodo activo (`formato=csv`). Un periodo sin datos muestra «Sin servicios» y «Sin reseñas», y las tasas sin medida salen «—»;
   - reseñas, ingresos y tickets;
   - **Avisos** (`/empresa/avisos`, M16-V05): subtítulo «N sin leer», chips Todos, Sin leer y Leídos con sus números reales (`?estado=sin_leer|leidos`, filtro `leida` de la API); punto de «Nuevo» y ícono por tipo; «Marcar como leído», «Marcar todos como leídos» y «Abrir» (marca y lleva a su sección); la campana baja con cada cambio; el paginador solo sale con más de 20 avisos;
   - **Mi cuenta** (`/empresa/cuenta`, M16-V06 a V08, `?tab=datos|acceso|sesiones`): encabezado con nombre, empresa, correo, teléfono, estado y «Miembro desde»; Datos (nombres y apellidos obligatorios, teléfono opcional con el patrón del contrato; vaciarlo lo borra); Correo y contraseña (el correo valida y rechaza el mismo; la contraseña activa el botón con las tres reglas y antes de cambiarla avisa «Se cerrarán todas tus sesiones, también esta» y, al confirmar, vuelve al login); Sesiones y «Cerrar otras sesiones» abren el diálogo de confirmación (envía `alcance: otras`; esta sesión sigue abierta).

### 1.2 Empresa pendiente
1. Al entrar, cualquier ruta lleva a Configuración (`/empresa/configuracion`), en solo lectura y con el aviso de revisión. No se piden las zonas.
2. Se ve el historial de verificación. Si el último envío fue rechazado, aparecen las observaciones y el formulario para reenviar los tres documentos.
3. Avisos y Mi cuenta siguen disponibles.

### 1.3 Empresa suspendida
Todo se puede consultar, pero no hay botones de edición: servicios sin interruptores activos y sin "Solicitar una categoría", y en el panel no aparece "Primeros pasos".

### 1.4 Política nueva
Con una cuenta cuya versión aceptada sea anterior a la vigente, solo se ve la pantalla de aceptación y no se carga nada más. Al aceptar, entra normal.

### 1.5 Cuenta que no es de empresa
Una cuenta de hogar o de personal en `/empresa/login` recibe "Esta cuenta es de la app Poppins. Inicia sesión desde tu teléfono." y se cierra la sesión.

## 2. Backoffice administrativo (`rol: administrador`, `aal2`)

**En cada lista:**
- pasar a la página 2 (25 por página), aplicar un filtro y recargar (filtros, orden y página viven en la URL);
- abrir un detalle: el panel lateral usa `?id=` y el enlace se puede compartir.

En Reservas, Verificaciones y Soporte, dejar la pestaña en segundo plano y volver: la lista se actualiza (también cada 60 s).

**Con cada nivel:**
- el menú solo muestra lo que su nivel puede ver;
- entrar por URL a una sección ajena muestra "Acceso restringido" y no hace peticiones;
- "Configuración → Lo que puede hacer tu nivel" coincide con la tabla de abajo.

### 2.1 Entrada (todos los niveles)
`/admin/login` (correo y contraseña) → `/admin/login/verificacion`: enrolar el QR (primera vez), o escribir el código de 6 dígitos en las seis casillas (se puede pegar el código completo) → `aal2` → `/admin/dashboard`. «Cancelar» vuelve a `/admin/login`; abrir `/admin/login/verificacion` sin haber iniciado sesión vuelve a `/admin/login`. Probar también la campana de avisos, Mi cuenta y "Cerrar sesión" (al pie de la barra lateral, con el nivel escrito completo: «Superadministrador», «Operaciones»…).

### 2.2 Qué ve y hace cada nivel

| Sección | Superadmin | Operaciones | Soporte | Finanzas |
|---|---|---|---|---|
| Dashboard | Los seis mosaicos, el gráfico, la dona, las seis alertas y las últimas reservas | Igual, sin la alerta de reembolsos | Sin «Verificaciones pendientes» ni reembolsos; con tickets y reseñas | Sin verificaciones, tickets ni reseñas; con reembolsos pendientes |
| Usuarios | Gestiona y crea administradores; elimina cuentas | Suspende, reactiva y edita credenciales | Solo consulta | No ve |
| Empresas | Certifica, suspende, reactiva | Certifica, suspende, reactiva | Solo consulta | Consulta y ajusta la comisión |
| Verificaciones | Aprueba y rechaza, ve documentos | Aprueba y rechaza, ve documentos | No ve | No ve |
| Reservas | Cancela por intervención | Cancela por intervención | Solo consulta | Solo consulta |
| Pagos | Reembolsos, liquidaciones, conciliación | Solo la lista | Solo la lista | Reembolsos, liquidaciones, conciliación |
| Catálogo | Gestiona | Gestiona | No ve | No ve |
| Soporte e incidencias | Atiende | Atiende | Atiende | No ve |
| Reseñas | Modera | Modera | Modera | No ve |
| Reportes | Sí | Sí | Sí | Sí |
| Bitácora e historial en detalles | Sí | No (aviso) | No (aviso) | No (aviso) |
| Configuración | Edita | Solo lectura | Solo lectura | Solo lectura |

### 2.3 Recorridos de esta entrega
1. **Catálogo** (superadmin u operaciones, `/admin/servicios`, M05-V01, V02 y P07 a P11):
   - mosaicos (Categorías activas, Retiradas, Adicionales) y pestañas «Categorías» y «Adicionales» (`?tab=`; el enlace antiguo `?vista=` sigue funcionando); «Sectores» ya no está aquí: pasó a Configuración (M15) y `?tab=sectores` redirige allí;
   - categorías: chips Todas / Activas / Retiradas con su cantidad real; «Nueva categoría» pide código (2 a 40: minúsculas, números o guion bajo) y nombre, y nace «Retirada» salvo que se elija Activa;
   - repetir un nombre o un código → el error aparece en el campo; al editar, el código no se puede cambiar;
   - «Retirar» y «Reactivar» piden confirmación; «Eliminar» solo está activo en una categoría retirada y, si una empresa o una reserva la usó, avisa que está en uso;
   - adicionales: buscador por nombre, «Nuevo adicional», «Renombrar» y «Eliminar»; si el adicional está en uso se abre «No se puede borrar X» (el servidor responde 409 `in_use`);
   - en el portal de la empresa que la ofrecía, aparece «Retirada del catálogo»;
   - sin `manage_catalog` (soporte y finanzas) se consulta sin botones de escritura.
2. **Suspender una empresa con reservas activas** (superadmin u operaciones):
   - escribir el motivo y "Suspender empresa" → se abre el diálogo con la lista de reservas y la empresa sigue certificada;
   - sin elegir, no avanza; con "Mantener" o "Cancelarlas y reembolsar" → la empresa queda suspendida;
   - con "Cancelarlas", sus reservas confirmadas aparecen canceladas y reembolsadas en Pagos.
3. **Personal con reservas asignadas** (Usuarios):
   - "Suspender" → diálogo con la lista y "Forzar y suspender";
   - "Eliminar" (solo superadmin) → "Forzar y eliminar";
   - después, esas reservas confirmadas aparecen con "Revisar" en Reservas y en el portal de la empresa.
4. **Requieren revisión:** la tarjeta del dashboard lleva a Reservas filtradas; la fila muestra "Revisar" y el detalle muestra el motivo.
5. **Solicitud de categoría:** el ticket que abrió la empresa aparece en Soporte con el tipo "Solicitud de categoría".
6. **Reservas del administrador** (`/admin/reservas`, M03-V01 y V02):
   - lista con filtros en la URL (código, empresa, servicio, desde, hasta, orden; la empresa se busca escribiendo al menos 2 letras, entre todas, y las no certificadas muestran su estado), chips con totales reales (incluye **Agendadas**) y «Requieren revisión» (`?rev=1` también); `?id=<id>` redirige al detalle;
   - «Nueva reserva» (solo con `manage_bookings`): panel con el ticket de un hogar, su dirección y método guardado, categoría, empresa certificada (se busca escribiendo al menos 2 letras; es obligatoria y Escape cierra las sugerencias sin cerrar el panel), cupo y adicionales; total estimado; el motivo (5 a 500) queda en la bitácora; `POST /admin/reservas` con `idTicket` e `Idempotency-Key`. Al crear, aviso «Creamos POP-…» y se abre el detalle. El mismo panel sale desde un ticket de Soporte.
7. **Detalle de reserva del administrador** (`/admin/reservas/:id`, M03-V05 a V09):
   - botones según el estado y `manage_bookings`: **Asignar/Reasignar** solo confirmada; **Editar instrucciones** mientras no esté completada ni cancelada; **Reprogramar** agendada o confirmada, con un ticket de la reserva (si no tiene, el panel lo explica); **Marcar como completada** y **Cancelar y reembolsar** solo con «Requiere revisión»; **Cancelar por intervención** confirmada o en camino (100 % de reembolso). Cada escritura pide motivo;
   - si el personal no puede en el horario nuevo, al reprogramar se avisa que perdió la asignación;
   - tarjetas «Servicio y ubicación», «Pago» (con liquidación), «Hitos» (los del servidor) e «Incidencias y tickets»; la bitácora de la reserva solo con `view_audit_log`; «Nueva incidencia» (panel lateral) con `support_operations`, solo en camino o en ejecución y con personal asignado;
   - los cupos de «Nueva reserva» y de «Reprogramar» muestran solo los que tienen lugar; desde un ticket de Soporte, «Reprogramar» abre el mismo panel con el ticket ya escogido.
8. **Usuarios del administrador** (`/admin/usuarios`, M07-V01):
   - cuatro números por rol y subtítulo con el total; filtros en la URL (búsqueda, estado, nivel, alta desde, orden y el chip de rol con su cuenta); «Ver» abre `/admin/usuarios/:rol/:id` (los enlaces viejos `?id=rol.id` llevan al perfil);
   - botones según el nivel: «Nuevo hogar» (`manage_households`), «Nuevo administrador» (`manage_admins`, solo superadmin), «Suspender» o «Reactivar» (`manage_accounts`; no a administradores) y «Eliminar» (`manage_accounts`, como suspender: superadmin y operaciones; las cuentas de administrador solo las elimina el superadmin y nunca el superadministrador). Soporte y finanzas no ven ninguno de los tres; operaciones no ve «Nuevo administrador»;
   - **Nuevo hogar:** motivo (5 a 500); si la respuesta trae `correoEnviado: false`, el aviso dice que el correo no salió. **Nuevo administrador:** contraseña de al menos 8 con letras y números; nunca ofrece superadministrador.
9. **Perfil de la cuenta** (`/admin/usuarios/:rol/:id`, M07-V02 a V14; las pestañas dependen del rol):
   - **Hogar:** Información general, Direcciones, Teléfonos, Métodos de pago, Reservas, Tickets, Incidencias, Credenciales e Historial. Editar datos del hogar (solo viajan los campos que cambiaron; vaciar el teléfono lo borra), direcciones con sector del catálogo, teléfonos (máximo 5, el principal no se borra; un sexto responde `phone_limit`), métodos de pago (solo se borran) y todo borrado con motivo;
   - **Personal:** «Editar ficha» (zona de su empresa, disponibilidad y servicios; al menos uno), «Ver empresa» y reservas por `idPersonal`; suspender con reservas asignadas abre el diálogo de «Forzar y suspender» (DEC-05). **Responsable:** «Editar datos» con motivo. **Administrador:** sin pestañas de reservas, tickets ni incidencias; «Suspender cuenta» deshabilitada;
   - **Credenciales:** solo correo, solo contraseña o los dos; antes de guardar sale «¿Cambiar las credenciales de …?» con Cancelar y Confirmar (sin campo de motivo: el contrato no lo acepta; el servidor lo deja en la bitácora como `editar_credenciales`). Cambiar la contraseña cierra todas sus sesiones. El nivel de un administrador lo cambia solo el superadmin («Ese ya es su nivel.» si no cambia);
   - **Foto y documentos** (personal, solo con `manage_staff`: superadmin y operaciones): «Cambiar foto» (JPG o PNG) y «Subir documentos» (cédula y antecedentes juntos, solo si la trabajadora no está verificada) abren un panel lateral con «Motivo del cambio» (5 a 500); sin imagen, sin los dos archivos o sin motivo no envía; si ya está verificada, el servidor responde 409 y el panel lo explica; soporte no ve los botones;
   - **Historial** solo con `view_audit_log` (superadmin): pide `GET /admin/bitacora?entidad&idEntidad`; las cuentas de administrador muestran además «Acciones registradas».
   - **Permisos del nivel** (perfil de un administrador): cada nivel lista lo que le da el backend (operaciones: Empresas, Verificaciones, Reservas, Usuarios, Personal de empresas, Catálogo y sectores, Soporte, Avisos, Pagos y Configuración en lectura, Reportes); el estado del administrador sale «—».

10. **Empresas del administrador** (`/admin/empresas`, M08-V01 a V16):
   - **Lista:** números por estado, búsqueda (2 o más caracteres), estado y orden en la URL; «Ver perfil» abre `/admin/empresas/:id` (los enlaces viejos `?id=` llevan al perfil). Soporte y finanzas no ven «Nueva empresa»;
   - **Nueva empresa:** motivo (5 a 500), sectores y responsable; un RNC repetido responde `duplicate_company`; si `correoEnviado` es falso el aviso lo dice;
   - **Perfil:** pestañas según la capacidad (Verificación solo si está pendiente; Historial solo superadmin). Certificar, rechazar (observaciones de al menos 10), suspender (si hay reservas futuras pide elegir «mantener o cancelar» y confirma otra vez), reactivar, comisión (sin motivo: «Guardar comisión» pide confirmar con «Este cambio queda registrado en la bitácora.»; vacía = tasa general) y subir documentos (los tres juntos). Reembolsar un pago pide monto (hasta lo no reembolsado) y motivo;
   - **Gestionar** (`manage_companies`): Datos, logo y zonas; Servicios y adicionales; Cupos; Personal; Responsables. Cada sección junta sus cambios y pide **un solo motivo** al guardar; si algo falla el reintento no repite lo ya guardado; salir con cambios pide confirmación. Cambiar la cuenta bancaria solo viaja si se escribe una nueva. Logo JPG o PNG de hasta 2 MB. Un cupo se borra al guardar. Mover a una trabajadora a una zona de otra empresa responde «Esa zona es de otra empresa y una trabajadora no cambia de empresa…»;
   - la lista trae la columna «Comisión» (el porcentaje propio o «General»); las reseñas llevan «Ver reserva» y no el código.

11. **Configuración del administrador** (`/admin/configuracion`, M15-V01 a V03 y P06 a P09; `?tab=cobro|sla|sectores`):
   - **Parámetros de cobro y SLA:** «Guardar cambios» queda desactivado hasta que algo cambie; pide confirmar («Aplica a las operaciones nuevas; las que ya existen no cambian») y **no** lleva motivo, porque el contrato no lo acepta (el servidor deja cada clave en la bitácora como `cambiar_parametro`). Sin `edit_settings` (todos menos superadmin) los campos son de solo lectura. Cobro: 0 a 100 y tolerancia entera de 0 a 1440; SLA: horas hasta 8760 o vacío.
   - **Sectores** (`manage_sectors`: superadmin y operaciones; los demás niveles no ven la pestaña): búsqueda, estado, provincia y paginación; «Nuevo sector» y «Editar» con motivo; «Desactivar» o «Reactivar» con «Motivo del cambio»; «Eliminar» con motivo y, si el sector está en uso (409 `has_history`), el diálogo «{sector} está en uso» ofrece desactivarlo. Un nombre repetido en la misma provincia avisa «Ese sector ya existe en esa provincia.».

12. **Avisos y Mi cuenta del administrador** (`/admin/avisos` y `/admin/cuenta`, M16-V01 a V04 y P02): la misma estructura que la empresa. En Avisos, «Abrir» solo sale cuando el nivel puede entrar a esa sección (finanzas no abre tickets). Mi cuenta muestra nivel y «Backoffice» en vez de teléfono y empresa, y Datos no pide teléfono (`PATCH /yo` lo rechaza para administradores).

13. **Reportes del administrador** (`/admin/reportes`, M11-V01 a V04; `view_reports`, o sea todos los niveles):
   - encabezado con dos fechas «Desde» y «Hasta» (por omisión, del día 1 del mes a hoy) y «Exportar CSV»; pestañas Ingresos, Reservas, Calificaciones y Empresas. Pestaña y fechas quedan en la URL (`?tab=&desde=&hasta=`) y cambiar de pestaña conserva las fechas; cambiar una fecha vuelve a consultar. Con «Desde» posterior a «Hasta» no consulta, avisa «Rango de fechas no válido» y desactiva el CSV;
   - **Ingresos:** cuatro mosaicos (pagos, ingreso bruto, comisión de Poppins, neto para empresas); tabla «Por categoría» con los números centrados bajo su encabezado y gráfico «Bruto por categoría» (escala redonda, montos «RD$15k» sin cortarse); «Por método de pago» solo si la API lo trae; «Ajustes del periodo» (cargos y abonos, aparte de los cobros);
   - **Reservas:** gráfico por estado y tabla «Detalle» con la insignia de cada estado; **Calificaciones:** línea con meses cortos y tabla «Por mes» con el mes en texto largo; **Empresas:** tabla por estado con insignias (Pendiente, Certificada, Suspendida);
   - «Exportar CSV» descarga el reporte de la pestaña activa con las fechas activas (`formato=csv`); sin datos cada pestaña muestra su vacío y, si la API falla, el error con «Reintentar».

14. **Verificaciones del administrador** (`/admin/verificaciones`, M09-V01 a V03 y P01 a P04; superadmin y operaciones):
   - **Lista:** cuatro números arriba (pendientes, empresas pendientes, aprobadas, rechazadas), buscador (nombre del personal o de la empresa, con espera de 300 ms), Tipo, «Enviada desde» y chips Todas, Pendientes, Aprobadas y Rechazadas con su número real; todo queda en la URL. La columna «Documentos» dice «N archivos» según lo que trae el envío; «Revisar» (pendientes) o «Ver» lleva a la revisión, igual que tocar la fila. Un enlace viejo con `?id=` lleva a la revisión;
   - **Revisión de personal** (`/admin/verificaciones/:id`): encabezado con tipo, empresa, estado de la empresa, documentos y fecha de decisión; «Ver» en Cédula o Antecedentes abre el visor lateral con «Abrir en pestaña nueva» (la URL firmada dura pocos minutos y la lectura queda en la bitácora). «Aprobar verificación» avisa «Aprobamos la verificación de …» y la pantalla pasa a mostrar el resultado; «Rechazar» sin observación (menos de 3 caracteres) marca el campo y avisa «Escribe la observación para rechazar.»; con observación avisa «Rechazamos la verificación de …» y el resultado muestra las observaciones;
   - **Revisión de empresa** (desde su fila): «Ver» en Póliza, Representante legal o RNC; «Aprobar verificación» certifica a la empresa y «Rechazar» la deja pendiente con las observaciones para la empresa. Un envío que ya no es el vigente (llegó otro más nuevo) se explica y no se decide. Un enlace viejo sin el id de la empresa muestra «Este enlace ya no sirve» con el botón para volver a la lista;
   - **Bitácora:** al final de la columna derecha, plegada; «Mostrar» la consulta (con `view_audit_log`) y «Ocultar» la pliega;
   - un nivel sin `certify_companies` no ve los botones de decisión y uno sin `view_verification_documents` no ve «Ver».

15. **Pagos y finanzas del administrador** (`/admin/pagos`, M10-V01 a V04 y P01 a P04; pestañas según el nivel):
   - **Pagos:** mosaicos del periodo (con `view_reports`), filtros (código, empresa, liquidación, fechas; la empresa se busca escribiendo al menos 2 letras y al entrar no se cargan empresas) y chips con número real; con `finance_operations`, marcar pagos aprobados y por liquidar muestra la barra «N pagos seleccionados» con «Quitar selección» y «Liquidar seleccionados»; el diálogo «Confirmar liquidación» muestra el total por empresa (avisa si alguna queda en negativo) y al confirmar aparece «Liquidación registrada».
   - **Reembolsar** (fila aprobada): monto parcial (hasta lo no reembolsado) y motivo; con un monto mayor avisa sin enviar.
   - **Conciliación diaria:** abre con ayer; «Consultar» otro día cerrado muestra mosaicos, diferencias con la pasarela y «Ajustes del día»; un día de hoy o futuro no se acepta.
   - **Reembolsos pendientes:** el número de la pestaña es el total de la cola; «Reintentar» pide el motivo y encola el reembolso (si el servidor responde que aún no se agotó, lo explica en el diálogo).
   - **Ajustes:** chips Todos, Cargos y Abonos, filtros y «Nuevo ajuste» (empresa con la misma barra de búsqueda, reserva opcional, cargo o abono, monto y motivo); «Anular» solo en los que están por liquidar. Finanzas ve todas las pestañas; operaciones y soporte no ven Ajustes ni Conciliación.

16. **Pagos e ingresos de la empresa** (`/empresa/ingresos`, M10-V05): periodo (Esta semana, Este mes, Todo el historial) que cambia mosaicos y tabla; franja «Neto por liquidar»; chips Todas, Por liquidar y Liquidadas; buscador por código desde 2 caracteres; «Exportar CSV» descarga todos los pagos con los filtros activos (no solo la página visible).

17. **Reseñas** (M12):
   - **Empresa** (`/empresa/resenas`): promedio, total y barras por estrellas; chips con número real («1–2 estrellas» junta las dos) y orden, ambos en la URL; el código lleva a la reserva; «Reportar» sin motivo marca el campo; con motivo avisa «Reportamos la reseña.» y la fila pasa a «Reportada»; con la empresa suspendida no hay «Reportar».
   - **Administrador** (`/admin/resenas`; superadmin, operaciones y soporte): cuatro números con el promedio general; filtros y chips en la URL; «Buscar empresa» no consulta con 1 carácter; desde 2 sugiere hasta 8 (nombre, razón social, RNC o correo; las tildes cuentan), al escoger filtra sus reseñas, al recargar sigue mostrando la empresa y la X quita el filtro (flechas, Enter, Escape y `/`); «Ocultar» y «Dejar visible» piden «Motivo del cambio» (5 a 500) y explican en una línea el efecto, avisan y actualizan lista y números; «Ver reserva» abre la reserva y tocar la reseña abre su detalle.

18. **Soporte y tickets** (M13):
   - **Administrador** (`/admin/soporte`): las pestañas muestran lo pendiente; los filtros y chips consultan al servidor y quedan en la URL; `?sla=vencido` abre filtrado; escoger un ticket muestra su conversación y «Ver reserva»; «Asignarme el ticket», «Enviar respuesta», «Tipo y prioridad» (pide motivo y recalcula el SLA), «Marcar resuelto» y «Reabrir» avisan y actualizan lista y números; «Nuevo ticket» busca un hogar o un responsable desde 2 letras. Con `manage_bookings` siguen «Nueva reserva» y «Reprogramar».
   - **Incidencias del personal:** la acción de la fila confirma sin abrir el panel; «Registrar incidencia» solo ofrece reservas en camino o en ejecución.
   - **Enviar aviso:** sin destinatario, título o mensaje no sale; antes de enviar pide el motivo. Finanzas no ve la pestaña.
   - **Empresa** (`/empresa/tickets`): chips y búsqueda del servidor, respuesta, ticket resuelto sin respuesta y «Nuevo ticket» con la lista de reservas; con la empresa suspendida no se puede escribir.

19. **Auditoría** (M14, `/admin/auditoria`; solo superadmin):
   - Los filtros (entidad, acción, administrador, desde, hasta, ID de registro) consultan al servidor y quedan en la URL; «Hasta» incluye ese día; «Limpiar filtros» los quita.
   - La columna «Registro» muestra el nombre de empresas, reservas, tickets, cuentas, sectores y categorías; una cuenta anonimizada muestra «—».
   - La acción se lee en pasado («Cambió la comisión»), igual que en el historial de la cuenta o la empresa, y los campos de «Antes y después» salen con nombre legible («Teléfono», no `telefono`); el dinero sale en RD$ y los estados con su nombre. El historial del perfil de una cuenta y de una empresa, y el de los paneles de reserva, pago, reseña, incidencia y ticket, se leen igual. Verdadero/falso sale como «Sí»/«No» y las fechas en el formato del portal; los horarios del personal, un día por línea.
   - «Antes y después» y el motivo coinciden con el cambio hecho (p. ej. una edición de teléfono); pegar el identificador de un registro deja solo sus eventos.
   - Los demás niveles no ven «Auditoría» y la ruta muestra «Acceso restringido».

### 2.4 Landing (`/`, sin sesión)
- "Descargar para Android" descarga el APK piloto. Si `VITE_APK_ANDROID_URL` no está configurada, muestra "El APK de Android estará disponible pronto".
- iOS dice "Próximamente" y no es un enlace.
- Las tarifas de muestra dicen "Precios de ejemplo".

## 3. Restablecimiento de contraseña (`/cuenta/recuperar` y `/cuenta/restablecer`)
0. En `/cuenta/recuperar`, al enviar aparece el aviso verde «Si el correo tiene una cuenta, te llegará el enlace en unos minutos.» y el formulario sigue visible.
1. Pedir enlace desde `/cuenta/recuperar` con un correo registrado (idealmente correo INTEC para verificar que Microsoft SafeLinks no consuma el token).
2. Abrir el enlace recibido → ver pantalla **Continuar** (sin consumir el token al abrir).
3. Pulsar **Continuar** → verificar que el token desaparece de la URL → crear nueva contraseña → confirmar redirección según rol y que las sesiones previas quedaron cerradas.

## 4. Registro de empresa (`/empresa/registro`)
1. Completar los datos, elegir al menos una zona en el buscador (sale de `GET /catalogo/sectores`; cada zona queda como chip con su botón de quitar), el responsable y la contraseña (las tres reglas se marcan en vivo), adjuntar los tres documentos (RNC, póliza y representante legal; hasta 5 MB cada uno) y aceptar la política.
2. «Enviar solicitud» → `/empresa/registro/enviado` (con el número de expediente). Entrar con ese correo y contraseña: la empresa queda pendiente (§1.2).
3. Sin zonas, sin aceptar la política o con un RNC que no tenga 9 u 11 dígitos, los avisos salen sin llamar a la API; un correo o RNC ya registrado se ve con el motivo de la API.
