import React, { useContext, useState } from "react";
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
} from "antd";
import {
  BankOutlined,
  ClockCircleOutlined,
  LockOutlined,
  ReloadOutlined,
  ShopOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { globalContext } from "../../context/GlobalContext";
import { extractErrorMessage } from "../../types/api";
import {
  createAccommodationWithdrawal,
  getAccommodationWallet,
  getAccommodationWalletTransactions,
  getAccommodationWithdrawals,
  WALLET_TX_TYPE_LABELS,
  WITHDRAWAL_STATUS_LABELS,
  type CreateWithdrawalPayload,
  type WalletTransactionItem,
  type WithdrawalRequestItem,
} from "../../services/WalletService";

const formatVND = (v?: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(v) || 0);

const formatDateTime = (iso?: string | null) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("vi-VN");
  } catch {
    return iso;
  }
};

const ManagerWalletPage: React.FC = () => {
  const { notification } = App.useApp();
  const queryClient = useQueryClient();
  const ctx = useContext(globalContext);
  const currentHotel = ctx?.currentHotel || ctx?.listHotel?.[0] || null;
  const accommodationId = currentHotel?.accommodationId;
  const userRole = ctx?.userInfo?.role;
  const canCreateWithdrawal = userRole === "ROLE_HOST" || userRole === "ROLE_ADMIN";

  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm<CreateWithdrawalPayload>();

  const walletQuery = useQuery({
    queryKey: ["wallet", "accommodation", accommodationId],
    queryFn: () => getAccommodationWallet(Number(accommodationId)),
    enabled: Boolean(accommodationId),
  });

  const txQuery = useQuery({
    queryKey: ["wallet", "accommodation", accommodationId, "transactions"],
    queryFn: () => getAccommodationWalletTransactions(Number(accommodationId), 0, 50),
    enabled: Boolean(accommodationId),
  });

  const withdrawalsQuery = useQuery({
    queryKey: ["wallet", "accommodation", accommodationId, "withdrawals"],
    queryFn: () => getAccommodationWithdrawals(Number(accommodationId), 0, 50),
    enabled: Boolean(accommodationId),
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["wallet", "accommodation", accommodationId] });
  };

  const handleCreateWithdrawal = async (values: CreateWithdrawalPayload) => {
    if (!accommodationId) return;
    setSubmitting(true);
    try {
      await createAccommodationWithdrawal(Number(accommodationId), values);
      notification.success({
        title: "Đã gửi yêu cầu rút tiền",
        description: "Số dư đã được tạm khóa và chuyển tới bộ phận quản trị sàn phê duyệt.",
      });
      setWithdrawModalOpen(false);
      form.resetFields();
      handleRefresh();
    } catch (error) {
      notification.error({
        title: "Không thể tạo yêu cầu rút tiền",
        description: extractErrorMessage(error),
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!currentHotel) {
    return (
      <Card className="text-center py-12">
        <Empty
          image={<ShopOutlined style={{ fontSize: 48, color: "#94a3b8" }} />}
          description="Vui lòng chọn một cơ sở lưu trú để theo dõi ví doanh thu và rút tiền."
        />
      </Card>
    );
  }

  const wallet = walletQuery.data;

  const txColumns = [
    {
      title: "Thời gian",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 170,
      render: (val: string) => <span className="text-xs text-slate-600">{formatDateTime(val)}</span>,
    },
    {
      title: "Loại giao dịch",
      dataIndex: "type",
      key: "type",
      render: (type: string) => {
        const meta = WALLET_TX_TYPE_LABELS[type] || { label: type, color: "default" };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: "Biến động",
      key: "amount",
      align: "right" as const,
      render: (_: unknown, r: WalletTransactionItem) => (
        <span className={r.direction === "CREDIT" ? "font-semibold text-emerald-700" : "font-semibold text-rose-600"}>
          {r.direction === "CREDIT" ? "+" : "-"}
          {formatVND(r.amount)}
        </span>
      ),
    },
    {
      title: "Số dư sau GD",
      dataIndex: "balanceAfter",
      key: "balanceAfter",
      align: "right" as const,
      render: (val: number) => <span className="font-mono text-slate-700">{formatVND(val)}</span>,
    },
    {
      title: "Nội dung",
      dataIndex: "description",
      key: "description",
      render: (val: string) => <span className="text-xs text-slate-600">{val || "—"}</span>,
    },
  ];

  const withdrawalColumns = [
    {
      title: "Mã YC",
      dataIndex: "withdrawalId",
      key: "withdrawalId",
      render: (id: number) => <span className="font-mono font-semibold">#{id}</span>,
    },
    {
      title: "Số tiền rút",
      dataIndex: "amount",
      key: "amount",
      render: (val: number) => <strong className="text-slate-800">{formatVND(val)}</strong>,
    },
    {
      title: "Tài khoản nhận",
      key: "bank",
      render: (_: unknown, r: WithdrawalRequestItem) => (
        <div className="text-xs">
          <div className="font-semibold text-slate-800">{r.bankName}</div>
          <div className="text-slate-600">
            {r.bankAccountNumber} — {r.bankAccountName}
          </div>
        </div>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (st: string) => {
        const meta = WITHDRAWAL_STATUS_LABELS[st] || { label: st, color: "default" };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: "Chứng từ / Ghi chú",
      key: "proof",
      render: (_: unknown, r: WithdrawalRequestItem) => (
        <Space size="small">
          {r.proofImageUrl && (
            <Image
              src={r.proofImageUrl}
              width={44}
              height={44}
              className="rounded object-cover border border-slate-200"
              alt="Chứng từ chuyển khoản"
            />
          )}
          <span className="text-xs text-slate-600">{r.adminNote || "—"}</span>
        </Space>
      ),
    },
    {
      title: "Ngày tạo",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (val: string) => <span className="text-xs text-slate-500">{formatDateTime(val)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 m-0">
            Ví Doanh Thu — {currentHotel.accommodationName}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Doanh thu đơn đặt phòng trực tuyến được tạm giữ đến khi khách trả phòng và quyết toán sau khi khấu trừ{" "}
            <strong>{wallet?.platformCommissionPercent ?? 10}%</strong> hoa hồng sàn.
          </p>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={handleRefresh}>
            Làm mới
          </Button>
          {canCreateWithdrawal && (
            <Button
              type="primary"
              icon={<BankOutlined />}
              disabled={!wallet || wallet.availableBalance < 100000}
              onClick={() => setWithdrawModalOpen(true)}
            >
              Tạo yêu cầu rút tiền
            </Button>
          )}
        </Space>
      </div>

      {!canCreateWithdrawal && (
        <Alert
          type="info"
          showIcon
          title="Bạn đang xem với quyền Quản lý cơ sở. Chỉ Chủ khách sạn mới có quyền tạo yêu cầu rút tiền về tài khoản ngân hàng."
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-emerald-200 bg-emerald-50/40">
          <Statistic
            title={
              <span className="flex items-center gap-1.5 text-emerald-800 font-medium">
                <WalletOutlined /> Số dư khả dụng (Có thể rút)
              </span>
            }
            value={wallet?.availableBalance ?? 0}
            formatter={(v) => formatVND(Number(v))}
            styles={{ content: { color: "#047857", fontWeight: 700 } }}
          />
        </Card>
        <Card className="border-amber-200 bg-amber-50/40">
          <Statistic
            title={
              <span className="flex items-center gap-1.5 text-amber-800 font-medium">
                <ClockCircleOutlined /> Số dư tạm giữ (Chờ khách trả phòng)
              </span>
            }
            value={wallet?.pendingBalance ?? 0}
            formatter={(v) => formatVND(Number(v))}
            styles={{ content: { color: "#b45309", fontWeight: 700 } }}
          />
        </Card>
        <Card className="border-sky-200 bg-sky-50/40">
          <Statistic
            title={
              <span className="flex items-center gap-1.5 text-sky-800 font-medium">
                <LockOutlined /> Đang chờ duyệt rút
              </span>
            }
            value={wallet?.lockedBalance ?? 0}
            formatter={(v) => formatVND(Number(v))}
            styles={{ content: { color: "#0369a1", fontWeight: 700 } }}
          />
        </Card>
      </div>

      <Tabs
        items={[
          {
            key: "ledger",
            label: "Sổ cái giao dịch",
            children: (
              <Table
                rowKey="transactionId"
                loading={txQuery.isLoading}
                columns={txColumns}
                dataSource={txQuery.data?.content || []}
                pagination={{ pageSize: 15 }}
              />
            ),
          },
          {
            key: "withdrawals",
            label: "Lịch sử rút tiền",
            children: (
              <Table
                rowKey="withdrawalId"
                loading={withdrawalsQuery.isLoading}
                columns={withdrawalColumns}
                dataSource={withdrawalsQuery.data?.content || []}
                pagination={{ pageSize: 15 }}
              />
            ),
          },
        ]}
      />

      <Modal
        title="Tạo yêu cầu rút tiền về tài khoản ngân hàng"
        open={withdrawModalOpen}
        onCancel={() => setWithdrawModalOpen(false)}
        onOk={() => form.submit()}
        okText="Gửi yêu cầu rút tiền"
        cancelText="Hủy"
        confirmLoading={submitting}
      >
        <div className="mb-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
          Số dư khả dụng hiện tại:{" "}
          <strong className="text-emerald-700">{formatVND(wallet?.availableBalance)}</strong> (Rút tối thiểu{" "}
          <strong>100.000 VNĐ</strong>)
        </div>
        <Form form={form} layout="vertical" onFinish={handleCreateWithdrawal}>
          <Form.Item
            label="Số tiền muốn rút (VNĐ)"
            name="amount"
            rules={[
              { required: true, message: "Vui lòng nhập số tiền cần rút" },
              {
                type: "number",
                min: 100000,
                max: wallet?.availableBalance ?? 0,
                message: "Số tiền rút phải từ 100.000 VNĐ và không vượt quá số dư khả dụng",
              },
            ]}
          >
            <InputNumber
              className="w-full"
              min={100000}
              max={wallet?.availableBalance ?? 0}
              step={50000}
              formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
              parser={(v) => Number((v || "").replace(/,/g, "")) as unknown as 100000}
            />
          </Form.Item>
          <Form.Item
            label="Ngân hàng thụ hưởng"
            name="bankName"
            rules={[{ required: true, message: "Vui lòng nhập tên ngân hàng" }]}
          >
            <Input placeholder="Ví dụ: Vietcombank, Techcombank, BIDV..." />
          </Form.Item>
          <Form.Item
            label="Số tài khoản ngân hàng"
            name="bankAccountNumber"
            rules={[{ required: true, message: "Vui lòng nhập số tài khoản" }]}
          >
            <Input placeholder="Nhập chính xác số tài khoản" />
          </Form.Item>
          <Form.Item
            label="Tên chủ tài khoản (viết hoa không dấu)"
            name="bankAccountName"
            rules={[{ required: true, message: "Vui lòng nhập tên chủ tài khoản" }]}
          >
            <Input placeholder="Ví dụ: NGUYEN VAN A" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ManagerWalletPage;
