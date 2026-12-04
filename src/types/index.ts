/**
 * Poppins Domain Types - Alineados con docs/openapi.yaml (v1).
 * Estados en minúscula y montos en RD$ convertidos desde centavos en los mappers.
 */

export type BookingStatus =
  | 'agendada'
  | 'confirmada'
  | 'en_camino'
  | 'en_ejecucion'
  | 'completada'
  | 'cancelada';

export type StaffVerificationStatus = 'pendiente' | 'aprobada' | 'rechazada';

export type CompanyStatus = 'pendiente' | 'certificada' | 'suspendida';

export type ServiceCategory = 'express' | 'profunda' | 'mudanza';

export type TicketStatus = 'abierto' | 'en_proceso' | 'respondido' | 'resuelto';
export type TicketPriority = 'alta' | 'media' | 'baja';
export type TicketType =
  | 'problema_servicio'
  | 'cobro_incorrecto'
  | 'cancelacion'
  | 'calidad'
  | 'otro';

export interface BookingEvent {
  id: string;
  bookingId: string;
  timestamp: string;
  previousStatus: BookingStatus | null;
  newStatus: BookingStatus;
  note: string;
  actor: string;
}

export interface Booking {
  id: string;
  customerName: string;
  customerPhone: string;
  address: string;
  zone: string;
  serviceId: string;
  serviceName: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "10:00 AM"
  durationHours: number;
  /** Montos entregados directamente por la API (convertidos de centavos a RD$). */
  subtotalAmount: number;
  itbisAmount: number;
  totalAmount: number;
  commissionAmount: number;
  netAmount: number;
  status: BookingStatus;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  paymentApproved: boolean;
  events: BookingEvent[];
  notes?: string;
  createdAt: string;
}

export interface Staff {
  id: string;
  name: string;
  zone: string;
  status: StaffVerificationStatus;
  accountStatus?: 'activa' | 'suspendida' | 'invitada';
  phone: string;
  email: string;
  rating: number;
  completedJobs: number;
  activeAssignments: number;
}

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  durationHours: number;
  price: number; // En RD$ (convertido desde precioCentavos)
  active: boolean;
  category: ServiceCategory;
}

export interface CompanyProfile {
  id: string;
  commercialName: string;
  legalName?: string;
  rnc: string;
  email: string;
  phone: string;
  coverageZone: string;
  address: string;
  status: CompanyStatus;
  isVerified: boolean;
  rating: number;
  totalReviews: number;
  completedServicesCount: number;
}

export interface ReviewItem {
  id: string;
  bookingId: string;
  customerName: string;
  rating: number; // 1 to 5
  comment: string;
  date: string;
  verified: boolean;
  serviceName: string;
  staffName?: string;
  status?: 'visible' | 'reportada' | 'oculta';
}

export interface FinanceTransaction {
  id: string;
  bookingId: string;
  date: string;
  serviceName: string;
  subtotalAmount: number;
  itbisAmount: number;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  paymentStatus?: string;
}

export interface FinanceSummary {
  subtotalIncome: number;
  itbisTotal: number;
  grossIncome: number;
  commission: number;
  netIncome: number;
  weeklyChart: { day: string; amount: number }[];
  transactions: FinanceTransaction[];
}

export interface ScheduleSlot {
  id: string;
  dayOfWeek: 'LUN' | 'MAR' | 'MIÉ' | 'JUE' | 'VIE' | 'SÁB' | 'DOM';
  date: string;
  time: string;
  serviceName: string;
  team: string;
  bookingId: string;
  status: BookingStatus;
}

export interface CompanyTicketMessage {
  id: string;
  senderRole: string;
  senderName: string;
  body: string;
  timestamp: string;
}

export interface CompanyTicket {
  id: string;
  bookingId?: string | null;
  type: TicketType;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: string;
  updatedAt?: string;
  messages: CompanyTicketMessage[];
}
