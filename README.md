# Poppins · Portal Web para Empresas (Frontend MVP)

Portal web corporativo de **Poppins**, marketplace de servicios de limpieza residencial y organización en Santo Domingo, República Dominicana. En esta interfaz, las empresas certificadas gestionan sus reservas confirmadas con pago aprobado, asignan personal verificado, coordinan su agenda semanal, administran su catálogo de tarifas y consultan sus métricas financieras locales.

---

### Identidad Visual y Paleta Oficial
El sistema visual se basa en la guía oficial de marca de Poppins (2026):
* **Wine Dark (`#4F000B`)**: Cabeceras, barra lateral persistente (Sidebar) y títulos principales.
* **Brand Red (`#720026`)**: Botones de acción primaria, enlaces activos e indicadores de estado confirmados.
* **Coral (`#CE4257`)**: Acentos destacados, badges de alerta y detalles secundarios.
* **Tangerine (`#FF7F51`)**: Gráficos semanales, badges operativos y estados "En camino".
* **Peach (`#FF9B54`)**: Acentos suaves, badges de personal pendiente y fondos tenues.
* **White (`#FFFFFF`) / Superficie (`#FBF9F9`)**: Tarjetas limpias, bordes sutiles (`#EBDCDC`) y fondos de lectura.
* **Tipografía**: `Poppins` (Google Fonts: 300, 400, 500, 600, 700).

---

## Tecnologías y Herramientas

* **Core**: React 18 + TypeScript + Vite 5
* **Enrutamiento**: React Router 6 con layouts jerárquicos y ErrorBoundary
* **Estado Global y UI**: Zustand 5 (control de sesión demo, apertura/colapso de sidebar y notificaciones Toast)
* **Estilos**: Tailwind CSS 3 con tokens CSS dedicados y tipografía oficial Poppins
* **Iconografía**: Lucide React
* **Testing & QA**: Vitest + React Testing Library + jsdom

---

## Mapa de Rutas (W01 – W10)

| Código | Ruta | Descripción |
| :--- | :--- | :--- |
| **W01** | `/empresa/login` | Pantalla de acceso con credenciales demo preconfiguradas. |
| **W02** | `/empresa/dashboard` | Resumen del negocio, KPIs principales y agenda breve del día. |
| **W03** | `/empresa/reservas` | Bandeja de reservas con filtros por estado, búsqueda en vivo y paginación. |
| **W04** | `/empresa/reservas/:id` | Detalle de orden, auditoría de eventos y asignación exclusiva de personal verificado. |
| **W05** | `/empresa/agenda` | Calendario operativo (vistas Día/Semana/Mes) y disponibilidad de cupos. |
| **W06** | `/empresa/servicios` | Catálogo de servicios con edición de tarifas y alternancia activo/inactivo. |
| **W07** | `/empresa/personal` | Directorio del equipo de limpieza con estado de verificación (VERIFICADO/PENDIENTE). |
| **W08** | `/empresa/ingresos` | Desglose financiero (Bruto, Comisión 15%, Neto) y gráfico semanal. |
| **W09** | `/empresa/resenas` | Reputación corporativa, promedio auditado y testimonios de servicios completados. |
| **W10** | `/empresa/perfil` | Información comercial de la empresa, RNC simulado y zonas de cobertura en Santo Domingo. |

---

## Estructura del Repositorio

