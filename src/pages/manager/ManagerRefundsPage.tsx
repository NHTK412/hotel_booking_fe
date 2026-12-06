import React, { useContext } from "react";
import { Button, Card, Empty, Table, Tag } from "antd";
import { ReloadOutlined, ShopOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { globalContext } from "../../context/GlobalContext";
import { listRefunds, type RefundItem } from "../../services/AdminV2Service";

const formatVND = (v?: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(v) || 0);

const ManagerRefundsPage: React.FC = () => {
  const ctx = useContext(globalContext);
  const currentHotel = ctx?.currentHotel || ctx?.listHotel?.[0] || null;
  const accommodationId = currentHotel?.accommodationId;

  const { data = [], isLoading, refetch } = useQuery({
    queryKey: ["manager", "refunds", accommodationId],
    queryFn: () => listRefunds({ accommodationId: Number(accommodationId), page: 0, size: 50 }),
    enabled: Boolean(accommodationId),
  });

  if (!currentHotel) {
    return (
      <Card className="text-center py-12">
        <Empty
          image={<ShopOutlined style={{ fontSize: 48, color: "#94a3b8" }} />}
          description="Vui lòng chọn một cơ sở lưu trú để theo dõi yêu cầu hoàn tiền."
        />
      </Card>
    );
  }

  const columns = [
    { title: "Mã Refund", dataIndex: "refundId", key: "refundId", render: (id: number) => `#${id}` },
    { title: "Mã Booking", dataIndex: "bookingId", key: "bookingId", render: (id: number) => `#${id}` },
    {
      title: "Số tiền hoàn",
      key: "amount",
      render: (_: unknown, r: RefundItem) => `${formatVND(r.amount)} (${r.refundPercent}%)`,
    },
    { title: "Lý do", dataIndex: "reason", key: "reason" },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (st: string) => (
        <Tag color={st === "COMPLETED" ? "green" : st === "PENDING" ? "gold" : "red"}>{st}</Tag>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 m-0">
            Theo Dõi Hoàn Tiền — {currentHotel.accommodationName}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Danh sách các yêu cầu hoàn tiền phát sinh từ hủy phòng hoặc thanh toán trễ thuộc cơ sở của bạn.
          </p>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
          Làm mới
        </Button>
      </div>
      <Table rowKey="refundId" loading={isLoading} columns={columns} dataSource={data} />
    </div>
  );
};

export default ManagerRefundsPage;
