import axios from "../config/AxiosConfig";
import type { ApiResponse, PagedResponse } from "../types/api";

export interface WalletInfo {
  walletId: number;
  ownerType: "CUSTOMER" | "ACCOMMODATION" | "PLATFORM";
  ownerId: number;
  availableBalance: number;
  pendingBalance: number;
  lockedBalance: number;
  currency: string;
  status: "ACTIVE" | "FROZEN";
  platformCommissionPercent: number;
  updatedAt?: string;
}

export interface WalletTransactionItem {
  transactionId: number;
  walletId: number;
  type:
    | "ESCROW_HOLD"
    | "ESCROW_RELEASE"
    | "COMMISSION_DEDUCT"
    | "BOOKING_PAYMENT"
    | "REFUND_CREDIT"
    | "WITHDRAWAL_LOCK"
    | "WITHDRAWAL_COMPLETE"
    | "WITHDRAWAL_REJECT_UNLOCK"
    | "WALKIN_VNPAY_CREDIT"
    | "PLATFORM_SUBSIDY";
  direction: "CREDIT" | "DEBIT";
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  referenceType: "BOOKING" | "PAYMENT" | "REFUND" | "WITHDRAWAL";
  referenceId: number;
  description?: string;
  createdAt: string;
}

export interface WithdrawalRequestItem {
  withdrawalId: number;
  walletId: number;
  ownerType: "CUSTOMER" | "ACCOMMODATION" | "PLATFORM";
  ownerId: number;
  ownerName: string;
  requestedByUserId: number;
  amount: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminNote?: string | null;
  proofImageUrl?: string | null;
  processedBy?: number | null;
  processedAt?: string | null;
  createdAt: string;
}

export interface CreateWithdrawalPayload {
  amount: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
  otp?: string;
}

export interface SendWithdrawalOtpPayload {
  amount?: number;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
}

export interface SendWithdrawalOtpResponse {
  maskedEmail: string;
  ttlSeconds: number;
  cooldownSeconds: number;
}

export interface CommissionSetting {
  commissionPercent: number;
  description?: string;
  updatedBy?: number | null;
  updatedAt?: string | null;
}

export const WALLET_TX_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  ESCROW_HOLD: { label: "Tạm giữ doanh thu", color: "gold" },
  ESCROW_RELEASE: { label: "Quyết toán sau trả phòng", color: "green" },
  COMMISSION_DEDUCT: { label: "Khấu trừ hoa hồng sàn", color: "volcano" },
  BOOKING_PAYMENT: { label: "Thanh toán đặt phòng", color: "blue" },
  REFUND_CREDIT: { label: "Hoàn tiền vào ví", color: "cyan" },
  WITHDRAWAL_LOCK: { label: "Tạm khóa chờ rút tiền", color: "orange" },
  WITHDRAWAL_COMPLETE: { label: "Hoàn tất rút tiền", color: "purple" },
  WITHDRAWAL_REJECT_UNLOCK: { label: "Hoàn lại do từ chối rút", color: "geekblue" },
  WALKIN_VNPAY_CREDIT: { label: "Thu tại quầy (VNPay QR)", color: "lime" },
  PLATFORM_SUBSIDY: { label: "Trợ giá mã khuyến mãi sàn", color: "magenta" },
};

export const WITHDRAWAL_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Chờ duyệt", color: "gold" },
  APPROVED: { label: "Đã chuyển khoản", color: "green" },
  REJECTED: { label: "Đã từ chối", color: "red" },
};

export async function getAccommodationWallet(accommodationId: number): Promise<WalletInfo> {
  const res = (await axios.get(`/wallets/accommodations/${accommodationId}`)) as ApiResponse<WalletInfo>;
  return res.data;
}

export async function getAccommodationWalletTransactions(
  accommodationId: number,
  page = 0,
  size = 20
): Promise<PagedResponse<WalletTransactionItem>> {
  const res = (await axios.get(`/wallets/accommodations/${accommodationId}/transactions`, {
    params: { page, size },
  })) as ApiResponse<PagedResponse<WalletTransactionItem>>;
  return res.data;
}

export async function getAccommodationWithdrawals(
  accommodationId: number,
  page = 0,
  size = 20
): Promise<PagedResponse<WithdrawalRequestItem>> {
  const res = (await axios.get(`/wallets/accommodations/${accommodationId}/withdrawals`, {
    params: { page, size },
  })) as ApiResponse<PagedResponse<WithdrawalRequestItem>>;
  return res.data;
}

export async function sendWithdrawalOtp(
  payload?: SendWithdrawalOtpPayload
): Promise<SendWithdrawalOtpResponse> {
  const res = (await axios.post(
    "/wallets/withdrawals/send-otp",
    payload ?? {}
  )) as ApiResponse<SendWithdrawalOtpResponse>;
  return res.data;
}

export async function createAccommodationWithdrawal(
  accommodationId: number,
  payload: CreateWithdrawalPayload
): Promise<WithdrawalRequestItem> {
  const res = (await axios.post(
    `/wallets/accommodations/${accommodationId}/withdrawals`,
    payload
  )) as ApiResponse<WithdrawalRequestItem>;
  return res.data;
}

export async function listAdminWithdrawals(params?: {
  status?: string;
  page?: number;
  size?: number;
}): Promise<PagedResponse<WithdrawalRequestItem>> {
  const res = (await axios.get("/admin/wallets/withdrawals", {
    params,
  })) as ApiResponse<PagedResponse<WithdrawalRequestItem>>;
  return res.data;
}

export async function approveAdminWithdrawal(
  withdrawalId: number,
  adminNote?: string,
  proofImage?: File | null
): Promise<WithdrawalRequestItem> {
  const formData = new FormData();
  if (adminNote && adminNote.trim()) {
    formData.append("adminNote", adminNote.trim());
  }
  if (proofImage) {
    formData.append("proofImage", proofImage);
  }
  const res = (await axios.put(`/admin/wallets/withdrawals/${withdrawalId}/approve`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })) as ApiResponse<WithdrawalRequestItem>;
  return res.data;
}

export async function rejectAdminWithdrawal(
  withdrawalId: number,
  adminNote: string
): Promise<WithdrawalRequestItem> {
  const res = (await axios.put(`/admin/wallets/withdrawals/${withdrawalId}/reject`, {
    adminNote,
  })) as ApiResponse<WithdrawalRequestItem>;
  return res.data;
}

export async function getPlatformCommissionSetting(): Promise<CommissionSetting> {
  const res = (await axios.get("/admin/wallets/settings/commission")) as ApiResponse<CommissionSetting>;
  return res.data;
}

export async function updatePlatformCommissionSetting(
  commissionPercent: number
): Promise<CommissionSetting> {
  const res = (await axios.put("/admin/wallets/settings/commission", {
    commissionPercent,
  })) as ApiResponse<CommissionSetting>;
  return res.data;
}
