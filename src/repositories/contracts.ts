import {
  Booking,
  BookingStatus,
  CompanyProfile,
  FinanceSummary,
  ReviewItem,
  ScheduleSlot,
  ServiceItem,
  Staff,
} from '@/types';

export interface ICompanyRepository {
  getProfile(): Promise<CompanyProfile>;
  updateProfile(data: Partial<CompanyProfile>): Promise<CompanyProfile>;
  resetToDefaults(): Promise<void>;
}

export interface IBookingRepository {
  list(filters?: {
    status?: BookingStatus | 'todas';
    search?: string;
    serviceId?: string;
  }): Promise<Booking[]>;
  getById(id: string): Promise<Booking | null>;
  assignStaff(bookingId: string, staffId: string): Promise<Booking>;
  transitionStatus(
    bookingId: string,
    newStatus: BookingStatus,
    note?: string
  ): Promise<Booking>;
  getScheduleSlots(): Promise<ScheduleSlot[]>;
}

export interface IStaffRepository {
  list(): Promise<Staff[]>;
  getById(id: string): Promise<Staff | null>;
  getVerifiedStaff(): Promise<Staff[]>;
  create(staff: Omit<Staff, 'id' | 'completedJobs' | 'activeAssignments'>): Promise<Staff>;
  updateStatus(id: string, status: Staff['status']): Promise<Staff>;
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
}

export interface IReviewRepository {
  list(): Promise<ReviewItem[]>;
}
