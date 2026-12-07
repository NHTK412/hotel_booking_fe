import React, { useState } from "react";
import {
  App,
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
} from "antd";
import {
  CheckCircleOutlined,
  DeleteOutlined,
  PauseCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createVoucher,
  deleteVoucher,
  listManagedVouchers,
  restoreVoucher,
  updateVoucherStatus,
  type VoucherItem,
} from "../../services/AdminV2Service";
import { extractErrorMessage } from "../../types/api";
import { RowActionMenu } from "../../components/common/RowActionMenu";

interface AdminVouchersPageProps {
  scopeMode?: "PLATFORM" | "ACCOMMODATION";
  accommodationId?: number;
}

const formatVND = (v?: number | null) =>
  v != null
    ? new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(v)
    : "—";

const AdminVouchersPage: React.FC<AdminVouchersPageProps> = ({
  scopeMode = "PLATFORM",
  accommodationId,
}) => {
  const { notification } = App.useApp();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [isDeletedView, setIsDeletedView] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const queryKey = ["vouchers", "manage", scopeMode, accommodationId ?? "all", isDeletedView, page, size];
  const { data, isLoading, refetch } = useQuery({
    queryKey,
    queryFn: () =>
      listManagedVouchers({
        accommodationId: scopeMode === "ACCOMMODATION" ? accommodationId : undefined,
        isDeleted: isDeletedView,
        page,
        size,
      }),
    enabled: scopeMode === "PLATFORM" || Boolean(accommodationId),
  });

  const handleCreate = async (values: any) => {
    try {
      setSubmitting(true);
      const [startAt, endAt] = values.dateRange || [];
      await createVoucher({
        code: values.code,
        scope: scopeMode,
        accommodationId: scopeMode === "ACCOMMODATION" ? accommodationId : null,
        discountType: values.discountType,
        discountValue: values.discountValue,
        maxDiscountAmount: values.maxDiscountAmount || null,
        minOrderValue: values.minOrderValue ?? 0,
        totalQuota: values.totalQuota,
        maxUsagePerUser: values.maxUsagePerUser ?? 1,
        startAt: startAt?.toISOString(),
        endAt: endAt?.toISOString(),
      });
      notification.success({ message: "Tạo voucher thành công" });
      setCreateOpen(false);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
    } catch (error) {
      notification.error({
        message: "Tạo voucher thất bại",
        description: extractErrorMessage(error),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (record: VoucherItem, nextStatus: "ACTIVE" | "INACTIVE") => {
    try {
      await updateVoucherStatus(record.voucherId, nextStatus);
      notification.success({
        title: nextStatus === "ACTIVE" ? "Đã kích hoạt voucher" : "Đã tạm ngưng voucher",
      });
      refetch();
    } catch (error) {
      notification.error({
        title: "Không thể đổi trạng thái",
        description: extractErrorMessage(error),
      });
    }
  };

  const handleDelete = async (record: VoucherItem) => {
    try {
      await deleteVoucher(record.voucherId);
      notification.success({ title: `Đã lưu trữ mã ${record.code}` });
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
    } catch (error) {
      notification.error({
        title: "Không thể xóa voucher",
        description: extractErrorMessage(error),
      });
    }
  };

  const handleRestore = async (record: VoucherItem) => {
    try {
      await restoreVoucher(record.voucherId);
      notification.success({ title: `Đã khôi phục mã ${record.code}` });
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
    } catch (error) {
      notification.error({
        title: "Không thể khôi phục voucher",
        description: extractErrorMessage(error),
      });
    }
  };

  const columns = [
    {
      title: "Mã Voucher",
      dataIndex: "code",
      key: "code",
      render: (code: string) => <Tag color="purple" className="font-mono font-bold">{code}</Tag>,
    },
    {
      title: "Phạm vi",
      dataIndex: "scope",
      key: "scope",
      render: (scope: string, rec: VoucherItem) =>
        scope === "PLATFORM" ? (
          <Tag color="blue">Toàn sàn (PLATFORM)</Tag>
        ) : (
          <Tag color="cyan">{rec.accommodationName || `KS #${rec.accommodationId}`}</Tag>
        ),
    },
    {
      title: "Mức giảm",
      key: "discount",
      render: (_: unknown, rec: VoucherItem) =>
        rec.discountType === "PERCENTAGE"
          ? `${rec.discountValue}% (tối đa ${formatVND(rec.maxDiscountAmount)})`
          : formatVND(rec.discountValue),
    },
    {
      title: "Đơn tối thiểu",
      dataIndex: "minOrderValue",
      key: "minOrderValue",
      render: (v: number) => formatVND(v),
    },
    {
      title: "Lượt dùng (Quota)",
      key: "quota",
      render: (_: unknown, rec: VoucherItem) => (
        <span className="font-mono">
          {rec.usedCount} / {rec.totalQuota}
        </span>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status: string) => {
        if (isDeletedView) {
          return <Tag color="default">Đã lưu trữ</Tag>;
        }
        return status === "ACTIVE" ? (
          <Tag color="success">Đang áp dụng</Tag>
        ) : (
          <Tag color="warning">Tạm ngưng</Tag>
        );
      },
    },
    {
      title: "Thao tác",
      key: "action",
      width: 90,
      align: "center" as const,
      render: (_: unknown, rec: VoucherItem) => (
        <RowActionMenu
          items={
            isDeletedView
              ? [
                  {
                    key: "restore",
                    label: "Khôi phục voucher",
                    icon: <UndoOutlined className="text-emerald-600" />,
                    confirm: {
                      title: "Khôi phục mã khuyến mãi?",
                      content: `Mã "${rec.code}" sẽ được đưa trở lại danh sách đang quản lý.`,
                      okText: "Khôi phục",
                    },
                    onClick: () => handleRestore(rec),
                  },
                ]
              : [
                  rec.status === "ACTIVE"
                    ? {
                        key: "pause",
                        label: "Tạm ngưng áp dụng",
                        icon: <PauseCircleOutlined className="text-amber-600" />,
                        confirm: {
                          title: "Tạm ngưng mã khuyến mãi?",
                          content: `Khách hàng sẽ tạm thời không thể áp mã "${rec.code}" cho tới khi kích hoạt lại.`,
                          okText: "Tạm ngưng",
                        },
                        onClick: () => handleToggleStatus(rec, "INACTIVE"),
                      }
                    : {
                        key: "activate",
                        label: "Kích hoạt lại",
                        icon: <CheckCircleOutlined className="text-emerald-600" />,
                        onClick: () => handleToggleStatus(rec, "ACTIVE"),
                      },
                  { type: "divider" },
                  {
                    key: "delete",
                    label: "Lưu trữ voucher",
                    icon: <DeleteOutlined />,
                    danger: true,
                    confirm: {
                      title: "Lưu trữ mã khuyến mãi?",
                      content: `Mã "${rec.code}" sẽ được cất sang danh sách đã lưu trữ và có thể khôi phục sau. Các mã đã có lượt sử dụng sẽ không thể lưu trữ.`,
                      okText: "Lưu trữ",
                      okDanger: true,
                    },
                    onClick: () => handleDelete(rec),
                  },
                ]
          }
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 m-0">
            {scopeMode === "PLATFORM" ? "Quản Lý Voucher Toàn Sàn" : "Quản Lý Voucher Cơ Sở"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Quản lý mã khuyến mãi, hạn mức lượt dùng và tự động hoàn lượt khi đơn hủy hoặc hết hạn.
          </p>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
            Làm mới
          </Button>
          {!isDeletedView && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
              Tạo Voucher
            </Button>
          )}
        </Space>
      </div>

      <Tabs
        activeKey={isDeletedView ? "DELETED" : "ACTIVE"}
        onChange={(key) => {
          setIsDeletedView(key === "DELETED");
          setPage(0);
        }}
        items={[
          { key: "ACTIVE", label: "Đang quản lý" },
          { key: "DELETED", label: "Đã lưu trữ" },
        ]}
      />

      <Table
        rowKey="voucherId"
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
        title="Tạo mã khuyến mãi mới"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreate}
          initialValues={{ discountType: "PERCENTAGE", minOrderValue: 0, maxUsagePerUser: 1 }}
        >
          <Form.Item name="code" label="Mã Voucher" rules={[{ required: true, min: 3 }]}>
            <Input placeholder="VD: SUMMER2026" />
          </Form.Item>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item name="discountType" label="Loại giảm" rules={[{ required: true }]}>
              <Select
                options={[
                  { value: "PERCENTAGE", label: "Theo phần trăm (%)" },
                  { value: "FIXED_AMOUNT", label: "Số tiền cố định (VND)" },
                ]}
              />
            </Form.Item>
            <Form.Item name="discountValue" label="Giá trị giảm" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: "100%" }} />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item name="maxDiscountAmount" label="Giảm tối đa (VND, tùy chọn)">
              <InputNumber min={1000} style={{ width: "100%" }} />
            </Form.Item>
            <Form.Item name="minOrderValue" label="Đơn tối thiểu (VND)">
              <InputNumber min={0} style={{ width: "100%" }} />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item name="totalQuota" label="Tổng lượt sử dụng" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: "100%" }} />
            </Form.Item>
            <Form.Item name="maxUsagePerUser" label="Tối đa / khách" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: "100%" }} />
            </Form.Item>
          </div>
          <Form.Item
            name="dateRange"
            label="Thời gian hiệu lực"
            rules={[{ required: true, message: "Vui lòng chọn thời gian hiệu lực" }]}
          >
            <DatePicker.RangePicker showTime style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AdminVouchersPage;
