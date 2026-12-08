import React, { useState } from "react";
import { Button, Input, Modal, Select, Space, Table, Tag } from "antd";
import { EyeOutlined, ReloadOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { searchAuditLogs, type AuditLogItem } from "../../services/AdminV2Service";

const AdminAuditLogsPage: React.FC = () => {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState<string | undefined>(undefined);
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin", "audit-logs", action, entityType ?? "all", page, size],
    queryFn: () =>
      searchAuditLogs({
        action: action.trim() || undefined,
        entityType,
        page,
        size,
      }),
  });

  const columns = [
    {
      title: "ID",
      dataIndex: "auditId",
      key: "auditId",
      width: 80,
      render: (id: number) => <span className="font-mono text-xs">#{id}</span>,
    },
    {
      title: "Thời gian",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 180,
      render: (v: string) => (v ? new Date(v).toLocaleString("vi-VN") : "—"),
    },
    {
      title: "Người thực hiện",
      key: "actor",
      width: 160,
      render: (_: unknown, rec: AuditLogItem) => (
        <div className="text-xs">
          <div>ID: {rec.actorId ?? "System"}</div>
          <Tag>{rec.actorRole || "SYSTEM"}</Tag>
        </div>
      ),
    },
    {
      title: "Hành động",
      dataIndex: "action",
      key: "action",
      render: (a: string) => <Tag color="geekblue">{a}</Tag>,
    },
    {
      title: "Đối tượng",
      key: "entity",
      render: (_: unknown, rec: AuditLogItem) => (
        <span className="font-mono text-xs">
          {rec.entityType} #{rec.entityId || "—"}
        </span>
      ),
    },
    {
      title: "Trace ID",
      dataIndex: "traceId",
      key: "traceId",
      render: (t?: string | null) => <span className="font-mono text-xs text-slate-500">{t || "—"}</span>,
    },
    {
      title: "Diff",
      key: "diff",
      width: 90,
      render: (_: unknown, rec: AuditLogItem) => (
        <Button type="link" icon={<EyeOutlined />} onClick={() => setSelectedLog(rec)}>
          Xem
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 m-0">Nhật Ký Hoạt Động</h1>
          <p className="text-xs text-slate-500 mt-1">
            Tra cứu lịch sử thao tác quản trị và đối chiếu dữ liệu trước và sau thay đổi.
          </p>
        </div>
        <Space wrap>
          <Input
            placeholder="Tìm theo mã thao tác..."
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(0);
            }}
            style={{ width: 220 }}
            allowClear
          />
          <Select
            allowClear
            placeholder="Loại đối tượng"
            style={{ width: 170 }}
            value={entityType}
            onChange={(val) => {
              setEntityType(val);
              setPage(0);
            }}
            options={[
              { value: "ACCOMMODATION", label: "Cơ sở lưu trú" },
              { value: "BOOKING", label: "Đơn đặt phòng" },
              { value: "REFUND", label: "Hoàn tiền" },
              { value: "WITHDRAWAL", label: "Rút tiền" },
              { value: "REVIEW", label: "Đánh giá" },
              { value: "ROOM_TYPE", label: "Loại phòng" },
              { value: "ROOM", label: "Phòng" },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
            Làm mới
          </Button>
        </Space>
      </div>

      <Table
        rowKey="auditId"
        loading={isLoading}
        columns={columns}
        dataSource={data?.content || []}
        pagination={{
          current: page + 1,
          pageSize: size,
          total: data?.totalElements ?? 0,
          showSizeChanger: true,
          onChange: (p, s) => {
            setPage(p - 1);
            setSize(s);
          },
        }}
      />

      <Modal
        title={`Chi tiết nhật ký #${selectedLog?.auditId ?? ""}`}
        open={Boolean(selectedLog)}
        onCancel={() => setSelectedLog(null)}
        footer={[
          <Button key="close" onClick={() => setSelectedLog(null)}>
            Đóng
          </Button>,
        ]}
        width={720}
      >
        {selectedLog && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold text-slate-700 mb-2">Before State</h4>
              <pre className="bg-slate-50 border rounded p-3 text-xs overflow-auto max-h-72">
                {selectedLog.beforeState || "null"}
              </pre>
            </div>
            <div>
              <h4 className="font-semibold text-slate-700 mb-2">After State</h4>
              <pre className="bg-emerald-50 border border-emerald-200 rounded p-3 text-xs overflow-auto max-h-72">
                {selectedLog.afterState || "null"}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminAuditLogsPage;
