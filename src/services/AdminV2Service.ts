import axios from "../config/AxiosConfig";
import type { ApiResponse, PagedResponse } from "../types/api";

export interface MonthlyRevenuePoint {
  month: number;
  label: string;
  revenue: number;
  bookingCount: number;
}

export interface BookingStatusCount {
  status: string;
  count: number;
}

export interface AccommodationMapLocation {
  accommodationId: number;
  accommodationName: string;
  city?: string | null;
  district?: string | null;
  address?: string | null;
  type: string;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED" | string;
  isDeleted?: boolean;
  latitude: number;
  longitude: number;
  image?: string | null;
}

export interface AdminMapQueryParams {
  minLat?: number;
  maxLat?: number;
  minLng?: number;
  maxLng?: number;
  city?: string;
  type?: string;
  approvalStatus?: string;
  includeDeleted?: boolean;
  deletedOnly?: boolean;
  page?: number;
  size?: number;
}

export interface PlatformAnalytics {
  totalUsers: number;
  totalAccommodations: number;
  approvedAccommodations: number;
  pendingAccommodations: number;
  totalBookings: number;
  confirmedBookings: number;
  checkedOutBookings: number;
  canceledBookings: number;
  totalPlatformRevenue: number;
  selectedYear?: number;
  monthlyRevenue?: MonthlyRevenuePoint[];
  bookingsByStatus?: BookingStatusCount[];
}

export interface VoucherItem {
  voucherId: number;
  code: string;
  scope: "PLATFORM" | "ACCOMMODATION";
  accommodationId?: number | null;
  accommodationName?: string | null;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  maxDiscountAmount?: number | null;
  minOrderValue: number;
  totalQuota: number;
  usedCount: number;
  remainingQuota: number;
  maxUsagePerUser: number;
  startAt: string;
  endAt: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt?: string;
}

export interface RefundItem {
  refundId: number;
  bookingId: number;
  paymentId?: number | null;
  amount: number;
  refundPercent: number;
  reason: string;
  status: "PENDING" | "COMPLETED" | "FAILED";
  processedBy?: number | null;
  processedAt?: string | null;
  createdAt?: string;
}

export interface AuditLogItem {
  auditId: number;
  actorId?: number | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  beforeState?: string | null;
  afterState?: string | null;
  traceId?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export const getPlatformAnalytics = async (year?: number): Promise<PlatformAnalytics> => {
  const res = (await axios.get("/admin/analytics/platform", {
    params: year ? { year } : undefined,
  })) as unknown as ApiResponse<PlatformAnalytics>;
  return res.data;
};

export const getAdminAccommodationsMap = async (
  params: AdminMapQueryParams
): Promise<PagedResponse<AccommodationMapLocation>> => {
  const res = (await axios.get("/admin/accommodations/map", {
    params,
  })) as unknown as ApiResponse<PagedResponse<AccommodationMapLocation>>;
  return res.data;
};

export const updateAccommodationApproval = async (
  accommodationId: number,
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED",
  reason?: string
) => {
  return await axios.patch(`/admin/accommodations/${accommodationId}/approval`, {
    approvalStatus,
    reason,
  });
};

export const assignHostToAccommodation = async (
  accommodationId: number,
  userId: number,
  role: "ROLE_MANAGER" | "ROLE_RECEPTIONIST" = "ROLE_MANAGER"
) => {
  return await axios.post(`/admin/accommodations/${accommodationId}/assign-host`, {
    userId,
    role,
  });
};

export const moderateReview = async (reviewId: number, isHidden: boolean, reason?: string) => {
  return await axios.patch(`/admin/reviews/${reviewId}/moderation`, {
    isHidden,
    reason,
  });
};

export const searchAuditLogs = async (params: {
  actorId?: number;
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}): Promise<PagedResponse<AuditLogItem>> => {
  const res = (await axios.get("/admin/audit-logs", {
    params,
  })) as unknown as ApiResponse<PagedResponse<AuditLogItem>>;
  return res.data;
};

export const listRefunds = async (params: {
  accommodationId?: number;
  status?: string;
  page?: number;
  size?: number;
}): Promise<RefundItem[]> => {
  const res = (await axios.get("/refunds", { params })) as unknown as ApiResponse<RefundItem[]>;
  return Array.isArray(res?.data) ? res.data : [];
};

export const approveRefund = async (refundId: number) => {
  return await axios.patch(`/refunds/${refundId}/approve`);
};

export const listManagedVouchers = async (params: {
  accommodationId?: number;
  isDeleted?: boolean;
  page?: number;
  size?: number;
}): Promise<PagedResponse<VoucherItem>> => {
  const res = (await axios.get("/vouchers/manage", {
    params,
  })) as unknown as ApiResponse<PagedResponse<VoucherItem>>;
  return res.data;
};

export const createVoucher = async (payload: Record<string, unknown>) => {
  return await axios.post("/vouchers", payload);
};

export const updateVoucherStatus = async (voucherId: number, status: "ACTIVE" | "INACTIVE") => {
  return await axios.patch(`/vouchers/${voucherId}/status`, null, { params: { status } });
};

export const deleteVoucher = async (voucherId: number) => {
  return await axios.delete(`/vouchers/${voucherId}`);
};

export const restoreVoucher = async (voucherId: number) => {
  return await axios.patch(`/vouchers/${voucherId}/restore`);
};

export type VoucherGiftTargetType =
  | "ALL_CUSTOMERS"
  | "FAVORITED_CUSTOMERS"
  | "PAST_GUESTS"
  | "SPECIFIC_EMAILS";

export interface GiftVoucherPayload {
  targetType: VoucherGiftTargetType;
  emails?: string[];
}

export interface GiftVoucherResult {
  voucherCode: string;
  totalTargets: number;
  giftedCount: number;
  skippedAlreadyOwned: number;
  notFoundEmails: string[];
}

export const giftVoucherToUsers = async (
  voucherId: number,
  payload: GiftVoucherPayload
): Promise<GiftVoucherResult> => {
  const res = (await axios.post(
    `/vouchers/${voucherId}/gift`,
    payload
  )) as unknown as ApiResponse<GiftVoucherResult>;
  return res.data;
};
