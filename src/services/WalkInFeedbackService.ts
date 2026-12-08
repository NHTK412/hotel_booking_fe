import axios from "../config/AxiosConfig";
import type { ApiResponse, PagedResponse } from "../types/api";

export interface WalkInBookingPayload {
  roomTypeId: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  checkInDate: string;
  checkOutDate: string;
  paymentMethod: "CASH" | "VNPAY";
  checkInImmediately?: boolean;
}

export interface WalkInBookingResponse {
  booking: {
    bookingId: number;
    customerName: string;
    customerPhone: string;
    status: string;
    finalPrice: number;
    roomType: string;
    roomNumber: string;
    bookingSource: string;
  };
  paymentProvider: "CASH" | "VNPAY";
  paymentStatus: string;
  paymentUrl?: string | null;
  txnRef: string;
}

export interface FeedbackQrInfo {
  token: string;
  jti: string;
  bookingId: number;
  accommodationName: string;
  roomTypeName: string;
  roomNumber: string;
  customerName: string;
  expiresAt: string;
}

export interface GuestFeedbackItem {
  feedbackId: number;
  bookingId: number;
  accommodationId: number;
  accommodationName: string;
  roomTypeId: number;
  roomTypeName?: string;
  roomNumber?: string;
  rating: number;
  comment?: string;
  customerName?: string;
  createdAt: string;
}

export interface HostFeedbackSummary {
  averageRating: number;
  totalCount: number;
  items: PagedResponse<GuestFeedbackItem>;
}

export async function createWalkInBooking(
  payload: WalkInBookingPayload
): Promise<WalkInBookingResponse> {
  const res = (await axios.post("/bookings/walk-in", payload)) as ApiResponse<WalkInBookingResponse>;
  return res.data;
}

export async function getBookingPaymentStatus(bookingId: number): Promise<{
  bookingId: number;
  bookingStatus: string;
  paid: boolean;
  paymentStatus?: string;
  provider?: string;
}> {
  const res = (await axios.get(`/payments/bookings/${bookingId}/status`)) as ApiResponse<{
    bookingId: number;
    bookingStatus: string;
    paid: boolean;
    paymentStatus?: string;
    provider?: string;
  }>;
  return res.data;
}

export async function getFeedbackQrForBooking(bookingId: number): Promise<FeedbackQrInfo> {
  const res = (await axios.get(`/bookings/${bookingId}/feedback-qr`)) as ApiResponse<FeedbackQrInfo>;
  return res.data;
}

export async function verifyFeedbackQrToken(token: string): Promise<{
  valid: boolean;
  bookingId: number;
  accommodationName: string;
  roomTypeName: string;
  roomNumber: string;
  customerName: string;
  expiresAt: string;
}> {
  const res = (await axios.get("/feedbacks/walk-in/verify", {
    params: { token },
  })) as ApiResponse<{
    valid: boolean;
    bookingId: number;
    accommodationName: string;
    roomTypeName: string;
    roomNumber: string;
    customerName: string;
    expiresAt: string;
  }>;
  return res.data;
}

export async function submitWalkInFeedback(payload: {
  token: string;
  rating: number;
  comment?: string;
  customerName?: string;
}): Promise<GuestFeedbackItem> {
  const res = (await axios.post("/feedbacks/walk-in", payload)) as ApiResponse<GuestFeedbackItem>;
  return res.data;
}

export async function getHostFeedbacks(
  accommodationId: number,
  page = 0,
  size = 20
): Promise<HostFeedbackSummary> {
  const res = (await axios.get("/host/feedbacks", {
    params: { accommodationId, page, size },
  })) as ApiResponse<HostFeedbackSummary>;
  return res.data;
}

export async function getAdminFeedbacks(
  accommodationId?: number,
  page = 0,
  size = 20
): Promise<{ totalCount: number; items: PagedResponse<GuestFeedbackItem> }> {
  const res = (await axios.get("/admin/feedbacks", {
    params: { accommodationId, page, size },
  })) as ApiResponse<{ totalCount: number; items: PagedResponse<GuestFeedbackItem> }>;
  return res.data;
}
