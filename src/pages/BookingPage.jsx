import { App, Tabs, Card, Empty, Button, Modal, Input, Tag, Alert } from "antd";
import {
  CreditCardOutlined,
  HomeOutlined,
  ReloadOutlined,
  ShopOutlined,
  UserOutlined,
} from "@ant-design/icons";
import BookingTable from "../components/booking/BookingTable";
import { BOOKING_STATUS_CONFIG } from "../config/themeConfig";
import { useContext, useEffect, useState, useCallback } from "react";
import { globalContext } from "../context/GlobalContext";
import {
  cancelBookingByHost,
  getBookingById,
  getHostBookings,
  updateBookingStatus,
} from "../services/BookingService";
import { extractErrorMessage } from "../types/api";

const STATUS_TABS = [
  { key: "", label: "Tất cả đơn" },
  { key: "WAITING_FOR_PAYMENT", label: "Chờ thanh toán" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "CHECKED_IN", label: "Đang lưu trú" },
  { key: "CHECKED_OUT", label: "Đã trả phòng" },
  { key: "CANCELED", label: "Đã hủy" },
  { key: "EXPIRED", label: "Hết hạn" },
  { key: "NO_SHOW", label: "Không đến" },
];

const V2_STATUS_FALLBACK = {
  WAITING_FOR_PAYMENT: { tagColor: "gold", label: "Chờ thanh toán" },
  CONFIRMED: { tagColor: "green", label: "Đã xác nhận" },
  CHECKED_IN: { tagColor: "blue", label: "Đang lưu trú" },
  CHECKED_OUT: { tagColor: "cyan", label: "Đã trả phòng" },
  CANCELED: { tagColor: "red", label: "Đã hủy" },
  EXPIRED: { tagColor: "default", label: "Hết hạn thanh toán" },
  NO_SHOW: { tagColor: "volcano", label: "Khách không đến" },
};

const formatVND = (value) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(value) || 0);

const formatDateTimeVN = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const time = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const date = d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  return `${time} · ${date}`;
};

