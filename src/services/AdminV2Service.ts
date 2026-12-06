import axios from "../config/AxiosConfig";
import type { ApiResponse, PagedResponse } from "../types/api";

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

export const getPlatformAnalytics = async (): Promise<PlatformAnalytics> => {
  const res = (await axios.get("/admin/analytics/platform")) as unknown as ApiResponse<PlatformAnalytics>;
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