```text
web-portal/
├── public/                     # Favicon e isotipo vectorial de Poppins
├── src/
│   ├── app/                    # Configuración del enrutador y App raíz
│   │   ├── App.tsx
│   │   └── routes.tsx
│   ├── assets/                 # Logotipo vectorial SVG oficial de Poppins
│   ├── components/             # Biblioteca UI genérica y reutilizable
│   │   ├── layout/             # PortalLayout, AuthLayout, Sidebar, Header, ErrorBoundary, NotFound
│   │   └── ui/                 # Button, Input, Select, DatePicker, DataTable, StatusBadge, etc.
│   ├── features/               # Vistas modulares W01 a W10
│   │   ├── auth/               # W01 Acceso demo
│   │   ├── dashboard/          # W02 Indicadores y agenda breve
│   │   ├── bookings/           # W03 Bandeja y W04 Detalle/Asignación
│   │   ├── calendar/           # W05 Agenda semanal
│   │   ├── services/           # W06 Catálogo de tarifas
│   │   ├── staff/              # W07 Equipo de personal
│   │   ├── finances/           # W08 Pagos e ingresos
│   │   ├── reviews/            # W09 Reputación y reseñas
│   │   └── company-profile/    # W10 Perfil comercial
│   ├── mocks/                  # Datos semilla (fixtures iniciales)
│   ├── repositories/           # Contratos TypeScript y adaptadores async con localStorage
│   ├── store/                  # Stores Zustand (Auth y UI)
│   ├── styles/                 # Tokens oficiales de marca y estilos globales
│   ├── tests/                  # Suite de pruebas unitarias y de integración Vitest
│   ├── types/                  # Modelos de dominio tipados
│   └── utils/                  # Formateo RD$, fechas en español y utilidades
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.ts
```

---

## Reglas de Negocio Implementadas

1. **RN-01 & RN-05 (Confirmada = Pago Aprobado)**: Las reservas que entran a la bandeja de la empresa ya cuentan con pago aprobado por la plataforma. La empresa no procesa cobros ni reconfirma transacciones.
2. **RN-04 (Asignación Verificada)**: Solo el personal con estado `VERIFICADO` puede ser seleccionado para atender reservas. Personal en estado `PENDIENTE` o `SUSPENDIDO` permanece deshabilitado.
3. **Flujo Operativo**: Las reservas transicionan secuencialmente: `CONFIRMADA` → `EN CAMINO` (requiere personal verificado) → `EN EJECUCIÓN` → `COMPLETADA`.
4. **RN-07 (Inmutabilidad de Reservas)**: La edición de una tarifa en el catálogo de servicios aplica estrictamente a futuras órdenes; las reservas históricas o activas conservan su precio congelado.
5. **Cálculo Financiero**: Deducción exacta del 15% de comisión de intermediación de la plataforma (`Neto = Bruto - 15%`).
6. **RN-02 (Reseñas Verificadas)**: Las opiniones y calificaciones corresponden únicamente a servicios en estado `COMPLETADA`.

---

## Instalación y Ejecución

### Prerrequisitos
* Node.js v18+ o v20+ / v22+
* npm v9+ o v10+

### Comandos

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor de desarrollo local
npm run dev

# 3. Ejecutar pruebas automatizadas
npm test

# 4. Compilar proyecto para producción
npm run build
```

---

## Credenciales Demo de Prueba

* **Correo**: `empresa@demo.test`
* **Contraseña**: `demo123`
* *(Cualquier ingreso no vacío es aceptado en el modo demostración local)*.

---

## Restablecimiento del Escenario

En cualquier momento es posible restaurar el estado original del escenario de prueba (eliminando alteraciones temporales y resembrando los datos iniciales) haciendo clic en el botón **"Restablecer demo"** en la barra lateral o en el encabezado.


## Publicar en Vercel

1. En Vercel: **Add New → Project**, importar `Poppins-Team/web-portal`. El *preset* Vite se detecta solo; `vercel.json` fija la compilación (`npm ci` / `npm run build` / `dist`), la reescritura de rutas profundas a `/index.html`, las cabeceras de seguridad y la caché de `/assets/*`.
2. Elegir la rama de producción que indique Randy.
3. Cargar las tres variables en **Settings → Environment Variables** (*Production* y *Preview*):
   - `VITE_API_URL` (dirección del backend con `https://`, sin `/api/v1` ni barra final)
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Pulsar **Deploy**. Comprobar que `/empresa/login`, `/admin/login` y `/cuenta/restablecer` abren, y que recargar `/empresa/reservas/abc` no devuelve 404.
5. Si cambia una variable de entorno: **Deployments → Redeploy** (Vite incrusta las variables al compilar).
