import React, { useState } from "react";
import {
  App,
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from "antd";
import {
  CheckCircleOutlined,
  DeleteOutlined,
  GiftOutlined,
  PauseCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createVoucher,
  deleteVoucher,
  giftVoucherToUsers,
  listManagedVouchers,
  restoreVoucher,
  updateVoucherStatus,
  type VoucherGiftTargetType,
  type VoucherItem,
} from "../../services/AdminV2Service";
import { extractErrorMessage } from "../../types/api";
import { RowActionMenu } from "../../components/common/RowActionMenu";
import { ArchiveViewTabs } from "../../components/common/ArchiveViewTabs";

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
  const [autoGenerateCode, setAutoGenerateCode] = useState(true);
  const [form] = Form.useForm();
  const [giftTargetVoucher, setGiftTargetVoucher] = useState<VoucherItem | null>(null);
  const [giftSubmitting, setGiftSubmitting] = useState(false);
  const [giftForm] = Form.useForm();
  const giftTargetType = Form.useWatch("targetType", giftForm);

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
        code: autoGenerateCode ? null : values.code?.trim(),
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
      notification.success({ title: "Tạo voucher thành công" });
      setCreateOpen(false);
      setAutoGenerateCode(true);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
    } catch (error) {
      notification.error({
        title: "Tạo voucher thất bại",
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

  const openGiftModal = (record: VoucherItem) => {
    setGiftTargetVoucher(record);
    giftForm.setFieldsValue({
      targetType: scopeMode === "ACCOMMODATION" ? "FAVORITED_CUSTOMERS" : "ALL_CUSTOMERS",
      emailsText: "",
    });
  };

  const handleGiftSubmit = async (values: {
    targetType: VoucherGiftTargetType;
    emailsText?: string;
  }) => {
    if (!giftTargetVoucher) return;
    try {
      setGiftSubmitting(true);
      const emails =
        values.targetType === "SPECIFIC_EMAILS"
          ? (values.emailsText || "")
              .split(/[\n,;]+/)
              .map((item) => item.trim())
              .filter(Boolean)
          : undefined;
      const res = await giftVoucherToUsers(giftTargetVoucher.voucherId, {
        targetType: values.targetType,
        emails,
      });
      const details: string[] = [
        `Đã tặng thành công cho ${res.giftedCount} khách hàng.`,
      ];
      if (res.skippedAlreadyOwned > 0) {
        details.push(`Bỏ qua ${res.skippedAlreadyOwned} khách đã có mã trong ví.`);
      }
      if (res.notFoundEmails.length > 0) {
        details.push(`Không tìm thấy email: ${res.notFoundEmails.join(", ")}.`);
      }
      notification.success({
        title: `Đã phát mã ${res.voucherCode}`,
        description: details.join(" "),
      });
      setGiftTargetVoucher(null);
      giftForm.resetFields();
    } catch (error) {
      notification.error({
        title: "Không thể tặng voucher",
        description: extractErrorMessage(error),
      });
    } finally {
      setGiftSubmitting(false);
    }
  };

  const columns = [
    {
      title: "Mã giảm giá",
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
          <Tag color="blue">Toàn sàn</Tag>
        ) : (
          <Tag color="cyan">{rec.accommodationName || `Cơ sở #${rec.accommodationId}`}</Tag>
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
      title: "Lượt sử dụng",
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
                  ...(rec.status === "ACTIVE"
                    ? [
                        {
                          key: "gift",
                          label: "Tặng vào ví khách",
                          icon: <GiftOutlined className="text-indigo-600" />,
                          onClick: () => openGiftModal(rec),
                        },
                      ]
                    : []),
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
            {scopeMode === "PLATFORM" ? "Mã Giảm Giá Toàn Sàn" : "Mã Giảm Giá Cơ Sở"}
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

      <ArchiveViewTabs
        isArchived={isDeletedView}
        onChange={(archived) => {
          setIsDeletedView(archived);
          setPage(0);
        }}
        activeLabel="Đang quản lý"
        archivedLabel="Đã lưu trữ"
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
        onCancel={() => {
          setCreateOpen(false);
          setAutoGenerateCode(true);
        }}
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
          <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-800">
                  Tự động tạo mã duy nhất (khuyên dùng)
                </div>
                <div className="text-xs text-slate-500">
                  {scopeMode === "ACCOMMODATION"
                    ? `Hệ thống tự sinh mã theo cơ sở (VD: HT${accommodationId ?? "1"}-8K4P9Q), tránh trùng lặp.`
                    : "Hệ thống tự sinh mã toàn sàn (VD: VNT-8K4P9Q), tránh trùng lặp."}
                </div>
              </div>
              <Switch
                checked={autoGenerateCode}
                onChange={(checked) => {
                  setAutoGenerateCode(checked);
                  if (checked) {
                    form.setFieldValue("code", undefined);
                  }
                }}
              />
            </div>
            {!autoGenerateCode && (
              <Form.Item
                name="code"
                label="Mã voucher tùy chỉnh"
                className="mt-3 mb-0"
                rules={[
                  { required: true, message: "Vui lòng nhập mã voucher" },
                  { min: 3, max: 50, message: "Mã từ 3 đến 50 ký tự" },
                  {
                    pattern: /^[A-Za-z0-9_-]+$/,
                    message: "Chỉ dùng chữ không dấu, số, dấu '-' hoặc '_'",
                  },
                ]}
              >
                <Input placeholder="VD: SUMMER2026" />
              </Form.Item>
            )}
          </div>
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

      <Modal
        title={
          giftTargetVoucher
            ? `Tặng mã ${giftTargetVoucher.code} vào ví khách hàng`
            : "Tặng voucher"
        }
        open={Boolean(giftTargetVoucher)}
        onCancel={() => setGiftTargetVoucher(null)}
        onOk={() => giftForm.submit()}
        okText="Gửi tặng"
        cancelText="Hủy"
        confirmLoading={giftSubmitting}
        width={520}
      >
        <Form
          form={giftForm}
          layout="vertical"
          onFinish={handleGiftSubmit}
          initialValues={{ targetType: "ALL_CUSTOMERS" }}
        >
          <Form.Item
            name="targetType"
            label="Đối tượng nhận voucher"
            rules={[{ required: true }]}
          >
            <Radio.Group className="flex flex-col gap-2.5">
              <Radio value="FAVORITED_CUSTOMERS">
                {scopeMode === "ACCOMMODATION"
                  ? "Khách đã yêu thích (thả tim) khách sạn này"
                  : "Khách đã yêu thích ít nhất 1 chỗ nghỉ trên sàn"}
              </Radio>
              <Radio value="PAST_GUESTS">
                {scopeMode === "ACCOMMODATION"
                  ? "Khách hàng cũ đã từng đặt phòng tại cơ sở này"
                  : "Khách hàng cũ đã từng đặt phòng trên hệ thống"}
              </Radio>
              <Radio value="ALL_CUSTOMERS">
                Tất cả khách hàng (mọi tài khoản chưa sở hữu mã này)
              </Radio>
              <Radio value="SPECIFIC_EMAILS">
                Danh sách email cụ thể
              </Radio>
            </Radio.Group>
          </Form.Item>
          {giftTargetType === "SPECIFIC_EMAILS" && (
            <Form.Item
              name="emailsText"
              label="Danh sách email khách hàng"
              extra="Nhập mỗi email trên một dòng hoặc ngăn cách bằng dấu phẩy."
              rules={[
                {
                  required: true,
                  message: "Vui lòng nhập ít nhất 1 địa chỉ email khách hàng",
                },
              ]}
            >
              <Input.TextArea
                rows={4}
                placeholder={"khachhang1@gmail.com\nkhachhang2@gmail.com"}
              />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
};

export default AdminVouchersPage;
