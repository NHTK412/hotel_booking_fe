import { Button, Table, Tag, Space, Tooltip, Popconfirm } from "antd";
import {
  CloseCircleOutlined,
  EyeOutlined,
  LoginOutlined,
  LogoutOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { BOOKING_STATUS_CONFIG } from "../../config/themeConfig";

const V2_STATUS_FALLBACK = {
  WAITING_FOR_PAYMENT: { tagColor: "gold", label: "Chờ thanh toán" },
  CONFIRMED: { tagColor: "green", label: "Đã xác nhận" },
  CHECKED_IN: { tagColor: "blue", label: "Đang lưu trú" },
  CHECKED_OUT: { tagColor: "cyan", label: "Đã trả phòng" },
  CANCELED: { tagColor: "red", label: "Đã hủy" },
  EXPIRED: { tagColor: "default", label: "Hết hạn thanh toán" },
  NO_SHOW: { tagColor: "volcano", label: "Không đến (No-show)" },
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

    return (
      <Space size="small">
        {onViewDetail && (
          <Tooltip title="Xem chi tiết">
            <Button
              type="text"
              icon={<EyeOutlined className="!text-slate-600 !text-base" />}
              onClick={() => onViewDetail(record)}
            />
          </Tooltip>
        )}

        {isConfirmed && onCheckIn && (
          <Popconfirm
            title="Xác nhận nhận phòng (Check-in)?"
            description={`Đơn #${record.bookingId} — ${record.customerName}`}
            okText="Xác nhận"
            cancelText="Đóng"
            onConfirm={() => onCheckIn(record)}
          >
            <Tooltip title="Nhận phòng (Check-in)">
              <Button
                type="text"
                icon={<LoginOutlined className="!text-green-600 !text-base" />}
              />
            </Tooltip>
          </Popconfirm>
        )}

        {isConfirmed && onMarkNoShow && (
          <Popconfirm
            title="Đánh dấu khách không đến (NO_SHOW)?"
            description="Chỉ áp dụng sau giờ nhận phòng tiêu chuẩn 6 giờ."
            okText="Đánh dấu"
            cancelText="Đóng"
            onConfirm={() => onMarkNoShow(record)}
          >
            <Tooltip title="Đánh dấu No-show">
              <Button
                type="text"
                icon={<StopOutlined className="!text-orange-600 !text-base" />}
              />
            </Tooltip>
          </Popconfirm>
        )}

        {isConfirmed && canCancel && onOpenCancelModal && (
          <Tooltip title="Hủy đơn (Hoàn tiền 100%)">
            <Button
              type="text"
              icon={<CloseCircleOutlined className="!text-red-600 !text-base" />}
              onClick={() => onOpenCancelModal(record)}
            />
          </Tooltip>
        )}

        {isCheckedIn && onCheckOut && (
          <Popconfirm
            title="Xác nhận trả phòng (Check-out)?"
            description={`Đơn #${record.bookingId} — ${record.customerName}`}
            okText="Trả phòng"
            cancelText="Đóng"
            onConfirm={() => onCheckOut(record)}
          >
            <Tooltip title="Trả phòng (Check-out)">
              <Button
                type="text"
                icon={<LogoutOutlined className="!text-blue-600 !text-base" />}
              />
            </Tooltip>
          </Popconfirm>
        )}
      </Space>
    );
  };

  const columns = [
    {
      title: "Mã",
      dataIndex: "bookingId",
      key: "bookingId",
      width: 90,
      align: "center",
      render: (id) => (
        <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
          #{id}
        </span>
      ),
    },
    {
      title: "Khách hàng",
      key: "customerName",
      width: 210,
      render: (_, record) => (
        <div className="flex flex-col">
          <span className="font-bold text-slate-800 text-sm">
            {record.customerName || "Khách vãng lai"}
          </span>
          <span className="text-xs text-slate-500">{record.customerPhone || "—"}</span>
          <span className="text-xs text-slate-400 truncate max-w-[190px]">
            {record.customerEmail || "—"}
          </span>
        </div>
      ),
    },
    {
      title: "Cơ sở & Hạng phòng",
      key: "accommodationAndRoom",
      width: 240,
      render: (_, record) => (
        <div className="flex flex-col gap-1">
          {record.accommodationName && (
            <Tag color="cyan" className="text-[11px] m-0 font-medium truncate max-w-[200px] w-fit">
              {record.accommodationName}
            </Tag>
          )}
          <span className="font-semibold text-slate-700 text-xs line-clamp-1">
            {record.roomTypeName || record.roomType || "Phòng tiêu chuẩn"}
          </span>
          {record.roomNumber && (
            <span className="text-[11px] text-slate-500 font-mono">
              Số phòng: <strong className="text-slate-700">#{record.roomNumber}</strong>
            </span>
          )}
        </div>
      ),
    },
    {
      title: "Thời gian lưu trú",
      key: "stayDates",
      width: 160,
      render: (_, record) => {
        const inDate = record.checkInDate || record.checkInAt;
        const outDate = record.checkOutDate || record.checkOutAt;
        return (
          <div className="flex flex-col text-xs space-y-0.5">
            <span className="text-emerald-700 font-medium">Vào: {formatDate(inDate)}</span>
            <span className="text-amber-700 font-medium">Ra: {formatDate(outDate)}</span>
          </div>
        );
      },
    },
    {
      title: "Tổng thanh toán",
      dataIndex: "finalPrice",
      key: "finalPrice",
      width: 150,
      align: "right",
      render: (finalPrice) => (
        <span className="font-bold text-slate-800 text-sm">{formatVND(finalPrice)}</span>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 155,
      align: "center",
      render: (status) => {
        const config = BOOKING_STATUS_CONFIG?.[status] ||
          V2_STATUS_FALLBACK[status] || {
            tagColor: "default",
            label: status || "Không xác định",
          };
        return (
          <Tag color={config.tagColor} className="font-medium text-xs px-2 py-0.5">
            {config.label}
          </Tag>
        );
      },
    },
    {
      title: "Thao tác",
      key: "action",
      width: 165,
      align: "center",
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
      scroll={{ x: 1100 }}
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
