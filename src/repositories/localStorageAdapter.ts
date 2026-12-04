import {
  initialBookingsList,
  initialCompanyProfile,
  initialFinanceSummary,
  initialReviewsList,
  initialScheduleSlots,
  initialServicesList,
  initialStaffList,
  initialBlockedSlots,
  initialCompanyTickets,
} from '@/mocks/seeds';

const STORAGE_KEYS = {
  COMPANY: 'poppins_demo_company',
  BOOKINGS: 'poppins_demo_bookings',
  STAFF: 'poppins_demo_staff',
  SERVICES: 'poppins_demo_services',
  FINANCES: 'poppins_demo_finances',
  REVIEWS: 'poppins_demo_reviews',
  SCHEDULE: 'poppins_demo_schedule',
  AVAILABILITY: 'poppins_demo_availability',
  TICKETS: 'poppins_demo_company_tickets',
} as const;

export class LocalStorageAdapter {
  static get<T>(key: string, fallback: T): T {
    try {
      const stored = localStorage.getItem(key);
      if (!stored) {
        localStorage.setItem(key, JSON.stringify(fallback));
        return fallback;
      }
      return JSON.parse(stored) as T;
    } catch (err) {
      console.warn(`[LocalStorageAdapter] Error reading key ${key}, falling back to initial seed.`, err);
      return fallback;
    }
  }

  static set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error(`[LocalStorageAdapter] Error writing key ${key}`, err);
    }
  }

  static resetAll(): void {
    localStorage.setItem(STORAGE_KEYS.COMPANY, JSON.stringify(initialCompanyProfile));
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(initialBookingsList));
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(initialStaffList));
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(initialServicesList));
    localStorage.setItem(STORAGE_KEYS.FINANCES, JSON.stringify(initialFinanceSummary));
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(initialReviewsList));
    localStorage.setItem(STORAGE_KEYS.SCHEDULE, JSON.stringify(initialScheduleSlots));
    localStorage.setItem(STORAGE_KEYS.AVAILABILITY, JSON.stringify(initialBlockedSlots));
    localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(initialCompanyTickets));
  }
}

export { STORAGE_KEYS };
