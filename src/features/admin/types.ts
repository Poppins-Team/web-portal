/**
 * Modelos de interfaz del backoffice administrativo de Poppins. Se construyen en `services.ts` a
 * partir de los tipos generados del contrato; los montos llegan en centavos y aquí se guardan en RD$
 * solo para mostrarlos (sin sumas ni cálculos en el navegador).
 */
import type { Page } from '@/types';

export type { Page };

export type AdminRole = 'superadmin' | 'operaciones' | 'soporte' | 'finanzas';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  title: string;
  /** Capacidades que devolvió `GET /yo` (DEC-09): la única fuente de permisos del portal. */
  capacidades: string[];
  nombres: string;
  apellidos: string;
  /** «Miembro desde» (BE-001) y estado de la cuenta, de `GET /yo`. */
  fechaCreacion?: string;
  estadoCuenta?: string;
  /** El backend no las manda a los administradores hoy; si llegan, se respeta la re-aceptación (TRANS-011). */
  versionPoliticaVigente?: string;
  versionPoliticaAceptada?: string;
}

/* ---------------------------------- Cuentas ---------------------------------- */
export type AccountRole = 'hogar' | 'responsable' | 'personal' | 'administrador';
export type AccountStatus = 'activa' | 'suspendida' | 'invitada';

export interface UserAccount {
  id: string;
  role: AccountRole;
  name: string;
  email: string;
  status: AccountStatus | null;
  adminLevel: AdminRole | null;
  companyId: string | null;
  companyName: string | null;
  createdAt: string;
}

export interface UserAccountDetail extends UserAccount {
  firstNames: string;
  lastNames: string;
  phone: string | null;
  totalBookings: number;
  tickets: { id: string; code: string; type: string; priority: string; status: string; bookingId: string | null; createdAt: string }[];
  incidents: { id: string; bookingId: string; type: string; status: string; createdAt: string }[];
}

/* ----------------------------- Hogares (Y3, G3) ----------------------------- */
export interface HouseholdAddress {
  id: string;
  alias: string | null;
  street: string;
  sector: string;
  city: string;
  main: boolean;
  /** Nulo si la dirección es solo texto (D-4). */
  sectorId: string | null;
}

export type PhoneType = 'movil' | 'casa' | 'trabajo';

export interface HouseholdPhone {
  id: string;
  number: string;
  type: PhoneType;
  main: boolean;
}

/** Enmascarado por el servidor: nunca llega el token ni el número completo. */
export interface HouseholdPaymentMethod {
  id: string;
  type: 'tarjeta_credito' | 'tarjeta_debito' | 'transferencia';
  brand: string | null;
  lastDigits: string | null;
  expiry: string | null;
  isDefault: boolean;
}

/* ---------------------------------- Empresas ---------------------------------- */
export type CertificationStatus = 'pendiente' | 'certificada' | 'suspendida';

export interface AdminCompany {
  id: string;
  legalName: string;
  name: string;
  rnc: string;
  status: CertificationStatus;
  certifiedAt: string | null;
  createdAt: string;
  pendingVerification: boolean;
  rating: number;
  totalReviews: number;
  /** BE-002: personal de la empresa (`totalPersonal`). */
  staffCount: number;
  /** BE-018: tasa propia (%); `null` = la comisión general de la configuración. */
  commissionRate: number | null;
}

export type VerificationStatus = 'pendiente' | 'aprobada' | 'rechazada';

export interface CompanyVerification {
  id: string;
  status: VerificationStatus;
  observations: string | null;
  submittedAt: string;
  decidedAt: string | null;
  documents: { id: string; type: string }[];
}

export interface AdminCompanyDetail extends AdminCompany {
  email: string;
  phone: string;
  address: string;
  description: string | null;
  zones: { id: string; zone: string; province: string }[];
  responsibles: { id: string; name: string; email: string; status: string }[];
  verifications: CompanyVerification[];
  /** Banco de la cuenta para liquidaciones; el número solo llega enmascarado (`•••• 4821`). */
  bank: string | null;
  maskedAccountNumber: string | null;
  logoUrl: string | null;
}

