import React, { useState } from "react";
import { App, Badge, Button, List, Space, Tag } from "antd";
import { BellOutlined, CheckOutlined, ReloadOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "../../config/AxiosConfig";
import { extractErrorMessage, type ApiResponse, type PagedResponse } from "../../types/api";

interface NotificationItem {
  notificationId: number;
  type: string;
  title: string;
  body: string;
  referenceType?: string | null;
  referenceId?: number | null;
  isRead: boolean;
  createdAt: string;
}

const ManagerNotificationsPage: React.FC = () => {
  const { notification } = App.useApp();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [onlyUnread, setOnlyUnread] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["notifications", onlyUnread, page],
    queryFn: async () => {
      const res = (await axios.get("/notifications", {
        params: { ...(onlyUnread ? { isRead: false } : {}), page, size: 15 },
      })) as unknown as ApiResponse<PagedResponse<NotificationItem>>;
      return res.data;
    },
  });

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: async () => {
      const res = (await axios.get("/notifications/unread-count")) as unknown as ApiResponse<{
        unreadCount: number;
      }>;
      return res?.data?.unreadCount ?? 0;
    },
  });

  const handleMarkRead = async (id: number) => {
    try {
      await axios.patch(`/notifications/${id}/read`);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    } catch (err) {
      notification.error({ message: extractErrorMessage(err) });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await axios.patch("/notifications/read-all");
      notification.success({ message: "Đã đánh dấu tất cả thông báo là đã đọc" });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    } catch (err) {
      notification.error({ message: extractErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <Space>
          <Badge count={unreadCount}>
            <BellOutlined className="text-xl text-blue-600" />
          </Badge>
          <h1 className="text-2xl font-bold text-slate-800 m-0">Hộp Thư Thông Báo</h1>
        </Space>
        <Space>
          <Button
            type={onlyUnread ? "primary" : "default"}
            onClick={() => {
              setOnlyUnread((prev) => !prev);
              setPage(0);
            }}
          >
            {onlyUnread ? "Đang lọc: Chưa đọc" : "Chỉ xem chưa đọc"}
          </Button>
          <Button icon={<CheckOutlined />} onClick={handleMarkAllRead}>
            Đọc tất cả
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
            Làm mới
          </Button>
        </Space>
      </div>

      <List
        loading={isLoading}
        bordered
        dataSource={data?.content || []}
        pagination={{
          current: page + 1,
          pageSize: 15,
          total: data?.totalElements ?? 0,
          onChange: (p) => setPage(p - 1),
        }}
        renderItem={(item) => (
          <List.Item
            className={item.isRead ? "bg-white" : "bg-blue-50/40"}
            actions={[
              !item.isRead ? (
                <Button key="read" type="link" size="small" onClick={() => handleMarkRead(item.notificationId)}>
                  Đánh dấu đã đọc
                </Button>
              ) : (
                <Tag key="done" color="default">Đã đọc</Tag>
              ),
            ]}
          >
            <List.Item.Meta
              title={
                <Space>
                  <Tag color="blue">{item.type}</Tag>
                  <span className={item.isRead ? "font-normal" : "font-semibold"}>{item.title}</span>
                </Space>
              }
              description={
                <div>
                  <p className="m-0 text-slate-600 text-sm">{item.body}</p>
                  <span className="text-xs text-slate-400">
                    {item.createdAt ? new Date(item.createdAt).toLocaleString("vi-VN") : ""}
                  </span>
                </div>
              }
            />
          </List.Item>
        )}
      />
    </div>
  );
};

export default ManagerNotificationsPage;
