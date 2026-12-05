/**
 * Modelos de dominio del Backoffice Administrativo de Poppins (A01–A12 + Finanzas).
 * Alineados con docs/openapi.yaml (v1).
 */

export type AdminRole = 'superadmin' | 'operaciones' | 'soporte' | 'finanzas';

export type AdminPermission =
  | 'dashboard:view'
  | 'users:view'
  | 'users:manage'
  | 'users:manage_admins'
  | 'companies:view'
  | 'companies:certify'
  | 'companies:commission'
  | 'verifications:review'
  | 'bookings:view'
  | 'bookings:cancel'
  | 'catalog:view'
  | 'catalog:manage'
  | 'tickets:manage'
  | 'reviews:moderate'
  | 'finances:manage'
  | 'audit:view'
  | 'reports:view'
  | 'config:manage';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  title: string;
}

export type AccountRole = 'hogar' | 'responsable' | 'personal' | 'administrador';
export type AccountStatus = 'activa' | 'suspendida' | 'invitada';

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
  nombres?: string;
  apellidos?: string;
  email: string;
  phone?: string;
  role: AccountRole;
  adminLevel?: AdminRole | null;
  companyName?: string | null;
  zone: string;
  status: AccountStatus | null;
  createdAt: string;
  events: UserAccountEvent[];
}

export type CertificationStatus = 'pendiente' | 'certificada' | 'suspendida';

export interface AdminCompany {
  id: string;
  name: string;
  legalName?: string;
  rnc: string;
  zone: string;
  email: string;
  staffCount: number;
  completedJobs: number;
  rating: number;
  commissionRate?: number;
  status: CertificationStatus;
  submittedAt: string;
  lastReason?: string;
}

export type VerificationStatus = 'pendiente' | 'aprobada' | 'rechazada';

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
  documentId?: string;
  status: VerificationStatus;
  submittedAt: string;
  decisions: VerificationDecision[];
}

export interface CatalogCategory {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  activa: boolean;
}

export interface CatalogAddon {
  id: string;
  nombre: string;
  descripcion: string;
  precioSugeridoRD: number;
  activo: boolean;
}

export interface AdminServiceOffer {
  id: string;
  companyId: string;
  companyName: string;
  category: 'express' | 'profunda' | 'mudanza';
  name: string;
  durationHours: number;
  price: number;
  active: boolean;
}

export type TicketStatus = 'abierto' | 'en_proceso' | 'respondido' | 'resuelto';
export type TicketPriority = 'alta' | 'media' | 'baja';

export interface TicketMessage {
  id: string;
  senderRole: string;
  senderName: string;
  body: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  customerName: string;
  companyName: string;
  bookingId: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignee: string;
  createdAt: string;
  resolutionNote?: string;
  messages: TicketMessage[];
}

export type ReviewModerationStatus = 'visible' | 'reportada' | 'oculta';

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

export interface AdminPayment {
  id: string;
  bookingId: string;
  companyId: string;
  companyName: string;
  customerName: string;
  subtotalRD: number;
  itbisRD: number;
  totalRD: number;
  commissionRD: number;
  netRD: number;
  refundedRD: number;
  status: string;
  createdAt: string;
}

export interface PendingRefundItem {
  id: string;
  paymentId: string;
  bookingId: string;
  amountRD: number;
  reason: string;
  attempts: number;
  createdAt: string;
}

export interface ReconciliationSummary {
  fecha: string;
  totalPagos: number;
  montoCobradoRD: number;
  reembolsadoRD: number;
  comisionRD: number;
  netoRD: number;
  discrepancias: number;
}

export interface AdminConfigParams {
  comisionPorDefecto: number;
  itbis: number;
  penalidadConfirmada: number;
  penalidadEnCamino: number;
  toleranciaPuntualidadMinutos: number;
  slaHoras: {
    alta: number | null;
    media: number | null;
    baja: number | null;
  };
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
  categories: CatalogCategory[];
  addons: CatalogAddon[];
  catalog: AdminServiceOffer[];
  tickets: SupportTicket[];
  reviews: AdminReview[];
  payments: AdminPayment[];
  pendingRefunds: PendingRefundItem[];
  config: AdminConfigParams;
  audit: AuditEvent[];
}
