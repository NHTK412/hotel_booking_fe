import React, { useContext } from "react";
import { Alert, Button, Card, Empty, Rate, Statistic, Table, Tag } from "antd";
import { MessageOutlined, ReloadOutlined, ShopOutlined, StarFilled } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { globalContext } from "../../context/GlobalContext";
import { getHostFeedbacks, type GuestFeedbackItem } from "../../services/WalkInFeedbackService";

const formatDateTime = (iso?: string) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("vi-VN");
  } catch {
    return iso;
  }
};

const ManagerFeedbacksPage: React.FC = () => {
  const ctx = useContext(globalContext);
  const currentHotel = ctx?.currentHotel || ctx?.listHotel?.[0] || null;
  const accommodationId = currentHotel?.accommodationId;

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["host", "walkin-feedbacks", accommodationId],
    queryFn: () => getHostFeedbacks(Number(accommodationId), 0, 50),
    enabled: Boolean(accommodationId),
  });

  if (!currentHotel) {
    return (
      <Card className="text-center py-12">
        <Empty
          image={<ShopOutlined style={{ fontSize: 48, color: "#94a3b8" }} />}
          description="Vui lòng chọn một cơ sở lưu trú để xem phản hồi nội bộ từ khách đặt tại quầy."
        />
      </Card>
    );
  }

  const columns = [
    {
      title: "Đơn Walk-in",
      dataIndex: "bookingId",
      key: "bookingId",
      render: (id: number) => <Tag color="blue">#{id}</Tag>,
    },
    {
      title: "Khách hàng",
      dataIndex: "customerName",
      key: "customerName",
      render: (val: string) => <span className="font-medium text-slate-800">{val || "Khách vãng lai"}</span>,
    },
    {
      title: "Phòng",
      key: "room",
      render: (_: unknown, r: GuestFeedbackItem) => (
        <span className="text-xs text-slate-600">
          {r.roomTypeName || "—"} {r.roomNumber ? `(${r.roomNumber})` : ""}
        </span>
      ),
    },
    {
      title: "Mức độ hài lòng",
      dataIndex: "rating",
      key: "rating",
      render: (rating: number) => <Rate disabled value={rating} className="text-sm" />,
    },
    {
      title: "Nội dung góp ý",
      dataIndex: "comment",
      key: "comment",
      render: (val: string) => <span className="text-slate-700">{val || "—"}</span>,
    },
    {
      title: "Thời gian gửi",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (val: string) => <span className="text-xs text-slate-500">{formatDateTime(val)}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 m-0">
            Phản Hồi Nội Bộ (Khách Tại Quầy) — {currentHotel.accommodationName}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tổng hợp góp ý từ khách vãng lai quét mã QR sau trả phòng để nâng cao chất lượng dịch vụ.
          </p>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
          Làm mới
        </Button>
      </div>

      <Alert
        type="info"
        showIcon
        title="Phản hồi nội bộ được tách biệt hoàn toàn với Đánh giá công khai trên sàn (không cộng vào điểm sao tìm kiếm) nhằm đảm bảo minh bạch và chống đánh giá ảo."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="border-amber-200 bg-amber-50/40">
          <Statistic
            title="Điểm hài lòng nội bộ trung bình"
            value={data?.averageRating ?? 0}
            suffix="/ 5"
            prefix={<StarFilled className="text-amber-500" />}
          />
        </Card>
        <Card className="border-blue-200 bg-blue-50/40">
          <Statistic
            title="Tổng số phản hồi đã nhận"
            value={data?.totalCount ?? 0}
            prefix={<MessageOutlined className="text-blue-600" />}
          />
        </Card>
      </div>

      <Table
        rowKey="feedbackId"
        loading={isLoading}
        columns={columns}
        dataSource={data?.items?.content || []}
        pagination={{ pageSize: 15 }}
      />
    </div>
  );
};

export default ManagerFeedbacksPage;
