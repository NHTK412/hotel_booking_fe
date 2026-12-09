export type UserRole =
  | "ROLE_ADMIN"
  | "ROLE_HOST"
  | "ROLE_MANAGER"
  | "ROLE_RECEPTIONIST"
  | "ROLE_CUSTOMER";

export type PaymentProvider = "VNPAY" | "WALLET" | "CASH" | "ZALOPAY" | "PAYPAL";

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
}

export interface ErrorResponse {
  status?: number;
  errorCode?: string;
  message?: string;
  traceId?: string;
  timestamp?: string;
  details?: Record<string, string>;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface AuthTokenPayload {
  accessToken: string;
  refreshToken?: string;
  role?: UserRole;
  expiresIn?: number;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  status?: string;
  isActive?: boolean;
}

export interface AccommodationSummary {
  accommodationId: number;
  accommodationName: string;
  address?: string;
  district?: string;
  city?: string;
  image?: string | null;
  staffRole?: UserRole | "MANAGER" | "RECEPTIONIST";
  role?: UserRole | "MANAGER" | "RECEPTIONIST";
  approvalStatus?: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
}

export function extractErrorMessage(error: unknown, fallback = "Đã xảy ra lỗi. Vui lòng thử lại."): string {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  const errObj = error as ErrorResponse & { response?: { data?: ErrorResponse } };
  if (errObj.message) return errObj.message;
  if (errObj.response?.data?.message) return errObj.response.data.message;
  return fallback;
}
