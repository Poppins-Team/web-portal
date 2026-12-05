import {
  Booking,
  BookingStatus,
  CompanyProfile,
  CompanyTicket,
  FinanceSummary,
  FinanceTransaction,
  ReviewItem,
  ScheduleSlot,
  ServiceItem,
  Staff,
  TicketType,
} from '@/types';

export interface CompanyRegistrationInput {
  empresa: {
    razonSocial: string;
    nombreComercial: string;
    rnc: string;
    correoEmpresarial: string;
    telefono: string;
    direccionFiscal: string;
    descripcion?: string;
  };
  zonas: Array<{ zona: string; provincia: string }>;
  responsable: {
    nombres: string;
    apellidos: string;
    correo: string;
    telefono?: string;
    contrasena: string;
  };
  versionPolitica: string;
  documentos: {
    rnc: File | null;
    poliza: File | null;
    representanteLegal: File | null;
  };
}

export interface ICompanyRepository {
  getProfile(): Promise<CompanyProfile>;
  updateProfile(data: Partial<CompanyProfile>): Promise<CompanyProfile>;
  registerCompany(input: CompanyRegistrationInput): Promise<{ id: string; estado: string }>;
  resetToDefaults(): Promise<void>;
}

export interface IBookingRepository {
  list(filters?: {
    status?: BookingStatus | 'todas';
    search?: string;
    serviceId?: string;
    pagina?: number;
    limite?: number;
  }): Promise<Booking[]>;
  getById(id: string): Promise<Booking | null>;
  assignStaff(bookingId: string, staffId: string, motivoReasignacion?: string): Promise<Booking>;
  cancelNoStaff(bookingId: string, motivo: string): Promise<Booking>;
  getScheduleSlots(): Promise<ScheduleSlot[]>;
}

export interface IStaffRepository {
  list(): Promise<Staff[]>;
  getById(id: string): Promise<Staff | null>;
  getVerifiedStaff(): Promise<Staff[]>;
  create(
    staff: Omit<Staff, 'id' | 'completedJobs' | 'activeAssignments'> & {
      contrasena?: string;
      cedula?: File | null;
      antecedentesPenales?: File | null;
    }
  ): Promise<Staff>;
  suspend(id: string, motivo?: string): Promise<Staff>;
  reactivate(id: string): Promise<Staff>;
}

export interface ICatalogRepository {
  list(): Promise<ServiceItem[]>;
  getById(id: string): Promise<ServiceItem | null>;
  create(service: Omit<ServiceItem, 'id'>): Promise<ServiceItem>;
  update(id: string, data: Partial<ServiceItem>): Promise<ServiceItem>;
  toggleActive(id: string): Promise<ServiceItem>;
}

export interface IFinanceRepository {
  getSummary(): Promise<FinanceSummary>;
  listPayments(params?: { pagina?: number; limite?: number }): Promise<FinanceTransaction[]>;
}

export interface IReviewRepository {
  list(): Promise<ReviewItem[]>;
  report(id: string, motivo: string): Promise<void>;
}

export interface ICompanyTicketRepository {
  list(params?: { estado?: string; pagina?: number; limite?: number }): Promise<CompanyTicket[]>;
  getById(id: string): Promise<CompanyTicket | null>;
  create(payload: { tipo: TicketType; descripcion: string; idReserva?: string }): Promise<CompanyTicket>;
  reply(id: string, mensaje: string): Promise<CompanyTicket>;
}