/** BE-015: totales del filtro de `GET /admin/pagos` (todas las páginas), en RD$. */
export interface AdminPaymentsSummary {
  grossRD: number;
  commissionRD: number;
  netRD: number;
  refundedRD: number;
  count: number;
}

/* ------------------------------- Verificaciones ------------------------------- */
export interface VerificationRow {
  kind: 'empresa' | 'personal';
  id: string;
  subjectId: string;
  name: string;
  companyId: string;
  companyName: string;
  status: VerificationStatus;
  submittedAt: string;
  decidedAt: string | null;
  /** BE-003: los documentos del envío (solo el tipo; la URL firmada se pide aparte y deja bitácora). */
  documents: { type: string }[];
}

export interface StaffVerificationDetail {
  id: string;
  status: VerificationStatus;
  observations: string | null;
  submittedAt: string;
  decidedAt: string | null;
  current: boolean;
  staff: { id: string; name: string; email: string; verificationStatus: string; accountStatus: string };
  company: { id: string; name: string; status: CertificationStatus };
  documents: { id: string; type: string }[];
  history: { id: string; status: VerificationStatus; observations: string | null; submittedAt: string; decidedAt: string | null }[];
}

/* ---------------------------------- Reservas ---------------------------------- */
export type AdminBookingStatus = 'agendada' | 'confirmada' | 'en_camino' | 'en_ejecucion' | 'completada' | 'cancelada';

export interface AdminBookingRow {
  id: string;
  code: string;
  status: AdminBookingStatus;
  dateTime: string;
  createdAt: string;
  companyId: string;
  companyName: string;
  category: string;
  sector: string;
  totalRD: number;
  /** DEC-06: el servidor la marcó por atraso; no cambia el estado. */
  requiresReview: boolean;
  reviewReason: string | null;
}

export interface AdminBookingDetail extends AdminBookingRow {
  householdId: string;
  address: { alias: string | null; street: string | null; sector: string; city: string | null };
  rooms: number | null;
  notes: string | null;
  cancelReason: string | null;
  breakdown: {
    categoryRD: number;
    addons: { name: string; priceRD: number }[];
    subtotalRD: number;
    itbisRD: number;
    totalRD: number;
  };
  payment: {
    status: string;
    method: string;
    chargedRD: number;
    commissionRD: number;
    netRD: number;
    refundedRD: number;
    settlement: 'por_liquidar' | 'liquidada';
    reference: string | null;
    date: string | null;
  } | null;
  staff: { id: string; name: string; assignedAt: string | null; receptionConfirmedAt: string | null } | null;
  arrivedAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  milestones: { event: string; etaMinutes: number | null; date: string }[];
  incidents: { id: string; type: string; status: string; createdAt: string }[];
  tickets: { id: string; code: string; type: string; priority: string; status: string; createdAt: string }[];
}

/* ---------------------------------- Catálogo ---------------------------------- */
export interface CatalogCategory {
  id: string;
  name: string;
  /** Identificador estable; se fija al crear y no cambia. */
  code: string | null;
  /** `false` = retirada: no se puede ofrecer ni reservar, pero las reservas pasadas conservan su nombre. */
  active: boolean;
  /** Posición en el catálogo (menor primero). */
  order: number | null;
  description: string | null;
  referencePriceRD: number | null;
  referenceMinutes: number | null;
  createdAt: string;
}

export interface CatalogAddon {
  id: string;
  name: string;
}

/* ---------------------------------- Soporte ---------------------------------- */
export type TicketStatus = 'abierto' | 'en_proceso' | 'respondido' | 'resuelto';
export type TicketPriority = 'alta' | 'media' | 'baja';
export type TicketKind = 'problema_servicio' | 'cobro_incorrecto' | 'cancelacion' | 'calidad' | 'otro' | 'solicitud_categoria';

