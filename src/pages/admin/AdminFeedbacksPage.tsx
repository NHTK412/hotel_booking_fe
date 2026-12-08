import React from "react";
import { Alert, Button, Rate, Table, Tag } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { getAdminFeedbacks } from "../../services/WalkInFeedbackService";

const formatDateTime = (iso?: string) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("vi-VN");
  } catch {
    return iso;
  }
};

const AdminFeedbacksPage: React.FC = () => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin", "walkin-feedbacks"],
    queryFn: () => getAdminFeedbacks(undefined, 0, 50),
  });

  const columns = [
    {
      title: "Cơ sở lưu trú",
      dataIndex: "accommodationName",
      key: "accommodationName",
      render: (val: string) => <strong className="text-slate-800">{val}</strong>,
    },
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
      render: (val: string) => val || "Khách vãng lai",
    },
    {
      title: "Hài lòng",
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
      title: "Thời gian",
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
            Giám Sát Phản Hồi Nội Bộ Toàn Sàn (Walk-in)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tổng cộng <strong>{data?.totalCount ?? 0}</strong> phản hồi nội bộ từ khách đặt phòng trực tiếp tại quầy.
          </p>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
          Làm mới
        </Button>
      </div>

      <Alert
        type="info"
        showIcon
        title="Dữ liệu phản hồi nội bộ tách biệt hoàn toàn khỏi bảng đánh giá công khai của sàn (0% trọng số lên thứ hạng tìm kiếm)."
      />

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

export default AdminFeedbacksPage;
