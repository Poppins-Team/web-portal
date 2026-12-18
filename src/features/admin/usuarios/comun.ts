import type { TonoInsignia } from '@/components/ui/estadosInsignia';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import type { AccountRole, AccountStatus, AdminRole } from '../types';

/** Rol → texto de la insignia y de la ficha (`ROL` del prototipo). */
export const ROL_ETIQUETA: Record<AccountRole, string> = {
  hogar: 'Hogar',
  responsable: 'Responsable',
  personal: 'Personal',
  administrador: 'Administrador',
};

/** Texto de los chips de la lista (en plural, salvo «Hogar»). */
export const ROL_CHIP: Record<AccountRole, string> = {
  hogar: 'Hogar',
  responsable: 'Responsables',
  personal: 'Personal',
  administrador: 'Administradores',
};

/** Color del avatar de cada rol (`ROL_COLOR` del prototipo). */
export const ROL_COLOR: Record<AccountRole, string> = {
  hogar: '#C24E1F',
  responsable: '#720026',
  personal: '#CE4257',
  administrador: '#2A1418',
};

export const ROL_TONO: Record<AccountRole, TonoInsignia> = {
  administrador: 'neu',
  hogar: 'tang',
  personal: 'wine',
  responsable: 'info',
};

export const ROLES: AccountRole[] = ['hogar', 'responsable', 'personal', 'administrador'];

export const ESTADO_CUENTA: Record<AccountStatus, readonly [string, TonoInsignia]> = {
  activa: ['Activa', 'ok'],
  invitada: ['Invitada', 'info'],
  suspendida: ['Suspendida', 'bad'],
};

/** Tipo de teléfono → texto (`TEL_LBL`). */
export const TIPO_TEL: Array<[string, string]> = [
  ['movil', 'Móvil'],
  ['casa', 'Casa'],
  ['trabajo', 'Trabajo'],
];

export const ESTADO_INCIDENCIA: Record<string, readonly [string, TonoInsignia]> = {
  abierta: ['Abierta', 'warn'],
  en_revision: ['En revisión', 'tang'],
  resuelta: ['Resuelta', 'ok'],
};

export const DISPONIBILIDAD: Array<[string, string]> = [
  ['disponible', 'Disponible'],
  ['no_disponible', 'No disponible'],
  ['vacaciones', 'De vacaciones'],
];

export const DISPONIBILIDAD_ETIQUETA: Record<string, string> = Object.fromEntries(DISPONIBILIDAD);

/** Niveles que se pueden dar o cambiar: nunca `superadmin` (solo lo crea el script del servidor). */
export const NIVELES_ASIGNABLES: Array<Exclude<AdminRole, 'superadmin'>> = ['soporte', 'operaciones', 'finanzas'];

/** Texto de cada nivel al crear un administrador (`nuevo-admin`). */
export const DESCRIPCION_NIVEL: Array<[Exclude<AdminRole, 'superadmin'>, string]> = [
  ['operaciones', 'Empresas, reservas, usuarios y verificaciones'],
  ['soporte', 'Tickets, incidencias y avisos'],
  ['finanzas', 'Pagos, liquidaciones, comisiones y reportes'],
];

/**
 * «Permisos del nivel»: lista descriptiva de lo que puede hacer cada nivel. No sale de la API (`GET /yo` solo dice las capacidades de quien
 * inició sesión, no las de la cuenta que se mira), así que se escribe aquí. Se contrastó con `ADMIN_CAPABILITIES` del backend
 * (`src/domain/identity/authorization.ts`, rama `feature/poppins-backend-update`, c21f7e0) y la prueba `M07-V05` la vuelve a comparar con la
 * copia de esa tabla que usan las pruebas (`CAPACIDADES_SIMULADAS`): si el backend cambia un nivel, hay que actualizar las dos.
 */
export const PERMISOS_NIVEL: Record<AdminRole, string[]> = {
  superadmin: ['Todo el backoffice', 'Crear administradores', 'Cambiar niveles'],
  operaciones: ['Empresas', 'Verificaciones', 'Reservas', 'Usuarios', 'Personal de empresas', 'Catálogo y sectores', 'Soporte', 'Avisos', 'Pagos (lectura)', 'Reportes', 'Configuración (lectura)'],
  soporte: ['Empresas (lectura)', 'Reservas (lectura)', 'Usuarios (lectura)', 'Soporte', 'Avisos', 'Pagos (lectura)', 'Reportes', 'Configuración (lectura)'],
  finanzas: ['Empresas (lectura)', 'Reservas (lectura)', 'Pagos y finanzas', 'Comisiones', 'Cargos y abonos', 'Reportes', 'Configuración (lectura)'],
};

/** Entidad con la que la bitácora anota cada rol (`entityOf` del backend). */
export const ENTIDAD_BITACORA: Record<AccountRole, string> = {
  hogar: 'usuario',
  responsable: 'responsable_empresa',
  personal: 'personal',
  administrador: 'administrador',
};

export const PATRON_CORREO = '^[^\\s@]+@[^\\s@]+\\.[A-Za-z]{2,}$';
export const PATRON_TELEFONO = '^[0-9 ()+-]{7,20}$';
export const PATRON_CLAVE = '^(?=.*[A-Za-z])(?=.*\\d).{8,}$';

/** Tope de teléfonos por hogar (DEC-12); el servidor responde `409 phone_limit` al pasarse. */
export const MAX_TELEFONOS = 5;

/** Largo máximo de los nombres, tomado del contrato. */
export const LARGO_NOMBRE: number = RESTRICCIONES['PATCH /admin/cuentas/hogar/{id}'].campos.nombres.maxLargo;

export const esRol = (valor: string): valor is AccountRole => (ROLES as string[]).includes(valor);
