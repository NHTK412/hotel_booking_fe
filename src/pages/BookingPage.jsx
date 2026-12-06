import { App, Tabs, Card, Empty, Button, Modal, Input, Descriptions, Tag, Alert } from "antd";
import { ReloadOutlined, ShopOutlined } from "@ant-design/icons";
import BookingTable from "../components/booking/BookingTable";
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

const formatVND = (value) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(value) || 0);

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
        title={`Chi tiết đơn đặt phòng #${selectedDetail?.bookingId || ""}`}
        open={detailModalOpen}
        onCancel={() => setDetailModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModalOpen(false)}>
            Đóng
          </Button>,
        ]}
        loading={detailLoading}
        width={620}
      >
        {selectedDetail && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="Khách hàng">
              {selectedDetail.customerName} ({selectedDetail.customerPhone}) — {selectedDetail.customerEmail}
            </Descriptions.Item>
            <Descriptions.Item label="Cơ sở & Phòng">
              {selectedDetail.accommodationName} · {selectedDetail.roomType} (Phòng #{selectedDetail.roomNumber})
            </Descriptions.Item>
            <Descriptions.Item label="Nhận / Trả phòng">
              {selectedDetail.checkInAt} → {selectedDetail.checkOutAt}
            </Descriptions.Item>
            <Descriptions.Item label="Giá gốc">{formatVND(selectedDetail.originalPrice)}</Descriptions.Item>
            <Descriptions.Item label="Giảm giá phòng (%)">
              {selectedDetail.discountedPrice ?? 0}%
            </Descriptions.Item>
            {selectedDetail.voucherCode && (
              <Descriptions.Item label="Mã Voucher">
                <Tag color="purple">{selectedDetail.voucherCode}</Tag> (-
                {formatVND(selectedDetail.voucherDiscountAmount)})
              </Descriptions.Item>
            )}
            <Descriptions.Item label="Tổng thanh toán">
              <strong className="text-base text-emerald-700">
                {formatVND(selectedDetail.finalPrice)}
              </strong>
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color="blue">{selectedDetail.status}</Tag>
            </Descriptions.Item>
          </Descriptions>
        )}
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
            message="Chính sách bảo vệ khách hàng"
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
