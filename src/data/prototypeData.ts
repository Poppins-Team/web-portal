export type RoleType = 'empresa' | 'admin';

export type PaneId =
  | 'e_dashboard'
  | 'e_solicitudes'
  | 'e_agenda'
  | 'e_personal'
  | 'e_metricas'
  | 'e_resenas'
  | 'a_dashboard'
  | 'a_empresas'
  | 'a_verificaciones'
  | 'a_pagos'
  | 'a_disputas'
  | 'a_reportes'
  | 'a_cuentas';

export interface NavItemConfig {
  id: PaneId;
  ic: string;
  t: string;
  n?: string;
  path: string;
}

export interface UserConfig {
  av: string;
  nm: string;
  rl: string;
}

export interface MetaConfig {
  kick: string;
  t: string;
  step: string;
  rf: string[];
  cu: string[];
  hu: string[];
  sow?: string[];
  crumb: string;
  d: string;
  notes: string[];
}

export const USER_CONFIG: Record<RoleType, UserConfig> = {
  empresa: { av: 'C', nm: 'CleanPro RD', rl: 'Empresa certificada' },
  admin: { av: 'R', nm: 'Randy Made', rl: 'Administrador' }
};

export const NAV_CONFIG: Record<RoleType, NavItemConfig[]> = {
  empresa: [
    { id: 'e_dashboard', ic: 'dash', t: 'Dashboard', path: '/empresa/dashboard' },
    { id: 'e_solicitudes', ic: 'req', t: 'Solicitudes', n: '5', path: '/empresa/solicitudes' },
    { id: 'e_agenda', ic: 'cal', t: 'Agenda', path: '/empresa/agenda' },
    { id: 'e_personal', ic: 'team', t: 'Personal', path: '/empresa/personal' },
    { id: 'e_metricas', ic: 'chart', t: 'Métricas', path: '/empresa/metricas' },
    { id: 'e_resenas', ic: 'star', t: 'Reseñas', path: '/empresa/resenas' }
  ],
  admin: [
    { id: 'a_dashboard', ic: 'dash', t: 'Dashboard', path: '/admin/dashboard' },
    { id: 'a_empresas', ic: 'biz', t: 'Empresas', path: '/admin/empresas' },
    { id: 'a_verificaciones', ic: 'shield', t: 'Verificaciones', n: '3', path: '/admin/verificaciones' },
    { id: 'a_pagos', ic: 'pay', t: 'Pagos', path: '/admin/pagos' },
    { id: 'a_disputas', ic: 'warn', t: 'Disputas', n: '5', path: '/admin/disputas' },
    { id: 'a_reportes', ic: 'rep', t: 'Reportes', path: '/admin/reportes' },
    { id: 'a_cuentas', ic: 'users', t: 'Cuentas', path: '/admin/cuentas' }
  ]
};

