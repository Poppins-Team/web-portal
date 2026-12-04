/**
 * Modelos de dominio del Backoffice Administrativo de Poppins (A01–A12).
 * 100% frontend de demostración con datos ficticios de Santo Domingo.
 */

export type AdminRole = 'SOPORTE' | 'SUPERVISOR' | 'SUPERADMIN';

export type AdminPermission =
  | 'dashboard:view'
  | 'tickets:manage'
  | 'bookings:view'
  | 'companies:view'
  | 'companies:certify'
  | 'verifications:review'
  | 'reviews:moderate'
  | 'users:view'
  | 'users:suspend'
  | 'catalog:view'
  | 'catalog:config'
  | 'audit:view'
  | 'audit:view_all'
  | 'reports:view'
  | 'config:manage';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  title: string;
}

export type AccountStatus = 'ACTIVA' | 'SUSPENDIDA' | 'INACTIVA';

export interface UserAccountEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  reason: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  type: 'Hogar' | 'Empresa';
  zone: string;
  status: AccountStatus;
  createdAt: string;
  events: UserAccountEvent[];
}

export type CertificationStatus =
  | 'PENDIENTE'
  | 'EN_REVISION'
  | 'CERTIFICADA'
  | 'RECHAZADA'
  | 'SUSPENDIDA';

export interface AdminCompany {
  id: string;
  name: string;
  rnc: string;
  zone: string;
  email: string;
  staffCount: number;
  completedJobs: number;
  rating: number;
  status: CertificationStatus;
  submittedAt: string;
  lastReason?: string;
}

export type VerificationStatus = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

export interface VerificationDecision {
  id: string;
  timestamp: string;
  actor: string;
  status: VerificationStatus;
  observation: string;
}

export interface IdentityVerification {
  id: string;
  staffName: string;
  companyId: string;
  companyName: string;
  zone: string;
  documentType: string;
  documentPreviewLabel: string;
  status: VerificationStatus;
  submittedAt: string;
  decisions: VerificationDecision[];
}

export interface AdminServiceOffer {
  id: string;
  companyId: string;
  companyName: string;
  category: 'Express' | 'Profunda' | 'Mudanza';
  name: string;
  durationHours: number;
  price: number;
  active: boolean;
}

export type TicketStatus =
  | 'ABIERTO'
  | 'EN_ATENCION'
  | 'ESCALADO'
  | 'RESUELTO'
  | 'CERRADO';

export type TicketPriority = 'BAJA' | 'MEDIA' | 'ALTA';

export interface TicketMessage {
  id: string;
  senderRole: 'CLIENTE' | 'EMPRESA' | 'SOPORTE' | 'SUPERVISOR' | 'SISTEMA';
  senderName: string;
  body: string;
  timestamp: string;
}

export interface RefundRequestDemo {
  id: string;
  requestedAt: string;
  requestedBy: string;
  reason: string;
  status: 'SIMULACION_PENDIENTE_POLITICA';
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: 'Incidencia' | 'Reclamo' | 'Cancelación' | 'Consulta';
  customerName: string;
  companyName: string;
  bookingId: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignee: string;
  createdAt: string;
  resolutionNote?: string;
  refundDemo?: RefundRequestDemo;
  messages: TicketMessage[];
}

export type ReviewModerationStatus = 'PUBLICADA' | 'REPORTADA' | 'OCULTA';

export interface AdminReview {
  id: string;
  companyId: string;
  companyName: string;
  bookingId: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
  status: ReviewModerationStatus;
  reportReason?: string;
  moderationReason?: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  entityType: string;
  entityId: string;
  entityLabel: string;
  before?: string;
  after?: string;
  reason: string;
}

export interface AdminStoreSnapshot {
  version: number;
  users: UserAccount[];
  companies: AdminCompany[];
  verifications: IdentityVerification[];
  catalog: AdminServiceOffer[];
  tickets: SupportTicket[];
  reviews: AdminReview[];
  audit: AuditEvent[];
}
