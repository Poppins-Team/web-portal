/**
 * Poppins Domain Types - Etapa 01 & 02
 * Modelos de dominio tipados para el Portal Web de Empresas
 */

export type BookingStatus =
  | 'CONFIRMADA'
  | 'EN_CAMINO'
  | 'EN_EJECUCION'
  | 'COMPLETADA'
  | 'CANCELADA';

export type StaffVerificationStatus =
  | 'VERIFICADO'
  | 'VERIFICADA'
  | 'PENDIENTE'
  | 'SUSPENDIDO';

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
  id: string; // e.g. "POP-125"
  customerName: string;
  customerPhone: string;
  address: string;
  zone: string;
  serviceId: string;
  serviceName: string;
  date: string; // ISO date format YYYY-MM-DD
  time: string; // e.g. "10:00 AM"
  durationHours: number;
  totalAmount: number; // En Pesos Dominicanos (RD$)
  status: BookingStatus;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  paymentApproved: boolean; // CONFIRMADA representa pago aprobado por plataforma
  events: BookingEvent[];
  notes?: string;
  createdAt: string;
}

export interface Staff {
  id: string;
  name: string;
  zone: string;
  status: StaffVerificationStatus;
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
  price: number; // En RD$
  active: boolean;
  category: 'profunda' | 'express' | 'mudanza' | 'oficina' | 'especial';
}

export interface CompanyProfile {
  id: string;
  commercialName: string;
  rnc: string; // Ficticio format 000-00000-0
  email: string;
  phone: string;
  coverageZone: string;
  address: string;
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
}

export interface FinanceTransaction {
  id: string;
  bookingId: string;
  date: string;
  serviceName: string;
  grossAmount: number;
  commissionAmount: number; // 15% comisión plataforma
  netAmount: number;
}

export interface FinanceSummary {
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
