export { apiClient, generateUuid, onApiSessionExpired } from './client';
export type { RequestOptions } from './client';
export { ApiError, parseApiError, getErrorMessage } from './errors';
export {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  centavosToRD,
  rdToCentavos,
  formatCentavosRD,
  clampPageLimit,
  buildQueryString,
} from './mappers';
export type { PaginatedResponse } from './mappers';
export type {
  UserRole,
  AdminLevel,
  AccountStatus,
  CompanyStatus,
  StaffVerificationStatus,
  BookingStatus,
  TicketStatus,
  TicketPriority,
  TicketType,
  ReviewStatus,
  YoEmpresaSummary,
  YoResponse,
  ApiDesglosePrecio,
} from './types';