const calculateNights = (checkInAt, checkOutAt) => {
  if (!checkInAt || !checkOutAt) return null;
  const start = new Date(checkInAt);
  const end = new Date(checkOutAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  const diff = Math.round((utcEnd - utcStart) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 1;
};

const BookingPage = () => {
  const { notification } = App.useApp();
  const {
    selectedAccommodationId,
    setSelectedAccommodationId,
    listHotel,
    isCurrentManager,
  } = useContext(globalContext);

  const [currentPage, setCurrentPage] = useState(0);
  const [currentPageSize, setCurrentPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState(null);

  const [cancelModalBooking, setCancelModalBooking] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  const [bookingPage, setBookingPage] = useState({
    content: [],
    totalElements: 0,
    page: { number: 0, size: 10, totalPages: 0, totalElements: 0 },
  });

  // Reset về trang đầu tiên mỗi khi đổi cơ sở lưu trú
  useEffect(() => {
    setCurrentPage(0);
  }, [selectedAccommodationId]);

  const fetchBookings = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await getHostBookings({
        accommodationId: selectedAccommodationId || null,
        status: statusFilter || null,
        page: currentPage,
        size: currentPageSize,
      });

      const rawData = response?.data || response || [];
      const list = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData.content)
          ? rawData.content
          : [];
      const totalElements =
        rawData?.totalElements ?? rawData?.page?.totalElements ?? list.length;

      setBookingPage({
        content: list,
        totalElements,
        page: rawData.page || {
          number: rawData?.page ?? currentPage,
          size: rawData?.size ?? currentPageSize,
          totalPages: rawData?.totalPages ?? Math.max(1, Math.ceil(totalElements / currentPageSize)),
          totalElements,
        },
      });
    } catch (error) {
      if (error?.status === 403 || error?.response?.status === 403) {
        notification.warning({
          message: "Cảnh báo quyền truy cập",
          description:
            "Bạn không có quyền quản lý cơ sở này. Hệ thống đã tự động chuyển về chế độ 'Tất cả cơ sở'.",
        });
        setSelectedAccommodationId("");
        return;
      }
      notification.error({
        message: "Không thể tải danh sách đơn đặt phòng",
        description: extractErrorMessage(error),
      });
    } finally {
      setIsLoading(false);
    }
  }, [
    selectedAccommodationId,
    statusFilter,
    currentPage,
    currentPageSize,
    setSelectedAccommodationId,
    notification,
  ]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleStatusChange = async (record, nextStatus, successMsg) => {
    try {
      await updateBookingStatus(record.bookingId, nextStatus);
      notification.success({ message: successMsg });
      fetchBookings();
    } catch (error) {
      notification.error({
        message: "Không thể cập nhật trạng thái đơn",
        description: extractErrorMessage(error),
      });
    }
  };

  const handleViewDetail = async (record) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    try {
      const res = await getBookingById(record.bookingId);
      setSelectedDetail(res?.data || res);
    } catch (error) {
      notification.error({
        message: "Không thể tải chi tiết đơn đặt phòng",
        description: extractErrorMessage(error),
      });
      setDetailModalOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmHostCancel = async () => {
    if (!cancelModalBooking) return;
    if (!cancelReason.trim()) {
      notification.warning({ message: "Vui lòng nhập lý do hủy đơn đặt phòng." });
      return;
    }
    try {
      setCancelSubmitting(true);
      await cancelBookingByHost(cancelModalBooking.bookingId, cancelReason.trim());
      notification.success({
        message: "Đã hủy đơn và tạo yêu cầu hoàn tiền 100% cho khách hàng",
      });
      setCancelModalBooking(null);
      setCancelReason("");
      fetchBookings();
    } catch (error) {
      notification.error({
        message: "Hủy đơn thất bại",
        description: extractErrorMessage(error),
      });
    } finally {
      setCancelSubmitting(false);
    }
  };

  if (!listHotel || listHotel.length === 0) {
    return (
      <Card className="border-slate-200 text-center py-12">
        <Empty
          image={<ShopOutlined style={{ fontSize: 56, color: "#94a3b8" }} />}
          description={
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-700">Chưa có cơ sở lưu trú</h3>
              <p className="text-slate-500 text-xs">
                Tài khoản của bạn hiện chưa được phân công phụ trách cơ sở lưu trú nào.
              </p>
            </div>
          }
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 m-0">Quản Lý Đơn Đặt Phòng</h1>
        <Button icon={<ReloadOutlined spin={isLoading} />} onClick={fetchBookings}>
          Làm mới
        </Button>
      </div>

      <div className="bg-white rounded-xl">
        <Tabs
          activeKey={statusFilter}
          onChange={(key) => {
            setStatusFilter(key);
            setCurrentPage(0);
          }}
          items={STATUS_TABS.map((tab) => ({
            key: tab.key,
            label: tab.label,
          }))}
        />

        <BookingTable
          bookingPage={bookingPage}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          currentPageSize={currentPageSize}
          setCurrentPageSize={setCurrentPageSize}
          isLoading={isLoading}
          canCancel={isCurrentManager}
          onViewDetail={handleViewDetail}
          onCheckIn={(rec) =>
            handleStatusChange(rec, "CHECKED_IN", `Đơn #${rec.bookingId} đã Check-in thành công`)
          }
          onCheckOut={(rec) =>
            handleStatusChange(rec, "CHECKED_OUT", `Đơn #${rec.bookingId} đã Check-out thành công`)
          }
          onMarkNoShow={(rec) =>
            handleStatusChange(rec, "NO_SHOW", `Đơn #${rec.bookingId} đã đánh dấu NO_SHOW`)
          }
          onOpenCancelModal={(rec) => {
            setCancelModalBooking(rec);
            setCancelReason("");
          }}
        />
      </div>

      <Modal
        title={
          <div className="flex items-center gap-2.5 flex-wrap pr-6">
            <span className="text-base font-bold text-slate-900">
              Chi tiết đơn đặt phòng #{selectedDetail?.bookingId || ""}
            </span>
            {selectedDetail?.status && (() => {
              const cfg = BOOKING_STATUS_CONFIG?.[selectedDetail.status] ||
                V2_STATUS_FALLBACK[selectedDetail.status] || {
                  tagColor: "default",
                  label: selectedDetail.status,
                };
              return (
                <Tag color={cfg.tagColor} className="m-0 font-medium text-xs px-2 py-0.5">
                  {cfg.label}
                </Tag>
              );
            })()}
          </div>
        }
        open={detailModalOpen}
        onCancel={() => setDetailModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModalOpen(false)}>
            Đóng
          </Button>,
        ]}
        loading={detailLoading}
        width="min(92vw, 600px)"
      >
        {selectedDetail && (() => {
          const nights = calculateNights(selectedDetail.checkInAt, selectedDetail.checkOutAt);
          const originalPrice = Number(selectedDetail.originalPrice) || 0;
          const discountPercent = Number(selectedDetail.discountedPrice) || 0;
          const roomDiscountAmount = Math.round((originalPrice * discountPercent) / 100);
          const voucherDiscountAmount = Number(selectedDetail.voucherDiscountAmount) || 0;

          return (
            <div className="space-y-4 pt-2">
              {/* Khối 1: Thông tin khách hàng */}
              <section className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <UserOutlined />
                  <span>Thông tin khách hàng</span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="text-xs text-slate-500">Họ và tên</div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">
                        {selectedDetail.customerName || "Khách vãng lai"}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Số điện thoại</div>
                      <div className="text-sm font-medium text-slate-800 tabular-nums mt-0.5">
                        {selectedDetail.customerPhone || "—"}
                      </div>
                    </div>
                  </div>
                  <div className="pt-2.5 mt-2.5 border-t border-slate-100">
                    <div className="text-xs text-slate-500">Email</div>
                    <div className="text-sm text-slate-700 break-all mt-0.5">
                      {selectedDetail.customerEmail || "—"}
                    </div>
                  </div>
                </div>
              </section>

              {/* Khối 2: Lưu trú & Phòng */}
              <section className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <HomeOutlined />
                  <span>Lưu trú & Phòng</span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                  <div>
                    <div className="text-xs text-slate-500">Cơ sở lưu trú</div>
                    <div className="text-sm font-semibold text-slate-900 mt-0.5">
                      {selectedDetail.accommodationName || "—"}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="text-xs text-slate-500">Hạng phòng</div>
                      <div className="text-sm font-medium text-slate-800 mt-0.5">
                        {selectedDetail.roomTypeName || selectedDetail.roomType || "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Số phòng</div>
                      <div className="mt-0.5">
                        <Tag color="blue" className="m-0 font-mono font-semibold">
                          #{selectedDetail.roomNumber || "Chưa gán"}
                        </Tag>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2.5">
                    <div>
                      <div className="text-xs text-slate-500">Nhận phòng</div>
                      <div className="text-sm font-medium text-emerald-700 tabular-nums mt-0.5">
                        {formatDateTimeVN(selectedDetail.checkInAt)}
                      </div>
                    </div>
                    {nights !== null && (
                      <div className="justify-self-start sm:justify-self-center">
                        <span className="inline-block rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700 tabular-nums">
                          {nights} đêm
                        </span>
                      </div>
                    )}
                    <div className="sm:text-right">
                      <div className="text-xs text-slate-500">Trả phòng</div>
                      <div className="text-sm font-medium text-amber-700 tabular-nums mt-0.5">
                        {formatDateTimeVN(selectedDetail.checkOutAt)}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Khối 3: Chi tiết thanh toán */}
              <section className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <CreditCardOutlined />
                  <span>Chi tiết thanh toán</span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-600">Giá gốc</span>
                    <span className="font-medium text-slate-800 tabular-nums">
                      {formatVND(originalPrice)}
                    </span>
                  </div>

                  {discountPercent > 0 && (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-600">
                        Ưu đãi hạng phòng ({discountPercent}%)
                      </span>
                      <span className="font-medium text-emerald-700 tabular-nums">
                        -{formatVND(roomDiscountAmount)}
                      </span>
                    </div>
                  )}

                  {selectedDetail.voucherCode && (
                    <div className="flex items-center justify-between gap-4">
                      <span className="flex items-center gap-2 text-slate-600">
                        <span>Mã giảm giá</span>
                        <Tag color="purple" className="m-0 font-mono text-xs">
                          {selectedDetail.voucherCode}
                        </Tag>
                      </span>
                      <span className="font-medium text-emerald-700 tabular-nums">
                        -{formatVND(voucherDiscountAmount)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-baseline justify-between gap-4 border-t border-slate-200 pt-2.5 mt-2.5">
                    <span className="font-semibold text-slate-900">Tổng thanh toán</span>
                    <span className="text-lg font-bold text-emerald-700 tabular-nums">
                      {formatVND(selectedDetail.finalPrice)}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          );
        })()}
      </Modal>

      <Modal
        title={`Hủy đơn đặt phòng #${cancelModalBooking?.bookingId || ""}`}
        open={Boolean(cancelModalBooking)}
        onCancel={() => setCancelModalBooking(null)}
        onOk={handleConfirmHostCancel}
        okText="Xác nhận hủy đơn"
        okButtonProps={{ danger: true, loading: cancelSubmitting }}
        cancelText="Đóng"
      >
        <div className="space-y-3">
          <Alert
            type="warning"
            showIcon
            title="Chính sách bảo vệ khách hàng"
            description="Khi Chủ khách sạn/Quản lý hủy đơn đã thanh toán, hệ thống sẽ tự động tạo yêu cầu hoàn tiền 100% và hoàn lại lượt voucher (nếu có)."
          />
          <div>
            <p className="text-sm font-medium text-slate-700 mb-1">
              Lý do hủy đơn <span className="text-red-500">*</span>
            </p>
            <Input.TextArea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Nhập lý do hủy (VD: Sự cố bảo trì điện/nước đột xuất)..."
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default BookingPage;
