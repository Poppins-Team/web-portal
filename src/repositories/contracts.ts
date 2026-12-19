import type {
  Agenda,
  Booking,
  BookingDetail,
  BookingFilters,
  CatalogService,
  CatalogServiceChanges,
  CompanyAddon,
  CompanyMetrics,
  CompanyProfile,
  CompanySetupStatus,
  CompanyTicket,
  CompanyZone,
  CompanyManager,
  StaffChanges,
  CompanyDocuments,
  CompanyVerification,
  FinanceTransaction,
  NewStaffInput,
  Page,
  ReviewItem,
  ReviewSummary,
  Staff,
  StaffDetail,
  TicketStatus,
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
  /** DEC-08 (Y2): solo sectores de la lista; el servidor completa la zona y la provincia. */
  zonas: Array<{ idSector: string }>;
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
  getSetupStatus(): Promise<CompanySetupStatus>;
  updateProfile(data: {
    commercialName?: string;
    description?: string | null;
    phone?: string;
    bank?: string | null;
    accountNumber?: string;
  }): Promise<CompanyProfile>;
  listZones(): Promise<CompanyZone[]>;
  uploadLogo(file: File): Promise<CompanyProfile>;
  createZone(data: { sectorId: string }): Promise<CompanyZone>;
  updateZone(id: string, data: { sectorId: string }): Promise<CompanyZone>;
  deleteZone(id: string): Promise<void>;
  getVerification(): Promise<CompanyVerification>;
  resubmitDocuments(documents: CompanyDocuments): Promise<CompanyVerification>;
  registerCompany(input: CompanyRegistrationInput): Promise<{ id: string; responsibleId: string }>;
}

export interface IBookingRepository {
  list(filters?: BookingFilters): Promise<Page<Booking>>;
  getById(id: string): Promise<BookingDetail>;
  assignStaff(bookingId: string, staffId: string): Promise<BookingDetail>;
  reassignStaff(bookingId: string, staffId: string, motivo: string): Promise<BookingDetail>;
  cancelNoStaff(bookingId: string, motivo: string): Promise<BookingDetail>;
}

export interface IStaffRepository {
  list(): Promise<Staff[]>;
  getById(id: string): Promise<StaffDetail>;
  create(input: NewStaffInput, motivo?: string): Promise<{ personal: StaffDetail; correoEnviado: boolean | null }>;
  suspend(id: string): Promise<void>;
  reactivate(id: string): Promise<void>;
  update(id: string, changes: StaffChanges, motivo?: string): Promise<StaffDetail>;
  updateCredentials(id: string, changes: { email?: string; password?: string }): Promise<void>;
  remove(id: string): Promise<'eliminado' | 'anonimizado'>;
  uploadPhoto(id: string, file: File): Promise<StaffDetail>;
  resubmitDocuments(id: string, documents: { idCard: File; criminalRecord: File }): Promise<StaffDetail>;
  listManagers(): Promise<CompanyManager[]>;
  inviteManager(input: { firstName: string; lastName: string; email: string; password: string; policyVersion: string }): Promise<CompanyManager>;
}

export interface ICatalogRepository {
  list(): Promise<CatalogService[]>;
  save(categoryId: string, changes: CatalogServiceChanges): Promise<CatalogService>;
  stopOffering(categoryId: string): Promise<void>;
  listAddons(): Promise<CompanyAddon[]>;
  saveAddon(addonId: string, changes: { price?: number; paused?: boolean }): Promise<CompanyAddon>;
  removeAddon(addonId: string): Promise<void>;
}

export interface IFinanceRepository {
  listPayments(params?: {
    settlement?: 'por_liquidar' | 'liquidada';
    /** BE-009: búsqueda por código de reserva y periodo (YYYY-MM-DD, Santo Domingo). */
    q?: string;
    range?: { from?: string; to?: string };
    pagina?: number;
    limite?: number;
  }): Promise<Page<FinanceTransaction> & { netToSettle: number }>;
  getMetrics(range?: { from?: string; to?: string }): Promise<CompanyMetrics>;
  exportMetricsCsv(range?: { from?: string; to?: string }): Promise<string>;
}

export interface ConsultaResenas {
  pagina?: number;
  limite?: number;
  /** Se puede pedir más de una (BE-012): «1–2 estrellas» envía 1 y 2. */
  calificacion?: number[];
  orden?: 'fecha' | 'calificacion';
  direccion?: 'asc' | 'desc';
}

export interface IReviewRepository {
  list(params?: ConsultaResenas): Promise<Page<ReviewItem> & { summary: ReviewSummary }>;
  report(id: string, motivo: string): Promise<void>;
}

export interface ICompanyTicketRepository {
  list(params?: { pagina?: number; limite?: number; estado?: TicketStatus; q?: string }): Promise<Page<CompanyTicket>>;
  getById(id: string): Promise<CompanyTicket>;
  create(payload: { tipo: TicketType; descripcion: string; idReserva?: string }): Promise<CompanyTicket>;
  reply(id: string, contenido: string): Promise<CompanyTicket>;
}

export interface IAvailabilityRepository {
  getAgenda(range: { from: string; to: string; view: 'dia' | 'semana' | 'mes' }): Promise<Agenda>;
  /** Devuelve la advertencia de la API cuando la capacidad supera al personal (DEC-16); no bloquea. */
  createSlot(input: { date: string; startTime: string; endTime: string; capacity: number }): Promise<{ id: string; advertencia: string | null }>;
  updateSlot(
    id: string,
    input: { date?: string; startTime?: string; endTime?: string; capacity?: number }
  ): Promise<{ id: string; advertencia: string | null }>;
  deleteSlot(id: string): Promise<void>;
}
