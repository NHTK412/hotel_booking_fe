import React, { useContext, useEffect, useState } from "react";
import {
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
  Steps,
  Table,
  Tabs,
  Tag,
} from "antd";
import {
  ArrowLeftOutlined,
  BankOutlined,
  ClockCircleOutlined,
  LockOutlined,
  MailOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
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
  sendWithdrawalOtp,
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
  const accountRole = ctx?.role;
  const isCurrentManager = Boolean(ctx?.isCurrentManager);
  const canCreateWithdrawal =
    accountRole === "ROLE_ADMIN" ||
    (accountRole === "ROLE_HOST" && isCurrentManager);

  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawStep, setWithdrawStep] = useState<0 | 1>(0);
  const [pendingPayload, setPendingPayload] = useState<CreateWithdrawalPayload | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm<CreateWithdrawalPayload>();

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const resetWithdrawModal = () => {
    setWithdrawModalOpen(false);
    setWithdrawStep(0);
    setPendingPayload(null);
    setOtpCode("");
    setMaskedEmail("");
    setResendCooldown(0);
    form.resetFields();
  };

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

  const handleRequestWithdrawalOtp = async (values: CreateWithdrawalPayload) => {
    setSendingOtp(true);
    try {
      const normalized: CreateWithdrawalPayload = {
        amount: Number(values.amount),
        bankName: values.bankName.trim(),
        bankAccountNumber: values.bankAccountNumber.trim(),
        bankAccountName: values.bankAccountName.trim().toUpperCase(),
      };
      const otpRes = await sendWithdrawalOtp(normalized);
      setPendingPayload(normalized);
      setMaskedEmail(otpRes?.maskedEmail || "");
      setResendCooldown(otpRes?.cooldownSeconds ?? 60);
      setOtpCode("");
      setWithdrawStep(1);
      notification.info({
        title: "Đã gửi mã OTP xác nhận",
        description: `Vui lòng kiểm tra email ${otpRes?.maskedEmail || "của bạn"} để lấy mã xác thực 6 chữ số.`,
      });
    } catch (error) {
      notification.error({
        title: "Không thể gửi mã OTP",
        description: extractErrorMessage(error),
      });
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!pendingPayload || resendCooldown > 0) return;
    setSendingOtp(true);
    try {
      const otpRes = await sendWithdrawalOtp(pendingPayload);
      setMaskedEmail(otpRes?.maskedEmail || maskedEmail);
      setResendCooldown(otpRes?.cooldownSeconds ?? 60);
      setOtpCode("");
      notification.success({
        title: "Đã gửi lại mã OTP",
        description: `Mã mới đã được gửi về email ${otpRes?.maskedEmail || maskedEmail}.`,
      });
    } catch (error) {
      notification.error({
        title: "Không thể gửi lại mã OTP",
        description: extractErrorMessage(error),
      });
    } finally {
      setSendingOtp(false);
    }
  };

  const handleConfirmWithdrawalWithOtp = async () => {
    if (!accommodationId || !pendingPayload) return;
    const cleanOtp = otpCode.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      notification.warning({
        title: "Mã OTP chưa hợp lệ",
        description: "Vui lòng nhập đầy đủ mã OTP gồm 6 chữ số.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const created = await createAccommodationWithdrawal(Number(accommodationId), {
        ...pendingPayload,
        otp: cleanOtp,
      });
      notification.success({
        title: `Đã tạo yêu cầu rút tiền #${created?.withdrawalId ?? ""}`,
        description: "Số dư đã được tạm khóa và chuyển tới bộ phận quản trị sàn phê duyệt.",
      });
      resetWithdrawModal();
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
          <h1 className="text-2xl font-bold text-slate-800 m-0">Ví Doanh Thu</h1>
          <p className="text-xs text-slate-500 mt-1">
            Quản lý số dư tạm giữ, số dư khả dụng và rút tiền (hoa hồng sàn hiện hành:{" "}
            <strong>{wallet?.platformCommissionPercent ?? 10}%</strong>).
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
        onCancel={resetWithdrawModal}
        width="min(92vw, 540px)"
        destroyOnHidden
        footer={
          withdrawStep === 0
            ? [
                <Button key="cancel" onClick={resetWithdrawModal}>
                  Hủy
                </Button>,
                <Button
                  key="send-otp"
                  type="primary"
                  icon={<MailOutlined />}
                  loading={sendingOtp}
                  onClick={() => form.submit()}
                >
                  Tiếp tục & Gửi mã OTP
                </Button>,
              ]
            : [
                <Button
                  key="back"
                  icon={<ArrowLeftOutlined />}
                  disabled={submitting}
                  onClick={() => setWithdrawStep(0)}
                >
                  Quay lại sửa
                </Button>,
                <Button
                  key="confirm"
                  type="primary"
                  icon={<SafetyCertificateOutlined />}
                  loading={submitting}
                  disabled={otpCode.trim().length !== 6}
                  onClick={handleConfirmWithdrawalWithOtp}
                >
                  Xác nhận tạo yêu cầu rút tiền
                </Button>,
              ]
        }
      >
        <div className="mb-5 pt-1">
          <Steps
            size="small"
            current={withdrawStep}
            items={[
              { title: "Thông tin rút tiền" },
              { title: "Xác thực OTP Email" },
            ]}
          />
        </div>

        {withdrawStep === 0 ? (
          <>
            <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <div>
                <div>
                  Số dư khả dụng:{" "}
                  <strong className="text-sm text-emerald-700 tabular-nums">
                    {formatVND(wallet?.availableBalance)}
                  </strong>
                </div>
                <div className="text-slate-500 mt-0.5">Rút tối thiểu 100.000 VNĐ</div>
              </div>
              {wallet && wallet.availableBalance >= 100000 && (
                <Button
                  size="small"
                  type="link"
                  className="px-0 font-semibold"
                  onClick={() => form.setFieldValue("amount", wallet.availableBalance)}
                >
                  Rút tối đa
                </Button>
              )}
            </div>

            <Form
              form={form}
              layout="vertical"
              onFinish={handleRequestWithdrawalOtp}
              requiredMark="optional"
            >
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
                  style={{ width: "100%" }}
                  size="large"
                  min={100000}
                  max={wallet?.availableBalance ?? 0}
                  step={50000}
                  placeholder="Nhập số tiền muốn rút (tối thiểu 100.000)"
                  suffix="VNĐ"
                  className="tabular-nums"
                  formatter={(v) => `${v ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                  parser={(v) => Number((v || "").replace(/,/g, "")) as unknown as 100000}
                />
              </Form.Item>

              <Form.Item
                label="Ngân hàng thụ hưởng"
                name="bankName"
                rules={[{ required: true, message: "Vui lòng nhập tên ngân hàng" }]}
              >
                <Input size="large" placeholder="Ví dụ: Vietcombank, Techcombank, BIDV..." />
              </Form.Item>

              <Form.Item
                label="Số tài khoản ngân hàng"
                name="bankAccountNumber"
                rules={[{ required: true, message: "Vui lòng nhập số tài khoản" }]}
              >
                <Input
                  size="large"
                  className="tabular-nums"
                  placeholder="Nhập chính xác số tài khoản"
                />
              </Form.Item>

              <Form.Item
                label="Tên chủ tài khoản (viết hoa không dấu)"
                name="bankAccountName"
                className="mb-1"
                rules={[{ required: true, message: "Vui lòng nhập tên chủ tài khoản" }]}
              >
                <Input size="large" placeholder="Ví dụ: NGUYEN VAN A" />
              </Form.Item>
            </Form>
          </>
        ) : (
          <div className="space-y-4">
            {pendingPayload && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Số tiền rút</span>
                  <span className="text-base font-bold text-emerald-700 tabular-nums">
                    {formatVND(pendingPayload.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Ngân hàng</span>
                  <span className="font-medium text-slate-800">{pendingPayload.bankName}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Số tài khoản</span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">
                    {pendingPayload.bankAccountNumber}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Chủ tài khoản</span>
                  <span className="font-semibold text-slate-800">
                    {pendingPayload.bankAccountName}
                  </span>
                </div>
              </div>
            )}

            <div className="rounded-lg border border-primary-100 bg-primary-50/50 p-4 text-center space-y-3">
              <div className="text-sm text-slate-700">
                Mã xác thực 6 chữ số đã được gửi tới email{" "}
                <strong className="text-slate-900">{maskedEmail || "đăng ký của bạn"}</strong>
                <div className="text-xs text-slate-500 mt-0.5">
                  Mã có hiệu lực trong 5 phút. Tuyệt đối không chia sẻ cho bất kỳ ai.
                </div>
              </div>

              <div className="flex justify-center pt-1">
                <Input.OTP
                  length={6}
                  size="large"
                  value={otpCode}
                  onChange={(val) => setOtpCode(val.replace(/\D/g, ""))}
                />
              </div>

              <div className="text-xs text-slate-500">
                Chưa nhận được mã?{" "}
                <Button
                  type="link"
                  size="small"
                  className="px-1 text-xs font-semibold"
                  disabled={resendCooldown > 0 || sendingOtp}
                  loading={sendingOtp}
                  onClick={handleResendOtp}
                >
                  {resendCooldown > 0 ? `Gửi lại sau ${resendCooldown}s` : "Gửi lại mã OTP"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ManagerWalletPage;
