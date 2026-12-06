import React, { useState } from "react";
import { App, Button, Popconfirm, Select, Space, Table, Tag } from "antd";
import { CheckCircleOutlined, ReloadOutlined, WarningOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { approveRefund, listRefunds, type RefundItem } from "../../services/AdminV2Service";
import { extractErrorMessage } from "../../types/api";

const formatVND = (v?: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(v) || 0);

const AdminRefundsPage: React.FC = () => {
  const { notification } = App.useApp();
  const [status, setStatus] = useState<string | undefined>(undefined);

  const { data = [], isLoading, refetch } = useQuery({
    queryKey: ["admin", "refunds", status ?? "all"],
    queryFn: () => listRefunds({ status, page: 0, size: 50 }),
  });

  const handleApprove = async (refundId: number) => {
    try {
      await approveRefund(refundId);
      notification.success({ message: `Đã phê duyệt hoàn tiền #${refundId}` });
      refetch();
    } catch (error) {
      notification.error({
        message: "Phê duyệt hoàn tiền thất bại",
        description: extractErrorMessage(error),
      });
    }
  };

  const columns = [
    {
      title: "Mã Refund",
      dataIndex: "refundId",
      key: "refundId",
      render: (id: number) => <span className="font-mono font-semibold">#{id}</span>,
    },
    {
      title: "Mã Booking",
      dataIndex: "bookingId",
      key: "bookingId",
      render: (id: number) => <Tag>Booking #{id}</Tag>,
    },
    {
      title: "Số tiền hoàn",
      key: "amount",
      render: (_: unknown, rec: RefundItem) => (
        <div>
          <strong className="text-emerald-700">{formatVND(rec.amount)}</strong>
          <span className="text-xs text-slate-500 ml-1">({rec.refundPercent}%)</span>
        </div>
      ),
    },
    {
      title: "Lý do / Nguồn phát sinh",
      dataIndex: "reason",
      key: "reason",
      render: (reason: string) => {
        const isLateWebhook =
          reason && (reason.toLowerCase().includes("trễ") || reason.toLowerCase().includes("late"));
        return (
          <Space direction="vertical" size={2}>
            {isLateWebhook && (
              <Tag color="red" icon={<WarningOutlined />}>
                LATE WEBHOOK — HOÀN 100%
              </Tag>
            )}
            <span className="text-xs text-slate-700">{reason || "—"}</span>
          </Space>
        );
      },
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (st: string) => (
        <Tag color={st === "COMPLETED" ? "green" : st === "PENDING" ? "gold" : "red"}>{st}</Tag>
      ),
    },
    {
      title: "Thao tác",
      key: "action",
      render: (_: unknown, rec: RefundItem) =>
        rec.status === "PENDING" ? (
          <Popconfirm
            title="Xác nhận đã hoàn tiền cho khách hàng?"
            description="Trạng thái sẽ chuyển Refund -> COMPLETED và Payment -> REFUNDED kèm ghi Audit Log."
            onConfirm={() => handleApprove(rec.refundId)}
          >
            <Button type="primary" size="small" icon={<CheckCircleOutlined />}>
              Phê duyệt
            </Button>
          </Popconfirm>
        ) : (
          <span className="text-xs text-slate-400">Đã xử lý</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 m-0">Đối Soát & Phê Duyệt Hoàn Tiền</h1>
          <p className="text-xs text-slate-500 mt-1">
            Theo dõi yêu cầu hoàn tiền theo bậc và cảnh báo thanh toán trễ (Late Webhook).
          </p>
        </div>
        <Space>
          <Select
            allowClear
            placeholder="Lọc trạng thái"
            style={{ width: 170 }}
            value={status}
            onChange={(val) => setStatus(val)}
            options={[
              { value: "PENDING", label: "Chờ duyệt (PENDING)" },
              { value: "COMPLETED", label: "Hoàn tất (COMPLETED)" },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
            Làm mới
          </Button>
        </Space>
      </div>

      <Table rowKey="refundId" loading={isLoading} columns={columns} dataSource={data} />
    </div>
  );
};

export default AdminRefundsPage;
