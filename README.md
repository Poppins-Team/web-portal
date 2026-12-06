# Poppins · Portal Web para Empresas (Frontend MVP)

Portal web corporativo de **Poppins**, marketplace de servicios de limpieza residencial y organización en Santo Domingo, República Dominicana. En esta interfaz, las empresas certificadas gestionan sus reservas confirmadas con pago aprobado, asignan personal verificado, coordinan su agenda semanal, administran su catálogo de tarifas y consultan sus métricas y finanzas.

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
* **Estado Global y UI**: Zustand 5 (sesión, apertura/colapso de sidebar y notificaciones Toast)
* **Estilos**: Tailwind CSS 3 con tokens CSS dedicados y tipografía oficial Poppins
* **Iconografía**: Lucide React
* **Testing & QA**: Vitest + React Testing Library + jsdom

---

## Mapa de Rutas (W01 – W10)

| Código | Ruta | Descripción |
| :--- | :--- | :--- |
| **W01** | `/empresa/login` | Acceso de la persona responsable de la empresa (Supabase Auth). |
| **W02** | `/empresa/dashboard` | Resumen del negocio, KPIs principales y agenda breve del día. |
| **W03** | `/empresa/reservas` | Bandeja de reservas con filtro por estado y paginación del servidor (25 por página). |
| **W04** | `/empresa/reservas/:id` | Detalle de la reserva, cronología y asignación solo entre el personal sugerido por la API. |
| **W05** | `/empresa/agenda` | Agenda operativa (Día/Semana/Mes) con los cupos reales: alta, edición y baja. |
| **W06** | `/empresa/servicios` | Catálogo de servicios que la empresa ofrece, con su tarifa y duración. |
| **W07** | `/empresa/personal` | Directorio del equipo de limpieza con estado de verificación (VERIFICADO/PENDIENTE). |
| **W08** | `/empresa/ingresos` | Pagos y liquidaciones tal como los calcula la API (centavos → RD$ solo para mostrar). |
| **W09** | `/empresa/resenas` | Reputación corporativa, promedio auditado y testimonios de servicios completados. |
| **W10** | `/empresa/perfil` | Datos legales (solo lectura), datos comerciales editables y zonas de cobertura. |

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
│   │   ├── auth/               # W01 Acceso, registro de empresa y recuperación
│   │   ├── dashboard/          # W02 Indicadores y agenda breve
│   │   ├── bookings/           # W03 Bandeja y W04 Detalle/Asignación
│   │   ├── calendar/           # W05 Agenda semanal
│   │   ├── services/           # W06 Catálogo de tarifas
│   │   ├── staff/              # W07 Equipo de personal
│   │   ├── finances/           # W08 Pagos e ingresos
│   │   ├── reviews/            # W09 Reputación y reseñas
│   │   └── company-profile/    # W10 Perfil comercial
│   ├── hooks/                  # useRefresco (actualización al volver a la pestaña y cada 60 s)
│   ├── lib/api/                # Cliente HTTP, rutas, mapeos y tipos generados del contrato
│   ├── repositories/           # Contratos TypeScript y repositorios HTTP contra la API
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

## Reglas de Negocio

El portal **no calcula** montos, comisiones, reembolsos ni métricas: los entrega la API y el navegador solo les da formato.

1. **Confirmada = pago aprobado**: las reservas de la bandeja ya tienen el pago aprobado por la plataforma.
2. **Asignación verificada**: solo se ofrece el personal que la API devuelve en `personalSugerido` (verificado, activo, disponible y libre).
3. **Flujo operativo**: en camino, en ejecución y completada se registran desde la app del personal; el portal asigna, reasigna o cancela por falta de personal.
4. **Estados de la empresa**: `pendiente` solo ve Perfil; `suspendida` consulta sin poder modificar.
5. **Fechas**: todo se interpreta en la hora de Santo Domingo (America/Santo_Domingo); no hay fechas fijas.
6. **Reseñas**: solo corresponden a servicios completados; la empresa puede reportarlas.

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

## Contrato de la API

Los tipos se generan desde `contrato/openapi.yaml` con `npm run contrato:tipos` (ver `contrato/ORIGEN.md`). Las pruebas validan cada petición y respuesta contra ese contrato; el registro está en `docs/pruebas-conexion-api.md` y la lista de verificación manual en `docs/prueba-de-humo.md`.

---

## Publicar en Vercel

1. En Vercel: **Add New → Project**, importar `Poppins-Team/web-portal`. El *preset* Vite se detecta solo; `vercel.json` fija la compilación (`npm ci` / `npm run build` / `dist`), la reescritura de rutas profundas a `/index.html`, las cabeceras de seguridad y la caché de `/assets/*`.
2. Elegir la rama de producción que indique Randy.
3. Cargar las tres variables en **Settings → Environment Variables** (*Production* y *Preview*):
   - `VITE_API_URL` (dirección del backend con `https://`, sin `/api/v1` ni barra final)
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Pulsar **Deploy**. Comprobar que `/empresa/login`, `/admin/login` y `/cuenta/restablecer` abren, y que recargar `/empresa/reservas/abc` no devuelve 404.
5. Si cambia una variable de entorno: **Deployments → Redeploy** (Vite incrusta las variables al compilar).
