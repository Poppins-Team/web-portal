/**
 * Tipos de la interfaz del portal de empresa. Se construyen desde los tipos generados del
 * contrato (`src/lib/api/esquema.d.ts`) en los mapeadores de `src/repositories`.
 * Estados en minúscula; los montos están en RD$ y solo se convierten desde centavos (no se calculan).
 */

export type BookingStatus =
  | 'agendada'
  | 'confirmada'
  | 'en_camino'
  | 'en_ejecucion'
  | 'completada'
  | 'cancelada';

export type StaffVerificationStatus = 'pendiente' | 'aprobada' | 'rechazada';
export type StaffAvailability = 'disponible' | 'no_disponible' | 'vacaciones';

export type CompanyStatus = 'pendiente' | 'certificada' | 'suspendida';

export type TicketStatus = 'abierto' | 'en_proceso' | 'respondido' | 'resuelto';
export type TicketPriority = 'alta' | 'media' | 'baja';
export type TicketType =
  | 'problema_servicio'
  | 'cobro_incorrecto'
  | 'cancelacion'
  | 'calidad'
  | 'otro'
  | 'solicitud_categoria';

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface StaffRef {
  id: string;
  name: string;
}

export interface Booking {
  id: string;
  code: string;
  status: BookingStatus;
  /** Instante ISO 8601 de la reserva. */
  startsAt: string;
  /** Fecha (YYYY-MM-DD) en Santo Domingo. */
  date: string;
  /** Hora (HH:mm) en Santo Domingo. */
  time: string;
  serviceName: string;
  zone: string;
  totalAmount: number;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  /** DEC-06: el servidor la marcó para revisión (atraso o personal retirado); no cambia el estado. */
  requiresReview: boolean;
  reviewReason: string | null;
}

/** Filtros de `GET /empresa/reservas`; el servidor filtra y pagina. */
export interface BookingFilters {
  status?: BookingStatus | 'todas';
  requiresReview?: boolean;
  /** Código de la reserva o nombre del cliente (`q`). */
  q?: string;
  /** Servicio (`idCategoria`). */
  categoryId?: string;
  /** Personal asignado (`idPersonal`). */
  staffId?: string;
  /** BE-007: `true` = solo las que no tienen personal asignado (`sinPersonal`). */
  unassigned?: boolean;
  /** Rango de la fecha del servicio (`desde` y `hasta`, YYYY-MM-DD). */
  from?: string;
  to?: string;
  pagina?: number;
  limite?: number;
}

