import React, { useEffect, useState } from "react";
import {
  App,
  Button,
  Card,
  Image,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Upload,
} from "antd";
import type { UploadFile } from "antd/es/upload/interface";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  PercentageOutlined,
  ReloadOutlined,
  SaveOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { extractErrorMessage } from "../../types/api";
import {
  approveAdminWithdrawal,
  getPlatformCommissionSetting,
  listAdminWithdrawals,
  rejectAdminWithdrawal,
  updatePlatformCommissionSetting,
  WITHDRAWAL_STATUS_LABELS,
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

const AdminWithdrawalsPage: React.FC = () => {
  const { notification } = App.useApp();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<string | undefined>("PENDING");
  const [commissionInput, setCommissionInput] = useState<number>(10);
  const [savingCommission, setSavingCommission] = useState(false);

  const [approveTarget, setApproveTarget] = useState<WithdrawalRequestItem | null>(null);
  const [approveNote, setApproveNote] = useState("");
  const [proofFiles, setProofFiles] = useState<UploadFile[]>([]);
  const [processingApprove, setProcessingApprove] = useState(false);

  const [rejectTarget, setRejectTarget] = useState<WithdrawalRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [processingReject, setProcessingReject] = useState(false);

  const commissionQuery = useQuery({
    queryKey: ["admin", "wallet", "commission"],
    queryFn: getPlatformCommissionSetting,
  });

  useEffect(() => {
    if (commissionQuery.data?.commissionPercent !== undefined) {
      setCommissionInput(Number(commissionQuery.data.commissionPercent));
    }
  }, [commissionQuery.data?.commissionPercent]);

  const withdrawalsQuery = useQuery({
    queryKey: ["admin", "wallet", "withdrawals", statusFilter ?? "ALL"],
    queryFn: () => listAdminWithdrawals({ status: statusFilter, page: 0, size: 50 }),
  });

  const handleSaveCommission = async () => {
    setSavingCommission(true);
    try {
      await updatePlatformCommissionSetting(commissionInput);
      notification.success({
        title: "Đã cập nhật tỷ lệ hoa hồng sàn",
        description: `Tỷ lệ hoa hồng mới (${commissionInput}%) sẽ áp dụng cho các đơn quyết toán tiếp theo.`,
      });
      queryClient.invalidateQueries({ queryKey: ["admin", "wallet", "commission"] });
    } catch (error) {
      notification.error({
        title: "Cập nhật hoa hồng thất bại",
        description: extractErrorMessage(error),
      });
    } finally {
      setSavingCommission(false);
    }
  };

  const handleConfirmApprove = async () => {
    if (!approveTarget) return;
    setProcessingApprove(true);
    try {
      const rawFile = (proofFiles[0]?.originFileObj as File | undefined) ?? null;
      await approveAdminWithdrawal(approveTarget.withdrawalId, approveNote, rawFile);
      notification.success({
        title: `Đã phê duyệt rút tiền #${approveTarget.withdrawalId}`,
      });
      setApproveTarget(null);
      setApproveNote("");
      setProofFiles([]);
      queryClient.invalidateQueries({ queryKey: ["admin", "wallet", "withdrawals"] });
    } catch (error) {
      notification.error({
        title: "Phê duyệt thất bại",
        description: extractErrorMessage(error),
      });
    } finally {
      setProcessingApprove(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      notification.warning({ title: "Vui lòng nhập lý do từ chối yêu cầu rút tiền" });
      return;
    }
    setProcessingReject(true);
    try {
      await rejectAdminWithdrawal(rejectTarget.withdrawalId, rejectReason.trim());
      notification.success({
        title: `Đã từ chối yêu cầu #${rejectTarget.withdrawalId}`,
        description: "Số dư tạm khóa đã được hoàn lại vào số dư khả dụng của chủ ví.",
      });
      setRejectTarget(null);
      setRejectReason("");
      queryClient.invalidateQueries({ queryKey: ["admin", "wallet", "withdrawals"] });
    } catch (error) {
      notification.error({
        title: "Từ chối yêu cầu thất bại",
        description: extractErrorMessage(error),
      });
    } finally {
      setProcessingReject(false);
    }
  };

  const columns = [
    {
      title: "Mã YC",
      dataIndex: "withdrawalId",
      key: "withdrawalId",
      render: (id: number) => <span className="font-mono font-semibold">#{id}</span>,
    },
    {
      title: "Chủ ví",
      key: "owner",
      render: (_: unknown, r: WithdrawalRequestItem) => (
        <div>
          <div className="font-semibold text-slate-800">{r.ownerName}</div>
          <Tag color={r.ownerType === "ACCOMMODATION" ? "blue" : "purple"} className="mt-1">
            {r.ownerType === "ACCOMMODATION" ? "Cơ sở lưu trú" : "Khách hàng"}
          </Tag>
        </div>
      ),
    },
    {
      title: "Số tiền",
      dataIndex: "amount",
      key: "amount",
      render: (val: number) => <strong className="text-emerald-700">{formatVND(val)}</strong>,
    },
    {
      title: "Thông tin chuyển khoản",
      key: "bank",
      render: (_: unknown, r: WithdrawalRequestItem) => (
        <div className="text-xs">
          <div className="font-semibold text-slate-800">{r.bankName}</div>
          <div className="font-mono text-slate-700">{r.bankAccountNumber}</div>
          <div className="text-slate-500">{r.bankAccountName}</div>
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
      title: "Chứng từ & Ghi chú",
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
      title: "Thời gian",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (val: string) => <span className="text-xs text-slate-500">{formatDateTime(val)}</span>,
    },
    {
      title: "Thao tác",
      key: "actions",
      render: (_: unknown, r: WithdrawalRequestItem) =>
        r.status === "PENDING" ? (
          <Space size="small">
            <Button
              type="primary"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => {
                setApproveTarget(r);
                setApproveNote("");
                setProofFiles([]);
              }}
            >
              Duyệt
            </Button>
            <Button
              danger
              size="small"
              icon={<CloseCircleOutlined />}
              onClick={() => {
                setRejectTarget(r);
                setRejectReason("");
              }}
            >
              Từ chối
            </Button>
          </Space>
        ) : (
          <span className="text-xs text-slate-400">Đã xử lý</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 m-0">
            Duyệt Rút Tiền & Cài Đặt Hoa Hồng Sàn
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Phê duyệt lệnh rút tiền từ Ví Khách hàng / Cơ sở lưu trú kèm ảnh chứng từ và cấu hình tỷ lệ chiết khấu sàn.
          </p>
        </div>
        <Space>
          <Select
            allowClear
            placeholder="Lọc trạng thái"
            style={{ width: 180 }}
            value={statusFilter}
            onChange={(val) => setStatusFilter(val)}
            options={[
              { value: "PENDING", label: "Chờ duyệt" },
              { value: "APPROVED", label: "Đã chuyển khoản" },
              { value: "REJECTED", label: "Đã từ chối" },
            ]}
          />
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              withdrawalsQuery.refetch();
              commissionQuery.refetch();
            }}
          >
            Làm mới
          </Button>
        </Space>
      </div>

      <Card size="small" className="bg-slate-50/70 border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <PercentageOutlined className="text-lg" />
            </div>
            <div>
              <div className="font-semibold text-slate-800">Tỷ lệ hoa hồng sàn (Đơn đặt phòng trực tuyến)</div>
              <div className="text-xs text-slate-500">
                Khấu trừ tự động khi quyết toán doanh thu sau trả phòng (hợp lệ từ 0% đến 50%).
              </div>
            </div>
          </div>
          <Space>
            <InputNumber
              min={0}
              max={50}
              step={0.5}
              value={commissionInput}
              onChange={(val) => setCommissionInput(Number(val ?? 0))}
              suffix="%"
              style={{ width: 110 }}
            />
            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={savingCommission}
              onClick={handleSaveCommission}
            >
              Lưu cài đặt
            </Button>
          </Space>
        </div>
      </Card>

      <Table
        rowKey="withdrawalId"
        loading={withdrawalsQuery.isLoading}
        columns={columns}
        dataSource={withdrawalsQuery.data?.content || []}
        pagination={{ pageSize: 15 }}
      />

      <Modal
        title={approveTarget ? `Phê duyệt rút tiền #${approveTarget.withdrawalId}` : "Phê duyệt rút tiền"}
        open={Boolean(approveTarget)}
        onCancel={() => setApproveTarget(null)}
        onOk={handleConfirmApprove}
        okText="Xác nhận đã chuyển khoản"
        cancelText="Hủy"
        confirmLoading={processingApprove}
      >
        {approveTarget && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs space-y-1">
              <div>
                Chủ ví: <strong>{approveTarget.ownerName}</strong>
              </div>
              <div>
                Số tiền cần chuyển:{" "}
                <strong className="text-emerald-700 text-sm">{formatVND(approveTarget.amount)}</strong>
              </div>
              <div>
                Tài khoản nhận:{" "}
                <strong>
                  {approveTarget.bankName} — {approveTarget.bankAccountNumber} ({approveTarget.bankAccountName})
                </strong>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ghi chú / Mã giao dịch ngân hàng
              </label>
              <Input.TextArea
                rows={2}
                placeholder="Ví dụ: Đã chuyển khoản qua Vietcombank — FT261208..."
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ảnh chứng từ chuyển khoản (Tùy chọn)
              </label>
              <Upload
                accept="image/*"
                maxCount={1}
                listType="picture"
                fileList={proofFiles}
                beforeUpload={() => false}
                onChange={({ fileList }) => setProofFiles(fileList)}
              >
                <Button icon={<UploadOutlined />}>Chọn ảnh biên lai chuyển khoản</Button>
              </Upload>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        title={rejectTarget ? `Từ chối yêu cầu rút tiền #${rejectTarget.withdrawalId}` : "Từ chối rút tiền"}
        open={Boolean(rejectTarget)}
        onCancel={() => setRejectTarget(null)}
        onOk={handleConfirmReject}
        okText="Xác nhận từ chối"
        okButtonProps={{ danger: true }}
        cancelText="Hủy"
        confirmLoading={processingReject}
      >
        <p className="text-xs text-slate-600 mb-2">
          Khi từ chối, toàn bộ số tiền tạm khóa sẽ được hoàn lại ngay lập tức vào số dư khả dụng của chủ ví.
        </p>
        <Input.TextArea
          rows={3}
          placeholder="Nhập lý do từ chối (bắt buộc)..."
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>
    </div>
  );
};

export default AdminWithdrawalsPage;