export interface SupportTicketRow {
  id: string;
  code: string;
  type: TicketKind;
  priority: TicketPriority;
  status: TicketStatus;
  bookingId: string | null;
  slaDueAt: string | null;
  createdAt: string;
  updatedAt: string;
  openedBy: 'hogar' | 'empresa';
  assignedAdminId: string | null;
  /** BE-004: la empresa del responsable o la de la reserva del ticket de un hogar; `null` si no hay. */
  company: { id: string; name: string } | null;
}

export interface TicketMessage {
  id: string;
  author: 'hogar' | 'empresa' | 'soporte';
  body: string;
  timestamp: string;
}

export interface SupportTicketDetail extends SupportTicketRow {
  /** Hogar que abrió el ticket (`idUsuario`); `null` si lo abrió la empresa. */
  householdId: string | null;
  resolution: string | null;
  resolvedAt: string | null;
  messages: TicketMessage[];
}

/* ---------------------------------- Reseñas ---------------------------------- */
export type ReviewModerationStatus = 'visible' | 'reportada' | 'oculta';

export interface AdminReview {
  id: string;
  bookingId: string;
  companyId: string;
  companyName: string;
  rating: number;
  comment: string | null;
  tags: string[];
  status: ReviewModerationStatus;
  createdAt: string;
  /** BE-008: motivo que escribió la empresa al reportarla. */
  reportReason: string | null;
  reportedAt: string | null;
}

/* ---------------------------------- Incidencias ---------------------------------- */
export type IncidentStatus = 'abierta' | 'en_revision' | 'resuelta';
export type IncidentType = 'acceso_denegado' | 'cliente_ausente' | 'condiciones_inseguras' | 'dano_material' | 'otro';
export interface AdminIncident {
  id: string;
  bookingId: string;
  bookingCode: string;
  type: IncidentType;
  description: string | null;
  status: IncidentStatus;
  createdAt: string;
  resolvedAt: string | null;
  staffName: string;
  companyId: string;
  companyName: string;
}

/* ---------------------------------- Finanzas ---------------------------------- */
export type PaymentStatus = 'pendiente' | 'aprobado' | 'rechazado' | 'reembolsado';
export type SettlementStatus = 'por_liquidar' | 'liquidada';

export interface AdminPayment {
  id: string;
  bookingId: string;
  bookingCode: string;
  companyId: string;
  companyName: string;
  status: PaymentStatus;
  settlement: SettlementStatus;
  method: string;
  chargedRD: number;
  commissionRD: number;
  netRD: number;
  refundedRD: number;
  transactionAt: string | null;
  createdAt: string;
}

export interface AdminPaymentDetail extends AdminPayment {
  reference: string | null;
  bookingStatus: string;
  settledAt: string | null;
  attempts: { reference: string | null; result: string; reason: string | null; date: string }[];
}

export interface PendingRefundItem {
  id: string;
  bookingId: string;
  bookingCode: string;
  paymentId: string | null;
  amountRD: number;
  status: string;
  attempts: number;
  lastError: string | null;
  createdAt: string;
}

export interface Reconciliation {
  date: string;
  reviewed: number;
  matches: number;
  truncated: boolean;
  differences: {
    paymentId: string;
    bookingCode: string;
    reference: string | null;
    kind: 'desconocido_en_pasarela' | 'estado_distinto' | 'monto_distinto';
    localStatus: string;
    localAmountRD: number;
    gatewayResult: string | null;
    gatewayAmountRD: number | null;
  }[];
  /** G8: los ajustes creados ese día, aparte (no pasan por la pasarela ni cuentan en `reviewed`). */
  adjustments: AdminAdjustment[];
}

/* ---------------------------------- Config / bitácora / reportes ---------------------------------- */
export interface AdminConfigParams {
  comisionPorDefecto: number;
  itbis: number;
  penalidadConfirmada: number;
  penalidadEnCamino: number;
  toleranciaPuntualidadMinutos: number;
  slaHoras: { alta: number | null; media: number | null; baja: number | null };
  updatedAt: string | null;
}

