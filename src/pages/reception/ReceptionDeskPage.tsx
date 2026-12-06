import React, { useContext, useMemo, useState } from "react";
import {
  Alert,
  App,
  Button,
  Card,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tabs,
  Tag,
} from "antd";
import {
  LoginOutlined,
  LogoutOutlined,
  QrcodeOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { globalContext } from "../../context/GlobalContext";
import {
  checkInByQr,
  getHostBookings,
  updateBookingStatus,
} from "../../services/BookingService";
import { extractErrorMessage } from "../../types/api";

const RECEPTION_TABS = [
  { key: "CONFIRMED", label: "Sắp Check-in (CONFIRMED)" },
  { key: "CHECKED_IN", label: "Đang lưu trú (CHECKED_IN)" },
  { key: "CHECKED_OUT", label: "Đã Check-out" },
  { key: "NO_SHOW", label: "Không đến (NO_SHOW)" },
];

const ReceptionDeskPage: React.FC = () => {
  const { notification } = App.useApp();
  const ctx = useContext(globalContext);
  const accommodationId = ctx?.selectedAccommodationId || null;

  const [statusTab, setStatusTab] = useState<string>("CONFIRMED");
  const [keyword, setKeyword] = useState<string>("");
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
  const [qrToken, setQrToken] = useState<string>("");
  const [qrSubmitting, setQrSubmitting] = useState<boolean>(false);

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

  const handleStatusUpdate = async (bookingId: number, status: string, label: string) => {
    try {
      await updateBookingStatus(bookingId, status);
      notification.success({ message: `Đơn #${bookingId}: ${label} thành công` });
      refetch();
    } catch (error) {
      notification.error({
        message: "Thao tác thất bại",
        description: extractErrorMessage(error),
      });
    }
  };

  const handleQrCheckIn = async () => {
    if (!qrToken.trim()) {
      notification.warning({ message: "Vui lòng quét hoặc dán mã QR Check-in." });
      return;
    }
    try {
      setQrSubmitting(true);
      const res: any = await checkInByQr(qrToken.trim());
      const detail = res?.data ?? res;
      notification.success({
        message: "Check-in bằng mã QR thành công",
        description: `Đơn #${detail?.bookingId ?? ""} — Khách: ${detail?.customerName ?? ""} (Phòng ${detail?.roomNumber ?? ""})`,
      });
      setQrToken("");
      setQrModalOpen(false);
      refetch();
    } catch (error) {
      notification.error({
        message: "Xác thực QR Check-in thất bại",
        description: extractErrorMessage(error),
      });
    } finally {
      setQrSubmitting(false);
    }
  };

  const columns = [
    {
      title: "Mã đơn",
      dataIndex: "bookingId",
      key: "bookingId",
      width: 90,
      render: (id: number) => <span className="font-mono font-semibold">#{id}</span>,
    },
    {
      title: "Khách lưu trú",
      key: "customer",
      render: (_: unknown, rec: any) => (
        <div>
          <div className="font-semibold text-slate-800">{rec.customerName}</div>
          <div className="text-xs text-slate-500">{rec.customerPhone}</div>
        </div>
      ),
    },
    {
      title: "Phòng",
      key: "room",
      render: (_: unknown, rec: any) => (
        <div>
          <div className="font-medium text-xs">{rec.roomTypeName || "—"}</div>
          <Tag color="blue">Phòng #{rec.roomNumber || "—"}</Tag>
        </div>
      ),
    },
    {
      title: "Nhận / Trả",
      key: "dates",
      render: (_: unknown, rec: any) => (
        <div className="text-xs">
          <div>Vào: {rec.checkInAt ? new Date(rec.checkInAt).toLocaleDateString("vi-VN") : "—"}</div>
          <div>Ra: {rec.checkOutAt ? new Date(rec.checkOutAt).toLocaleDateString("vi-VN") : "—"}</div>
        </div>
      ),
    },
    {
      title: "Thao tác Lễ tân",
      key: "actions",
      render: (_: unknown, rec: any) => (
        <Space wrap>
          {rec.status === "CONFIRMED" && (
            <>
              <Popconfirm
                title={`Check-in cho đơn #${rec.bookingId}?`}
                onConfirm={() => handleStatusUpdate(rec.bookingId, "CHECKED_IN", "Check-in")}
              >
                <Button type="primary" size="small" icon={<LoginOutlined />}>
                  Check-in
                </Button>
              </Popconfirm>
              <Popconfirm
                title="Đánh dấu khách không đến (NO_SHOW)?"
                description="Chỉ áp dụng sau giờ nhận phòng tiêu chuẩn 6 giờ."
                onConfirm={() => handleStatusUpdate(rec.bookingId, "NO_SHOW", "Đánh dấu NO_SHOW")}
              >
                <Button danger size="small" icon={<StopOutlined />}>
                  No-show
                </Button>
              </Popconfirm>
            </>
          )}
          {rec.status === "CHECKED_IN" && (
            <Popconfirm
              title={`Check-out cho đơn #${rec.bookingId}?`}
              onConfirm={() => handleStatusUpdate(rec.bookingId, "CHECKED_OUT", "Check-out")}
            >
              <Button type="primary" ghost size="small" icon={<LogoutOutlined />}>
                Check-out
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 m-0">
            Bàn Lễ Tân — Điều Phối Check-in / Check-out
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Quét mã QR ký HMAC-SHA256 để nhận phòng nhanh, trả phòng và xử lý No-show.
          </p>
        </div>
        <Space wrap>
          <Button
            type="primary"
            icon={<QrcodeOutlined />}
            onClick={() => setQrModalOpen(true)}
          >
            Quét / Nhập QR Check-in
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
            Làm mới
          </Button>
        </Space>
      </div>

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

      <Modal
        title="Xác thực Check-in bằng mã QR (HMAC-SHA256)"
        open={qrModalOpen}
        onCancel={() => setQrModalOpen(false)}
        onOk={handleQrCheckIn}
        okText="Xác thực & Check-in"
        confirmLoading={qrSubmitting}
        width="min(520px, 92vw)"
      >
        <div className="space-y-3">
          <Alert
            type="info"
            showIcon
            message="Cơ chế bảo mật QR v2.0"
            description="Hệ thống kiểm tra chữ ký số HMAC-SHA256, hạn sử dụng 24 giờ và đối chiếu đúng cơ sở lưu trú trước khi chuyển đơn sang CHECKED_IN."
          />
          <Input.TextArea
            rows={3}
            value={qrToken}
            onChange={(e) => setQrToken(e.target.value)}
            placeholder="Quét hoặc dán chuỗi checkInQrToken tại đây..."
          />
        </div>
      </Modal>
    </div>
  );
};

export default ReceptionDeskPage;