export interface BookingAddress {
  alias: string | null;
  street: string | null;
  sector: string;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface BookingDetail extends Booking {
  serviceId: string;
  slot: { id: string; start: string; end: string };
  address: BookingAddress;
  rooms: number | null;
  notes: string | null;
  breakdown: {
    categoryPrice: number;
    extras: Array<{ name: string; price: number }>;
    subtotal: number;
    itbis: number;
    total: number;
  };
  /** `null` si la reserva aún no tiene pago. */
  payment: {
    status: string;
    charged: number;
    commission: number;
    net: number;
    refunded: number;
  } | null;
  /** BE-006: cuándo se creó la reserva, cuándo salió el personal y cuándo terminó el servicio. */
  createdAt: string;
  onTheWayAt: string | null;
  finishedAt: string | null;
  assignedAt: string | null;
  receptionConfirmedAt: string | null;
  arrivedAt: string | null;
  startedAt: string | null;
  cancelReason: string | null;
  suggestedStaff: StaffRef[];
}

export interface StaffSchedule {
  day: number;
  start: string;
  end: string;
}

export interface StaffVerification {
  id: string;
  status: StaffVerificationStatus;
  notes: string | null;
  sentAt: string;
  decidedAt: string | null;
  documents: string[];
}

export interface Staff {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  photoUrl: string | null;
  zoneId: string;
  zone: string;
  accountStatus: 'activa' | 'suspendida';
  status: StaffVerificationStatus;
  availability: StaffAvailability;
  /** Verificado, activo y disponible (lo decide la API). */
  assignable: boolean;
  createdAt: string;
}

export interface StaffDetail extends Staff {
  categoryIds: string[];
  schedule: StaffSchedule[];
  verifications: StaffVerification[];
}

/** Cambios de la ficha del personal (`PATCH /empresa/personal/{id}`): solo se envía lo indicado. */
export interface StaffChanges {
  firstName?: string;
  lastName?: string;
  zoneId?: string;
  availability?: StaffAvailability;
  categoryIds?: string[];
  schedule?: StaffSchedule[];
}

/** Responsable del portal de la empresa (`GET /empresa/responsables`). */
export interface CompanyManager {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  status: 'invitado' | 'activo' | 'suspendido';
  invitedAt: string;
  activatedAt: string | null;
}

export interface NewStaffInput {
  firstName: string;
  lastName: string;
  email: string;
  /** Solo en el portal: el backoffice registra sin contraseña y Auth le envía el correo para fijarla (D-1). */
  password?: string;
  zoneId: string;
  categoryIds: string[];
  schedule: StaffSchedule[];
  policyVersion: string;
  idCard: File | null;
  criminalRecord: File | null;
}

/** Categoría del catálogo con su estado en la empresa. */
export interface CatalogService {
  id: string;
  name: string;
  /** Descripción del catálogo general (la escribe Poppins). */
  description: string | null;
  /** Descripción propia de la empresa para su oferta; los hogares la ven en su ficha. */
  ownDescription: string | null;
  offered: boolean;
  /** La empresa la pausó (`activo: false`): conserva precio y duración, pero no se reserva. */
  paused: boolean;
  /** La categoría salió del catálogo: la empresa la conserva, pero no puede ofrecerla ni editarla. */
  retired: boolean;
  /** RD$; `null` si la empresa no la ofrece. */
  price: number | null;
  durationMinutes: number | null;
  /** Referencia de Poppins para la categoría (BE-005): RD$ y minutos, o `null` si el catálogo no los define. */
  referencePrice: number | null;
  referenceMinutes: number | null;
}

/** Cambios a la oferta de una categoría (`PUT /empresa/servicios/{id}`). Al ofrecerla, precio y duración son obligatorios. */
export interface CatalogServiceChanges {
  price?: number;
  durationMinutes?: number;
  ownDescription?: string | null;
  paused?: boolean;
}

/** Servicio adicional del catálogo con su estado en la empresa. */
export interface CompanyAddon {
  id: string;
  name: string;
  offered: boolean;
  paused: boolean;
  /** RD$; `null` si la empresa no lo ofrece. */
  price: number | null;
}

/** Primera configuración de una empresa recién certificada (X8): qué le falta para recibir reservas. */
export interface CompanySetupStatus {
  /** Zonas donde trabaja (`GET /empresa/zonas`). */
  zones: number;
  /** Servicios ofrecidos y no pausados, con su precio (`GET /empresa/servicios`). */
  activeServices: number;
  /** Personal registrado y personal ya aprobado (`GET /empresa/personal`). */
  staff: number;
  approvedStaff: number;
  /** Cupos de hoy a 30 días (`total` de `GET /empresa/cupos`). */
  upcomingSlots: number;
}

export interface CompanyZone {
  id: string;
  zone: string;
  province: string;
  staffCount: number;
  /** Sector del catálogo (DEC-08); `null` si la zona es solo texto, de antes de la lista. */
  sectorId: string | null;
}

/** Un sector de la lista pública (`GET /catalogo/sectores`). */
export interface Sector {
  id: string;
  name: string;
  province: string;
}

/** Un envío de documentos de la empresa y su decisión (`GET /empresa/verificacion`). */
export interface CompanyVerificationRecord {
  id: string;
  status: 'pendiente' | 'aprobada' | 'rechazada';
  observations: string | null;
  sentAt: string;
  decidedAt: string | null;
  /** Solo los tipos (rnc, poliza, representante_legal): la API no expone las rutas. */
  documents: string[];
}

export interface CompanyVerification {
  companyStatus: CompanyStatus;
  history: CompanyVerificationRecord[];
}

export interface CompanyDocuments {
  rnc: File;
  poliza: File;
  representanteLegal: File;
}

export interface CompanyProfile {
  id: string;
  legalName: string;
  commercialName: string;
  rnc: string;
  email: string;
  phone: string;
  address: string;
  description: string | null;
  logoUrl: string | null;
  bank: string | null;
  /** Cuenta bancaria enmascarada por la API (p. ej. «•••• 1234»); el número completo no se devuelve. */
  maskedAccountNumber: string | null;
  status: CompanyStatus;
  certifiedAt: string | null;
  /** Tasa propia de comisión (%); `null` = la general. */
  commissionRate: number | null;
  rating: number;
  totalReviews: number;
}

export interface ReviewItem {
  id: string;
  bookingId: string;
  bookingCode: string;
  rating: number; // 1 a 5
  comment: string | null;
  tags: string[];
  date: string;
  status: 'visible' | 'reportada' | 'oculta';
}

/** Resumen de las reseñas no ocultas de la empresa (BE-012), sin importar el filtro ni la página. */
export interface ReviewSummary {
  average: number;
  total: number;
  byStars: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface FinanceTransaction {
  id: string;
  bookingId: string;
  bookingCode: string;
  bookingDate: string;
  paymentStatus: string;
  charged: number;
  commission: number;
  net: number;
  refunded: number;
  settlement: 'por_liquidar' | 'liquidada';
  settledAt: string | null;
  paidAt: string | null;
}

export interface CompanyMetrics {
  from: string;
  to: string;
  punctualityToleranceMinutes: number;
  servicesByCategory: Array<{ id: string; name: string; completed: number }>;
  grossIncome: number;
  netIncome: number;
  commission: number;
  refunded: number;
  paidBookings: number;
  averageTicket: number;
  ratingTrend: Array<{ week: string; average: number; reviews: number }>;
  punctuality: { measured: number; onTime: number; rate: number | null };
  repurchase: { households: number; repeating: number; rate: number | null };
}

/** Reserva dentro de un cupo o sin asignar en la agenda. */
export interface AgendaBooking {
  id: string;
  code: string;
  status: BookingStatus;
  startsAt: string;
  date: string;
  time: string;
  category: string;
  sector: string;
  staffId: string | null;
  staffName: string | null;
}

export interface AgendaSlot {
  id: string;
  start: string;
  end: string;
  /** Fecha (YYYY-MM-DD) de inicio en Santo Domingo. */
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  occupied: number;
  free: number;
  bookings: AgendaBooking[];
}

export interface Agenda {
  from: string;
  to: string;
  view: 'dia' | 'semana' | 'mes';
  slots: AgendaSlot[];
  unassigned: AgendaBooking[];
}

export interface TicketMessage {
  id: string;
  author: 'hogar' | 'empresa' | 'soporte';
  body: string;
  timestamp: string;
}

export interface CompanyTicket {
  id: string;
  code: string;
  bookingId: string | null;
  type: TicketType;
  priority: TicketPriority;
  status: TicketStatus;
  slaDueAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Solo en el detalle. */
  resolution?: string | null;
  resolvedAt?: string | null;
  messages: TicketMessage[];
}
