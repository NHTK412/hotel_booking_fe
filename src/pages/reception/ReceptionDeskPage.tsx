import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  DatePicker,
  Form,
  Input,
  Modal,
  QRCode,
  Radio,
  Segmented,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
} from "antd";
import {
  CalendarOutlined,
  CopyOutlined,
  LinkOutlined,
  LoginOutlined,
  LogoutOutlined,
  MessageOutlined,
  PlusOutlined,
  QrcodeOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { useQuery } from "@tanstack/react-query";
import { globalContext } from "../../context/GlobalContext";
import RoomTimelineCalendar from "../../components/reception/RoomTimelineCalendar";
import { RowActionMenu } from "../../components/common/RowActionMenu";
import {
  checkInByQr,
  getHostBookings,
  updateBookingStatus,
} from "../../services/BookingService";
import { getListRoomTypes } from "../../services/RoomService";
import {
  createWalkInBooking,
  getBookingPaymentStatus,
  getFeedbackQrForBooking,
  type FeedbackQrInfo,
  type WalkInBookingResponse,
} from "../../services/WalkInFeedbackService";
import { extractErrorMessage } from "../../types/api";

const RECEPTION_TABS = [
  { key: "CONFIRMED", label: "Sắp nhận phòng" },
  { key: "CHECKED_IN", label: "Đang lưu trú" },
  { key: "CHECKED_OUT", label: "Đã trả phòng" },
  { key: "NO_SHOW", label: "Khách không đến" },
];

const formatVND = (v?: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(v) || 0);

const ReceptionDeskPage: React.FC = () => {
  const { notification } = App.useApp();
  const ctx = useContext(globalContext);
  const currentHotel = ctx?.currentHotel || ctx?.listHotel?.[0] || null;
  const accommodationId = currentHotel?.accommodationId || ctx?.selectedAccommodationId || null;

  const [viewMode, setViewMode] = useState<"calendar" | "table">("calendar");
  const [timelineRefresh, setTimelineRefresh] = useState<number>(0);
  const [statusTab, setStatusTab] = useState<string>("CONFIRMED");
  const [keyword, setKeyword] = useState<string>("");
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
  const [qrToken, setQrToken] = useState<string>("");
  const [qrSubmitting, setQrSubmitting] = useState<boolean>(false);

  // Walk-in Booking modal
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);
  const [walkInForm] = Form.useForm();
  const paymentMethodWatch = Form.useWatch("paymentMethod", walkInForm) || "CASH";

  // VNPay QR payment modal + polling
  const [vnPayQrData, setVnPayQrData] = useState<WalkInBookingResponse | null>(null);
  const [vnPayPaid, setVnPayPaid] = useState(false);

  // Private Feedback QR modal
  const [feedbackQrInfo, setFeedbackQrInfo] = useState<FeedbackQrInfo | null>(null);
  const [loadingFeedbackQrId, setLoadingFeedbackQrId] = useState<number | null>(null);

  const { data: bookings = [], isLoading, refetch } = useQuery({
    queryKey: ["reception", "bookings", accommodationId ?? "all", statusTab],
    queryFn: async () => {
      const res: any = await (getHostBookings as any)({
        accommodationId,
        status: statusTab,
        page: 0,
        size: 50,
      });
      const raw = res?.data ?? res ?? [];
      return Array.isArray(raw) ? raw : Array.isArray(raw?.content) ? raw.content : [];
    },
  });

  const roomTypesQuery = useQuery({
    queryKey: ["reception", "room-types", accommodationId],
    queryFn: async () => {
      const res: any = await getListRoomTypes({ accommodationId: Number(accommodationId), page: 0, size: 50 });
      const raw = res?.data ?? res ?? [];
      return Array.isArray(raw) ? raw : Array.isArray(raw?.content) ? raw.content : [];
    },
    enabled: Boolean(accommodationId) && walkInOpen,
  });

  // Polling trạng thái thanh toán VNPay QR tại quầy mỗi 3 giây
  useEffect(() => {
    if (!vnPayQrData || vnPayPaid) return;
    const bookingId = vnPayQrData.booking.bookingId;
    const timer = window.setInterval(async () => {
      try {
        const st = await getBookingPaymentStatus(bookingId);
        if (st.paid) {
          setVnPayPaid(true);
          notification.success({
            title: `Thanh toán VNPay thành công cho đơn #${bookingId}!`,
            description: "Doanh thu đã được cộng trực tiếp (0% hoa hồng) vào Ví Cơ sở.",
          });
          refetch();
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời trong khi polling
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [vnPayQrData, vnPayPaid, notification, refetch]);

  const filteredBookings = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return bookings;
    return bookings.filter(
      (b: any) =>
        String(b.bookingId).includes(q) ||
        (b.customerName || "").toLowerCase().includes(q) ||
        (b.customerPhone || "").toLowerCase().includes(q)
    );
  }, [bookings, keyword]);

  const handleRefreshAll = () => {
    refetch();
    setTimelineRefresh((n) => n + 1);
  };

  const handleStatusUpdate = async (bookingId: number, status: string, label: string) => {
    try {
      await updateBookingStatus(bookingId, status);
      notification.success({ title: `Đơn #${bookingId}: ${label} thành công` });
      handleRefreshAll();
    } catch (error) {
      notification.error({
        title: "Thao tác thất bại",
        description: extractErrorMessage(error),
      });
    }
  };

  const handleSelectEmptySlot = (roomTypeId: number, checkInDate: Dayjs) => {
    walkInForm.setFieldsValue({
      roomTypeId,
      paymentMethod: "CASH",
      checkInImmediately: checkInDate.isSame(dayjs().startOf("day"), "day"),
      dateRange: [checkInDate, checkInDate.add(1, "day")],
    });
    setWalkInOpen(true);
  };

  const handleQrCheckIn = async () => {
    if (!qrToken.trim()) {
      notification.warning({ title: "Vui lòng quét hoặc dán mã QR Check-in." });
      return;
    }
    try {
      setQrSubmitting(true);
      const res: any = await checkInByQr(qrToken.trim());
      const detail = res?.data ?? res;
      notification.success({
        title: "Nhận phòng bằng mã QR thành công",
        description: `Đơn #${detail?.bookingId ?? ""} — Khách: ${detail?.customerName ?? ""} (Phòng ${detail?.roomNumber ?? ""})`,
      });
      setQrToken("");
      setQrModalOpen(false);
      handleRefreshAll();
    } catch (error) {
      notification.error({
        title: "Xác thực QR Check-in thất bại",
        description: extractErrorMessage(error),
      });
    } finally {
      setQrSubmitting(false);
    }
  };

  const handleCreateWalkIn = async (values: any) => {
    setWalkInSubmitting(true);
    try {
      const [checkIn, checkOut] = values.dateRange;
      const res = await createWalkInBooking({
        roomTypeId: Number(values.roomTypeId),
        customerName: values.customerName,
        customerPhone: values.customerPhone,
        customerEmail: values.customerEmail || undefined,
        checkInDate: checkIn.format("YYYY-MM-DD"),
        checkOutDate: checkOut.format("YYYY-MM-DD"),
        paymentMethod: values.paymentMethod,
        checkInImmediately: values.paymentMethod === "CASH" ? Boolean(values.checkInImmediately) : false,
      });

      setWalkInOpen(false);
      walkInForm.resetFields();

      if (res.paymentProvider === "VNPAY" && res.paymentUrl) {
        setVnPayPaid(false);
        setVnPayQrData(res);
      } else {
        notification.success({
          title: `Tạo đơn tại quầy #${res.booking.bookingId} thành công`,
          description: `Phòng ${res.booking.roomNumber} (${res.booking.roomType}) • Đã thu tiền mặt ${formatVND(res.booking.finalPrice)}`,
        });
        setStatusTab(res.booking.status === "CHECKED_IN" ? "CHECKED_IN" : "CONFIRMED");
      }
      handleRefreshAll();
    } catch (error) {
      notification.error({
        title: "Không thể tạo đơn tại quầy",
        description: extractErrorMessage(error),
      });
    } finally {
      setWalkInSubmitting(false);
    }
  };

  const handleOpenFeedbackQr = async (bookingId: number) => {
    setLoadingFeedbackQrId(bookingId);
    try {
      const info = await getFeedbackQrForBooking(bookingId);
      setFeedbackQrInfo(info);
    } catch (error) {
      notification.warning({
        title: "Không thể cấp mã QR phản hồi nội bộ",
        description: extractErrorMessage(error),
      });
    } finally {
      setLoadingFeedbackQrId(null);
    }
  };

  const feedbackUrl = feedbackQrInfo
    ? `${window.location.origin}/feedback?token=${encodeURIComponent(feedbackQrInfo.token)}`
    : "";

  const columns = [
    {
      title: "Mã đơn",
      dataIndex: "bookingId",
      key: "bookingId",
      width: 100,
      render: (id: number, rec: any) => (
        <div className="flex flex-col items-start gap-1">
          <span className="font-mono font-semibold text-slate-800">#{id}</span>
          {rec.bookingSource === "WALK_IN" && <Tag color="cyan">Tại quầy</Tag>}
        </div>
      ),
    },
    {
      title: "Khách hàng",
      key: "customer",
      width: 180,
      render: (_: unknown, rec: any) => (
        <div>
          <div className="font-semibold text-slate-800">{rec.customerName}</div>
          <div className="text-xs text-slate-500">{rec.customerPhone}</div>
        </div>
      ),
    },
    {
      title: "Hạng phòng",
      key: "roomType",
      render: (_: unknown, rec: any) => (
        <span className="font-medium text-slate-800">
          {rec.roomTypeName || rec.roomType || "—"}
        </span>
      ),
    },
    {
      title: "Số phòng",
      key: "roomNumber",
      width: 115,
      align: "center" as const,
      render: (_: unknown, rec: any) => (
        <Tag color="blue" className="m-0 font-semibold">
          {rec.roomNumber || "Chưa gán"}
        </Tag>
      ),
    },
    {
      title: "Nhận phòng",
      dataIndex: "checkInAt",
      key: "checkInAt",
      width: 120,
      align: "center" as const,
      render: (v: string) => (
        <span className="text-sm text-slate-700">
          {v ? new Date(v).toLocaleDateString("vi-VN") : "—"}
        </span>
      ),
    },
    {
      title: "Trả phòng",
      dataIndex: "checkOutAt",
      key: "checkOutAt",
      width: 120,
      align: "center" as const,
      render: (v: string) => (
        <span className="text-sm text-slate-700">
          {v ? new Date(v).toLocaleDateString("vi-VN") : "—"}
        </span>
      ),
    },
    {
      title: "Tổng tiền",
      dataIndex: "finalPrice",
      key: "finalPrice",
      width: 145,
      align: "right" as const,
      render: (v: number) => (
        <strong className="font-semibold text-slate-800 whitespace-nowrap">
          {formatVND(v)}
        </strong>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 85,
      align: "center" as const,
      fixed: "right" as const,
      render: (_: unknown, rec: any) => {
        const items: any[] = [];

        if (rec.status === "CONFIRMED") {
          items.push(
            {
              key: "check-in",
              label: "Nhận phòng",
              icon: <LoginOutlined className="text-primary-600" />,
              confirm: {
                title: `Xác nhận nhận phòng cho đơn #${rec.bookingId}?`,
                content: `Khách hàng: ${rec.customerName || "—"} • Phòng ${rec.roomNumber || "—"}.`,
                okText: "Nhận phòng",
              },
              onClick: () => handleStatusUpdate(rec.bookingId, "CHECKED_IN", "Nhận phòng"),
            },
            { type: "divider" },
            {
              key: "no-show",
              label: "Đánh dấu khách không đến",
              icon: <StopOutlined />,
              danger: true,
              confirm: {
                title: `Đánh dấu khách không đến cho đơn #${rec.bookingId}?`,
                content: `Khách hàng: ${rec.customerName || "—"} • Phòng ${rec.roomNumber || "—"}.`,
                okText: "Xác nhận",
                okType: "danger",
              },
              onClick: () =>
                handleStatusUpdate(rec.bookingId, "NO_SHOW", "Đánh dấu không đến"),
            }
          );
        } else if (rec.status === "CHECKED_IN") {
          items.push({
            key: "check-out",
            label: "Trả phòng",
            icon: <LogoutOutlined className="text-primary-600" />,
            confirm: {
              title: `Xác nhận trả phòng cho đơn #${rec.bookingId}?`,
              content: `Khách hàng: ${rec.customerName || "—"} • Phòng ${rec.roomNumber || "—"}.`,
              okText: "Trả phòng",
            },
            onClick: () => handleStatusUpdate(rec.bookingId, "CHECKED_OUT", "Trả phòng"),
          });
        } else if (rec.status === "CHECKED_OUT") {
          items.push({
            key: "feedback-qr",
            label: "Mã QR phản hồi",
            icon: <MessageOutlined className="text-primary-600" />,
            disabled: loadingFeedbackQrId === rec.bookingId,
            onClick: () => handleOpenFeedbackQr(rec.bookingId),
          });
        }

        if (items.length === 0) {
          return <span className="text-slate-400 text-xs">—</span>;
        }

        return <RowActionMenu items={items} />;
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 m-0">Bàn Lễ Tân</h1>
          <p className="text-xs text-slate-500 mt-1">
            Xem lịch phòng trống, đặt phòng tại quầy và xử lý nhận trả phòng.
          </p>
        </div>
        <Space wrap>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            disabled={!accommodationId}
            onClick={() => {
              walkInForm.setFieldsValue({
                paymentMethod: "CASH",
                checkInImmediately: true,
                dateRange: [dayjs(), dayjs().add(1, "day")],
              });
              setWalkInOpen(true);
            }}
          >
            Đặt phòng tại quầy
          </Button>
          <Button icon={<QrcodeOutlined />} onClick={() => setQrModalOpen(true)}>
            Quét mã nhận phòng
          </Button>
          <Button icon={<ReloadOutlined />} onClick={handleRefreshAll}>
            Làm mới
          </Button>
        </Space>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-3">
        <Segmented
          value={viewMode}
          onChange={(val) => setViewMode(val as "calendar" | "table")}
          options={[
            {
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarOutlined /> Lịch phòng trực quan
                </span>
              ),
              value: "calendar",
            },
            {
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <UnorderedListOutlined /> Danh sách bảng
                </span>
              ),
              value: "table",
            },
          ]}
        />
      </div>

      {viewMode === "calendar" ? (
        <RoomTimelineCalendar
          accommodationId={accommodationId}
          onSelectEmptySlot={handleSelectEmptySlot}
          onStatusUpdate={handleStatusUpdate}
          onOpenFeedbackQr={handleOpenFeedbackQr}
          refreshSignal={timelineRefresh}
        />
      ) : (
        <Card styles={{ body: { padding: 16 } }}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <Input
              prefix={<SearchOutlined />}
              placeholder="Tìm nhanh theo mã đơn, tên khách hoặc SĐT..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              allowClear
              style={{ maxWidth: 340 }}
            />
          </div>

          <Tabs
            activeKey={statusTab}
            onChange={(k) => setStatusTab(k)}
            items={RECEPTION_TABS}
          />

          <Table
            rowKey="bookingId"
            loading={isLoading}
            columns={columns}
            dataSource={filteredBookings}
            scroll={{ x: 760 }}
            pagination={{ pageSize: 10 }}
          />
        </Card>
      )}

      {/* Modal 1: Tạo đơn đặt phòng tại quầy */}
      <Modal
        title="Đặt phòng tại quầy"
        open={walkInOpen}
        onCancel={() => setWalkInOpen(false)}
        onOk={() => walkInForm.submit()}
        okText="Tạo đơn đặt phòng"
        cancelText="Hủy"
        confirmLoading={walkInSubmitting}
        width="min(560px, 95vw)"
      >
        <Form form={walkInForm} layout="vertical" onFinish={handleCreateWalkIn}>
          <Form.Item
            label="Chọn loại phòng"
            name="roomTypeId"
            rules={[{ required: true, message: "Vui lòng chọn loại phòng" }]}
          >
            <Select
              loading={roomTypesQuery.isLoading}
              placeholder="Chọn loại phòng còn trống..."
              options={(roomTypesQuery.data || []).map((rt: any) => ({
                value: rt.roomtypeId ?? rt.roomTypeId ?? rt.id,
                label: `${rt.name} — ${formatVND(rt.price)} / đêm`,
              }))}
            />
          </Form.Item>

          <Form.Item
            label="Ngày nhận phòng — Ngày trả phòng"
            name="dateRange"
            rules={[{ required: true, message: "Vui lòng chọn ngày lưu trú" }]}
          >
            <DatePicker.RangePicker
              className="w-full"
              format="DD/MM/YYYY"
              disabledDate={(current) => Boolean(current && current < dayjs().startOf("day"))}
            />
          </Form.Item>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Form.Item
              label="Họ tên khách hàng"
              name="customerName"
              rules={[{ required: true, message: "Vui lòng nhập tên khách" }]}
            >
              <Input placeholder="Nguyễn Văn A" />
            </Form.Item>
            <Form.Item
              label="Số điện thoại"
              name="customerPhone"
              rules={[{ required: true, message: "Vui lòng nhập số điện thoại" }]}
            >
              <Input placeholder="0901234567" />
            </Form.Item>
          </div>

          <Form.Item label="Email khách hàng (Không bắt buộc)" name="customerEmail">
            <Input placeholder="khach@example.com" />
          </Form.Item>

          <Form.Item label="Phương thức thanh toán tại quầy" name="paymentMethod">
            <Radio.Group className="w-full">
              <Space direction="vertical" className="w-full">
                <Radio value="CASH">
                  <strong>Tiền mặt tại quầy</strong>{" "}
                  <span className="text-xs text-slate-500">(Ghi sổ thu tiền mặt — không cộng Ví điện tử)</span>
                </Radio>
                <Radio value="VNPAY">
                  <strong>Quét mã VNPay QR</strong>{" "}
                  <span className="text-xs text-slate-500">(Miễn 0% hoa hồng sàn — cộng Ví cơ sở sau thanh toán)</span>
                </Radio>
              </Space>
            </Radio.Group>
          </Form.Item>

          {paymentMethodWatch === "CASH" && (
            <Form.Item name="checkInImmediately" valuePropName="checked">
              <Checkbox>Xác nhận nhận phòng ngay (Chuyển thẳng sang Đang lưu trú)</Checkbox>
            </Form.Item>
          )}
        </Form>
      </Modal>

      {/* Modal 2: Mã QR thanh toán VNPay tại quầy + Polling */}
      <Modal
        title={vnPayQrData ? `Quét mã VNPay QR — Đơn #${vnPayQrData.booking.bookingId}` : "Thanh toán VNPay QR"}
        open={Boolean(vnPayQrData)}
        onCancel={() => setVnPayQrData(null)}
        footer={[
          vnPayQrData?.paymentUrl && !vnPayPaid && (
            <Button
              key="open"
              icon={<LinkOutlined />}
              onClick={() => window.open(vnPayQrData.paymentUrl!, "_blank")}
            >
              Mở trang VNPay
            </Button>
          ),
          <Button key="close" type="primary" onClick={() => setVnPayQrData(null)}>
            Đóng
          </Button>,
        ]}
      >
        {vnPayQrData && (
          <div className="flex flex-col items-center text-center space-y-4 py-2">
            {vnPayPaid ? (
              <Alert
                type="success"
                showIcon
                title="Thanh toán VNPay thành công! Đơn đặt phòng đã được xác nhận."
              />
            ) : (
              <>
                <div className="text-sm text-slate-600">
                  Mời khách hàng quét mã QR bên dưới để thanh toán{" "}
                  <strong className="text-blue-700 text-base">
                    {formatVND(vnPayQrData.booking.finalPrice)}
                  </strong>
                </div>
                <QRCode value={vnPayQrData.paymentUrl || ""} size={220} />
                <div className="text-xs text-slate-500">
                  Phòng {vnPayQrData.booking.roomNumber} ({vnPayQrData.booking.roomType}) • Đang tự động kiểm tra trạng thái thanh toán...
                </div>
              </>
            )}
          </div>
        )}
      </Modal>

      {/* Modal 3: Mã QR Phản hồi nội bộ sau Checkout */}
      <Modal
        title={feedbackQrInfo ? `Mã QR Phản Hồi Nội Bộ — Đơn #${feedbackQrInfo.bookingId}` : "Mã QR Phản Hồi"}
        open={Boolean(feedbackQrInfo)}
        onCancel={() => setFeedbackQrInfo(null)}
        footer={[
          <Button
            key="copy"
            icon={<CopyOutlined />}
            onClick={() => {
              navigator.clipboard?.writeText(feedbackUrl);
              notification.success({ title: "Đã sao chép đường dẫn phản hồi" });
            }}
          >
            Sao chép link
          </Button>,
          <Button
            key="open"
            type="primary"
            icon={<LinkOutlined />}
            onClick={() => window.open(feedbackUrl, "_blank")}
          >
            Mở trang phản hồi
          </Button>,
        ]}
      >
        {feedbackQrInfo && (
          <div className="flex flex-col items-center text-center space-y-3 py-2">
            <Alert
              type="info"
              showIcon
              title="Mã QR chỉ sử dụng 1 lần trong 48 giờ. Phản hồi lưu nội bộ cho cơ sở và không ảnh hưởng điểm sao công khai trên sàn."
            />
            <QRCode value={feedbackUrl} size={220} />
            <div className="text-sm font-semibold text-slate-800">
              {feedbackQrInfo.accommodationName} — Phòng {feedbackQrInfo.roomNumber}
            </div>
            <div className="text-xs text-slate-500">
              Khách hàng: {feedbackQrInfo.customerName}
            </div>
          </div>
        )}
      </Modal>

      {/* Modal 4: Xác thực mã QR nhận phòng */}
      <Modal
        title="Xác thực mã QR nhận phòng"
        open={qrModalOpen}
        onCancel={() => setQrModalOpen(false)}
        onOk={handleQrCheckIn}
        okText="Xác nhận nhận phòng"
        confirmLoading={qrSubmitting}
        width="min(520px, 92vw)"
      >
        <div className="space-y-3">
          <Alert
            type="info"
            showIcon
            title="Hệ thống kiểm tra mã xác thực, hạn sử dụng 24 giờ và đối chiếu đúng cơ sở lưu trú trước khi nhận phòng."
          />
          <Input.TextArea
            rows={3}
            value={qrToken}
            onChange={(e) => setQrToken(e.target.value)}
            placeholder="Quét hoặc dán mã QR nhận phòng tại đây..."
          />
        </div>
      </Modal>
    </div>
  );
};

export default ReceptionDeskPage;
