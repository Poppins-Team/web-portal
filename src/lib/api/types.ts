/**
 * Tipos de contrato REST alineados con docs/openapi.yaml (v1).
 */

export type UserRole = 'hogar' | 'responsable' | 'personal' | 'administrador';
export type AdminLevel = 'superadmin' | 'operaciones' | 'soporte' | 'finanzas';
export type AccountStatus = 'activa' | 'suspendida' | 'invitada';
export type CompanyStatus = 'pendiente' | 'certificada' | 'suspendida';
export type StaffVerificationStatus = 'pendiente' | 'aprobada' | 'rechazada';
export type BookingStatus =
  | 'agendada'
  | 'confirmada'
  | 'en_camino'
  | 'en_ejecucion'
  | 'completada'
  | 'cancelada';

export type TicketStatus = 'abierto' | 'en_proceso' | 'respondido' | 'resuelto';
export type TicketPriority = 'alta' | 'media' | 'baja';
export type TicketType =
  | 'problema_servicio'
  | 'cobro_incorrecto'
  | 'cancelacion'
  | 'calidad'
  | 'otro';

export type ReviewStatus = 'visible' | 'reportada' | 'oculta';

export interface YoEmpresaSummary {
  id: string;
  nombreComercial: string;
  razonSocial?: string;
  estado: CompanyStatus;
}

export interface YoResponse {
  rol: UserRole;
  idPerfil: string;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string | null;
  estadoCuenta: AccountStatus | null;
  empresa?: YoEmpresaSummary | null;
  estadoVerificacion?: StaffVerificationStatus | null;
  nivel?: AdminLevel | null;
}

export interface ApiDesglosePrecio {
  subtotalCentavos: number;
  itbisCentavos: number;
  totalCentavos: number;
  comisionCentavos?: number;
  netoCentavos?: number;
  tasaItbis?: number;
  tasaComision?: number;
}
