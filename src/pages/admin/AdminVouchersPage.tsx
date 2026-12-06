import React, { useState } from "react";
import {
  App,
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from "antd";
import { DeleteOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createVoucher,
  deleteVoucher,
  listManagedVouchers,
  updateVoucherStatus,
  type VoucherItem,
} from "../../services/AdminV2Service";
import { extractErrorMessage } from "../../types/api";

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
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const queryKey = ["vouchers", "manage", scopeMode, accommodationId ?? "all", page, size];
  const { data, isLoading, refetch } = useQuery({
    queryKey,
    queryFn: () =>
      listManagedVouchers({
        accommodationId: scopeMode === "ACCOMMODATION" ? accommodationId : undefined,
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

  const handleToggleStatus = async (record: VoucherItem, checked: boolean) => {
    try {
      await updateVoucherStatus(record.voucherId, checked ? "ACTIVE" : "INACTIVE");
      notification.success({ message: "Cập nhật trạng thái voucher thành công" });
      refetch();
    } catch (error) {
      notification.error({
        message: "Không thể đổi trạng thái",
        description: extractErrorMessage(error),
      });
    }
  };

  const handleDelete = async (record: VoucherItem) => {
    try {
      await deleteVoucher(record.voucherId);
      notification.success({ message: "Đã xóa mềm voucher" });
      refetch();
    } catch (error) {
      notification.error({
        message: "Không thể xóa voucher",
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
      render: (status: string, rec: VoucherItem) => (
        <Switch
          checked={status === "ACTIVE"}
          checkedChildren="ACTIVE"
          unCheckedChildren="INACTIVE"
          onChange={(checked) => handleToggleStatus(rec, checked)}
        />
      ),
    },
    {
      title: "Thao tác",
      key: "action",
      render: (_: unknown, rec: VoucherItem) => (
        <Popconfirm
          title="Xóa mềm voucher này?"
          description="Voucher đã có lượt dùng sẽ bị hệ thống chặn xóa (409 VOUCHER_IN_USE)."
          onConfirm={() => handleDelete(rec)}
        >
          <Button type="text" danger icon={<DeleteOutlined />} />
        </Popconfirm>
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
            Hỗ trợ trừ quota nguyên tử (FOR UPDATE) và tự động hoàn lượt khi đơn hủy/hết hạn.
          </p>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
            Làm mới
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            Tạo Voucher
          </Button>
        </Space>
      </div>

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