export const META_CONFIG: Record<PaneId, MetaConfig> = {
  e_dashboard: {
    kick: 'Panel Empresa',
    t: 'Dashboard',
    step: 'Resumen de operación',
    rf: ['RF-08'],
    cu: ['CU-08'],
    hu: ['HU-11'],
    sow: [],
    crumb: 'Empresa · Resumen de operación',
    d: 'Vista consolidada de la operación: solicitudes del día, ingresos, calificación y servicios en curso. Punto de partida del panel de gestión.',
    notes: ['KPIs operativos en tiempo real', 'Gráfico de ingresos y próximos servicios']
  },
  e_solicitudes: {
    kick: 'Panel Empresa',
    t: 'Solicitudes',
    step: 'Entrada de demanda',
    rf: ['RF-08', 'RF-02'],
    cu: ['CU-08'],
    hu: ['HU-10'],
    sow: [],
    crumb: 'Empresa · Solicitudes',
    d: 'Gestión de solicitudes entrantes de los hogares: aceptar, rechazar y asignar personal. Canaliza la demanda hacia la agenda.',
    notes: ['Aceptar / rechazar por solicitud', 'Filtros por estado']
  },
  e_agenda: {
    kick: 'Panel Empresa',
    t: 'Agenda',
    step: 'Planificación',
    rf: ['RF-04', 'RF-08'],
    cu: ['CU-08'],
    hu: ['HU-10'],
    sow: [],
    crumb: 'Empresa · Agenda',
    d: 'Tablero semanal de reservas confirmadas, capacidad de cupos y asignación de personal. Refleja las franjas que el hogar ve al agendar.',
    notes: ['Vista semana/día/mes', 'Capacidad y sin asignar']
  },
  e_personal: {
    kick: 'Panel Empresa',
    t: 'Personal',
    step: 'Equipo',
    rf: ['RF-01', 'RF-08'],
    cu: ['CU-08'],
    hu: ['HU-10'],
    sow: [],
    crumb: 'Empresa · Personal',
    d: 'Gestión del equipo de trabajadoras, su desempeño y su estado de verificación. El personal nuevo se envía al administrador para verificación de identidad.',
    notes: ['Estado de verificación por persona', 'Envío a verificación (admin)']
  },
  e_metricas: {
    kick: 'Panel Empresa',
    t: 'Métricas',
    step: 'Analítica',
    rf: ['RF-08'],
    cu: ['CU-08'],
    hu: ['HU-11'],
    sow: [],
    crumb: 'Empresa · Métricas',
    d: 'Reputación e ingresos: mezcla por categoría (Profunda/Express/Mudanza), tendencia de calificación y KPIs financieros, con exportación.',
    notes: ['Mezcla por categoría y tendencia', 'Exportación PDF / CSV']
  },
  e_resenas: {
    kick: 'Panel Empresa',
    t: 'Reseñas',
    step: 'Reputación',
    rf: ['RF-07'],
    cu: ['CU-08'],
    hu: ['HU-09'],
    sow: [],
    crumb: 'Empresa · Reseñas',
    d: 'Reseñas validadas recibidas y distribución de calificaciones. Cada reseña proviene de un servicio completado y afecta el promedio de la empresa.',
    notes: ['Solo reseñas de servicios completados', 'Distribución 1–5 y promedio']
  },
  a_dashboard: {
    kick: 'Panel Administrador',
    t: 'Dashboard',
    step: 'Supervisión',
    rf: [],
    cu: ['CU-08', 'CU-10'],
    hu: ['HU-14'],
    sow: ['SOW §12.1'],
    crumb: 'Administrador · Supervisión de la plataforma',
    d: 'Salud de la plataforma: empresas, hogares, GMV y disputas, con la cola de acciones pendientes (verificaciones, certificaciones y disputas).',
    notes: ['KPIs de plataforma', 'Cola de acciones pendientes']
  },
  a_empresas: {
    kick: 'Panel Administrador',
    t: 'Empresas',
    step: 'Directorio',
    rf: [],
    cu: ['CU-08', 'CU-10'],
    hu: ['HU-14'],
    sow: ['SOW §12.1'],
    crumb: 'Administrador · Empresas',
    d: 'Directorio de empresas: certificar, gestionar, suspender. Solo las empresas certificadas aparecen a los hogares en la comparación.',
    notes: ['Certificar / suspender empresas', 'Filtro por estado']
  },
  a_verificaciones: {
    kick: 'Panel Administrador',
    t: 'Verificaciones',
    step: 'Confianza',
    rf: ['RF-01'],
    cu: ['CU-10'],
    hu: ['HU-14'],
    sow: ['SOW §12.1'],
    crumb: 'Administrador · Verificaciones',
    d: 'Cola de verificación de identidad del personal y certificación de empresas. Requisito para operar; toda decisión queda registrada.',
    notes: ['Aprobar / rechazar con registro', 'Personal y empresas']
  },
  a_pagos: {
    kick: 'Panel Administrador',
    t: 'Pagos',
    step: 'Finanzas',
    rf: ['RF-05'],
    cu: ['CU-08'],
    hu: ['HU-14'],
    sow: ['SOW §12.1'],
    crumb: 'Administrador · Pagos',
    d: 'Supervisión de transacciones y conciliación por pasarela (Azul / CardNet), incluyendo reembolsos.',
    notes: ['Conciliación Azul / CardNet', 'Reembolsos y estados']
  },
  a_disputas: {
    kick: 'Panel Administrador',
    t: 'Disputas',
    step: 'Soporte',
    rf: ['RF-06'],
    cu: ['CU-10'],
    hu: ['HU-15'],
    sow: ['SOW §12.1'],
    crumb: 'Administrador · Disputas y soporte',
    d: 'Gestión de tickets de soporte, cancelaciones y moderación (HU-15). Iniciado el servicio, la resolución para el hogar es el ticket, no la cancelación.',
    notes: ['Tickets con prioridad / SLA', 'Moderación de reseñas']
  },
  a_reportes: {
    kick: 'Panel Administrador',
    t: 'Reportes',
    step: 'Analítica',
    rf: [],
    cu: ['CU-08'],
    hu: ['HU-14'],
    sow: ['SRS §10.1'],
    crumb: 'Administrador · Reportes',
    d: 'Reportes MVP: ingresos y GMV, mezcla por categoría y tendencia de calidad de la plataforma, con exportación.',
    notes: ['Reportes MVP exportables', 'Ingresos, mezcla y calidad']
  },
  a_cuentas: {
    kick: 'Panel Administrador',
    t: 'Cuentas',
    step: 'Usuarios',
    rf: ['RF-01'],
    cu: ['CU-10'],
    hu: ['HU-14'],
    sow: ['SOW §12.1'],
    crumb: 'Administrador · Cuentas',
    d: 'Gestión de cuentas de hogares, empresas y administradores: estado, disputas asociadas y acciones administrativas.',
    notes: ['Gestión de los tres roles', 'Estados y disputas']
  }
};