/** Sector del catálogo en el backoffice (`/admin/sectores`, DEC-08). */
export interface AdminSector {
  id: string;
  name: string;
  province: string;
  active: boolean;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  entity: string;
  entityId: string | null;
  /** Nombre legible del registro afectado (BE-016); null si no lo tiene o la cuenta fue anonimizada. */
  label: string | null;
  date: string;
  before: string | null;
  after: string | null;
  /** Por qué lo hizo (BACKEND-3, G1); las acciones anteriores no lo tienen. */
  reason: string | null;
}

export type ReportType = 'ingresos' | 'reservas' | 'calificaciones' | 'empresas';

export interface AdminReport {
  type: ReportType;
  from: string;
  to: string;
  byCategory: { key: string; payments: number; grossRD: number; refundedRD: number; commissionRD: number; netRD: number }[];
  byMethod: { key: string; payments: number; grossRD: number; refundedRD: number; commissionRD: number; netRD: number }[];
  totals: { payments: number; grossRD: number; refundedRD: number; commissionRD: number; netRD: number } | null;
  /** G8, ingresos: cargos y abonos sin anular del rango, aparte; no entran en `totals`. */
  adjustments: { charges: { count: number; amountRD: number }; credits: { count: number; amountRD: number } } | null;
  rows: { key: string; count: number }[];
  trend: { month: string; reviews: number; average: number }[];
}

/* ------------------------- Reservas desde el backoffice (Y6, G6) ------------------------- */
export interface NewAdminBookingInput {
  householdId: string;
  addressId: string;
  categoryId: string;
  slotId: string;
  addonIds: string[];
  rooms?: number;
  notes?: string;
  paymentMethodId: string;
  ticketId: string;
}

/** Sesión de cobro que abre la pasarela: la reserva queda agendada hasta que el hogar pague. */
export interface AdminPaymentSession {
  reference: string;
  url: string;
  expiresAt: string;
}

export interface SuggestedStaff {
  id: string;
  name: string;
}

export type ReviewResolution = { action: 'completar'; finishedAt: string } | { action: 'cancelar'; refundRD: number };

/* ------------------------- Tickets, incidencias y avisos (BACKEND-3 G7) ------------------------- */
/** A nombre de quién se abre un ticket: un hogar o un responsable de empresa. */
export type TicketOnBehalf = { kind: 'hogar'; householdId: string } | { kind: 'responsable'; managerId: string };

export interface NewAdminTicketInput {
  onBehalf: TicketOnBehalf;
  bookingId?: string;
  type: TicketKind;
  priority: TicketPriority;
  subject: string;
  message: string;
}

/** A quién va un aviso manual: una cuenta (hogar, responsable o personal), los responsables de una empresa o un rol. */
export type NoticeTarget =
  | { kind: 'usuario' | 'responsable' | 'personal' | 'empresa'; id: string }
  | { kind: 'rol'; role: 'hogar' | 'responsable' | 'personal' };

export interface AdminNoticeInput {
  title: string;
  message: string;
  target: NoticeTarget;
}

/* ------------------------------ Ajustes de dinero (BACKEND-3 G8) ------------------------------ */
/** Cargo: descuenta del neto que se le paga a la empresa. Abono: lo suma. */
export type AdjustmentKind = 'cargo' | 'abono';

export interface AdminAdjustment {
  id: string;
  companyId: string;
  companyName: string;
  bookingId: string | null;
  bookingCode: string | null;
  kind: AdjustmentKind;
  amountRD: number;
  reason: string;
  adminId: string;
  settlement: SettlementStatus;
  settledAt: string | null;
  voided: boolean;
  createdAt: string;
}

export interface NewAdjustmentInput {
  companyId: string;
  bookingId?: string;
  kind: AdjustmentKind;
  amountRD: number;
}

/** Lo que se le paga a una empresa en una liquidación: neto de los pagos − cargos + abonos (puede ser negativo). */
export interface SettlementCompany {
  companyId: string;
  payments: number;
  paymentsNetRD: number;
  chargesRD: number;
  creditsRD: number;
  totalRD: number;
}

export interface SettlementResult {
  settled: number;
  adjustments: AdminAdjustment[];
  companies: SettlementCompany[];
}
