import { Table, Tag } from "antd";
import {
  CloseCircleOutlined,
  EyeOutlined,
  LoginOutlined,
  LogoutOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { BOOKING_STATUS_CONFIG } from "../../config/themeConfig";
import RowActionMenu from "../common/RowActionMenu";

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
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(Number(value) || 0);

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

const BookingTable = ({
  bookingPage,
  currentPage,
  setCurrentPage,
  currentPageSize,
  setCurrentPageSize,
  isLoading = false,
  canCancel = true,
  onViewDetail,
  onCheckIn,
  onCheckOut,
  onMarkNoShow,
  onOpenCancelModal,
}) => {
  const renderButtonAction = (record) => {
    const isConfirmed = record.status === "CONFIRMED" || record.status === "PENDING";
    const isCheckedIn = record.status === "CHECKED_IN";
    const customerLabel = record.customerName || "Khách vãng lai";

    const items = [
      {
        key: "view-detail",
        label: "Xem chi tiết",
        icon: <EyeOutlined />,
        hidden: !onViewDetail,
        onClick: () => onViewDetail?.(record),
      },
      { type: "divider" },
      {
        key: "check-in",
        label: "Nhận phòng",
        icon: <LoginOutlined className="text-emerald-600" />,
        hidden: !(isConfirmed && onCheckIn),
        confirm: {
          title: `Xác nhận nhận phòng đơn #${record.bookingId}?`,
          content: `Khách hàng: ${customerLabel}`,
          okText: "Nhận phòng",
          cancelText: "Đóng",
        },
        onClick: () => onCheckIn?.(record),
      },
      {
        key: "check-out",
        label: "Trả phòng",
        icon: <LogoutOutlined className="text-primary-600" />,
        hidden: !(isCheckedIn && onCheckOut),
        confirm: {
          title: `Xác nhận trả phòng đơn #${record.bookingId}?`,
          content: `Khách hàng: ${customerLabel}`,
          okText: "Trả phòng",
          cancelText: "Đóng",
        },
        onClick: () => onCheckOut?.(record),
      },
      { type: "divider" },
      {
        key: "no-show",
        label: "Đánh dấu khách không đến",
        icon: <StopOutlined />,
        danger: true,
        hidden: !(isConfirmed && onMarkNoShow),
        confirm: {
          title: `Đánh dấu khách không đến cho đơn #${record.bookingId}?`,
          content: "Chỉ áp dụng sau giờ nhận phòng tiêu chuẩn 6 giờ.",
          okText: "Đánh dấu",
          cancelText: "Đóng",
          okDanger: true,
        },
        onClick: () => onMarkNoShow?.(record),
      },
      {
        key: "cancel",
        label: "Hủy đơn (Hoàn tiền 100%)",
        icon: <CloseCircleOutlined />,
        danger: true,
        hidden: !(isConfirmed && canCancel && onOpenCancelModal),
        onClick: () => onOpenCancelModal?.(record),
      },
    ];

    return (
      <RowActionMenu
        items={items}
        ariaLabel={`Thao tác đơn đặt phòng #${record.bookingId}`}
      />
    );
  };

  const columns = [
    {
      title: "Mã đơn",
      dataIndex: "bookingId",
      key: "bookingId",
      width: 90,
      align: "center",
      render: (id) => (
        <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 tabular-nums">
          #{id}
        </span>
      ),
    },
    {
      title: "Khách hàng",
      key: "customerName",
      width: 220,
      render: (_, record) => (
        <div className="flex flex-col">
          <span className="font-semibold text-slate-800 text-sm">
            {record.customerName || "Khách vãng lai"}
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            {record.customerPhone || "—"}
          </span>
          {record.customerEmail && (
            <span className="text-xs text-slate-400 truncate max-w-[200px]">
              {record.customerEmail}
            </span>
          )}
        </div>
      ),
    },
    {
      title: "Hạng phòng",
      key: "roomType",
      width: 190,
      render: (_, record) => (
        <span className="font-medium text-slate-800 text-sm">
          {record.roomTypeName || record.roomType || "Phòng tiêu chuẩn"}
        </span>
      ),
    },
    {
      title: "Số phòng",
      key: "roomNumber",
      width: 115,
      align: "center",
      render: (_, record) => (
        <Tag color="blue" className="m-0 font-mono font-semibold">
          {record.roomNumber || "Chưa gán"}
        </Tag>
      ),
    },
    {
      title: "Nhận phòng",
      key: "checkInAt",
      width: 115,
      align: "center",
      render: (_, record) => (
        <span className="text-sm text-slate-700 tabular-nums">
          {formatDate(record.checkInDate || record.checkInAt)}
        </span>
      ),
    },
    {
      title: "Trả phòng",
      key: "checkOutAt",
      width: 115,
      align: "center",
      render: (_, record) => (
        <span className="text-sm text-slate-700 tabular-nums">
          {formatDate(record.checkOutDate || record.checkOutAt)}
        </span>
      ),
    },
    {
      title: "Tổng thanh toán",
      dataIndex: "finalPrice",
      key: "finalPrice",
      width: 145,
      align: "right",
      render: (finalPrice) => (
        <span className="font-bold text-slate-800 text-sm tabular-nums whitespace-nowrap">
          {formatVND(finalPrice)}
        </span>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 150,
      align: "center",
      render: (status) => {
        const config = BOOKING_STATUS_CONFIG?.[status] ||
          V2_STATUS_FALLBACK[status] || {
            tagColor: "default",
            label: status || "Không xác định",
          };
        return (
          <Tag color={config.tagColor} className="m-0 font-medium text-xs px-2 py-0.5">
            {config.label}
          </Tag>
        );
      },
    },
    {
      title: "Thao tác",
      key: "action",
      width: 85,
      align: "center",
      fixed: "right",
      render: (_, record) => renderButtonAction(record),
    },
  ];

  const content = bookingPage?.content || [];
  const totalItems = Number(
    bookingPage?.totalElements ?? bookingPage?.page?.totalElements ?? content.length
  );

  return (
    <Table
      rowKey="bookingId"
      columns={columns}
      dataSource={content}
      loading={isLoading}
      scroll={{ x: 1200 }}
      pagination={{
        showSizeChanger: true,
        pageSizeOptions: ["5", "10", "20", "50"],
        current: currentPage + 1,
        pageSize: currentPageSize,
        total: totalItems,
        onChange: (page, pageSize) => {
          setCurrentPage(page - 1);
          setCurrentPageSize(pageSize);
        },
        showTotal: (total) => `Tổng cộng ${total} đơn đặt phòng`,
      }}
    />
  );
};

export default BookingTable;
