import React, { useEffect, useState } from "react";
import { Alert, App, Button, Form, Input, Steps } from "antd";
import { ArrowLeftOutlined, KeyOutlined, LockOutlined, MailOutlined } from "@ant-design/icons";
import { resetPassword, sendOtp, verifyOtp } from "../../services/AuthService";
import { forgotPasswordEmailSchema, resetPasswordOtpSchema } from "../../schemas/validationSchemas";

interface ForgotPasswordPanelProps {
  initialEmail?: string;
  onBackToLogin: (prefillEmail?: string) => void;
}

const extractErrorMessage = (error: unknown, fallback: string): string => {
  const err = error as { message?: string; response?: { data?: { message?: string } } };
  return err?.response?.data?.message || err?.message || fallback;
};

export const ForgotPasswordPanel: React.FC<ForgotPasswordPanelProps> = ({
  initialEmail = "",
  onBackToLogin,
}) => {
  const { message } = App.useApp();
  const [step, setStep] = useState<number>(0);
  const [email, setEmail] = useState<string>(initialEmail);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [cooldown, setCooldown] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [emailForm] = Form.useForm();
  const [resetForm] = Form.useForm();

  useEffect(() => {
    emailForm.setFieldsValue({ email: initialEmail });
  }, [initialEmail, emailForm]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (values: { email: string }) => {
    setErrorMsg(null);
    const parsed = forgotPasswordEmailSchema.safeParse(values);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Email không hợp lệ");
      return;
    }

    try {
      setSubmitting(true);
      await sendOtp(parsed.data.email);
      setEmail(parsed.data.email);
      setCooldown(60);
      setStep(1);
      message.success("Mã xác thực 6 chữ số đã được gửi tới email của bạn (hiệu lực 5 phút).");
    } catch (error) {
      setErrorMsg(extractErrorMessage(error, "Không thể gửi mã xác thực. Vui lòng thử lại sau."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || !email) return;
    setErrorMsg(null);
    try {
      setSubmitting(true);
      await sendOtp(email);
      setCooldown(60);
      message.success("Đã gửi lại mã xác thực mới.");
    } catch (error) {
      setErrorMsg(extractErrorMessage(error, "Không thể gửi lại mã lúc này."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyAndReset = async (values: {
    otp: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    setErrorMsg(null);
    const parsed = resetPasswordOtpSchema.safeParse(values);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Thông tin đặt lại mật khẩu chưa hợp lệ");
      return;
    }

    try {
      setSubmitting(true);
      const verifyRes = (await verifyOtp(email, parsed.data.otp)) as {
        data?: { verified?: boolean; resetToken?: string };
      };
      const resetToken = verifyRes?.data?.resetToken;
      if (!resetToken) {
        setErrorMsg("Mã xác thực không chính xác hoặc đã hết hạn. Vui lòng kiểm tra lại.");
        return;
      }

      await resetPassword({
        resetToken,
        newPassword: parsed.data.newPassword,
      });

      message.success("Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.");
      onBackToLogin(email);
    } catch (error) {
      setErrorMsg(extractErrorMessage(error, "Xác thực hoặc đặt lại mật khẩu thất bại."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => onBackToLogin(email)}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-primary-600 bg-transparent border-0 p-0 mb-6 cursor-pointer"
      >
        <ArrowLeftOutlined />
        <span>Quay lại đăng nhập</span>
      </button>

      <div className="mb-7">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-2">
          Khôi phục mật khẩu
        </h1>
        <p className="text-base text-slate-600 mb-0">
          {step === 0
            ? "Nhập email công việc để nhận mã xác thực gồm 6 chữ số."
            : "Nhập mã xác thực vừa nhận qua email và thiết lập mật khẩu mới."}
        </p>
      </div>

      <Steps
        size="small"
        current={step}
        className="mb-6"
        items={[
          { title: "Nhận mã xác thực" },
          { title: "Đặt mật khẩu mới" },
        ]}
      />

      {errorMsg && (
        <Alert
          type="error"
          showIcon
          closable
          title={errorMsg}
          onClose={() => setErrorMsg(null)}
          className="mb-5"
        />
      )}

      {step === 0 ? (
        <div key="forgot-step-0" className="animate-auth-slide-left">
        <Form
          form={emailForm}
          layout="vertical"
          onFinish={handleSendOtp}
          requiredMark={false}
        >
          <Form.Item
            name="email"
            label={<span className="text-sm font-semibold text-slate-700">Email công việc</span>}
            rules={[
              { required: true, message: "Vui lòng nhập email tài khoản" },
              { type: "email", message: "Email không đúng định dạng" },
            ]}
            className="mb-5"
          >
            <Input
              prefix={<MailOutlined className="text-slate-400 text-base mr-1" />}
              placeholder="name@hotelbooking.local"
              size="large"
              className="h-12 text-base"
              autoComplete="email"
              autoFocus
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            loading={submitting}
            block
            className="mt-2 h-12 text-base font-semibold"
          >
            {submitting ? "Đang gửi mã..." : "Gửi mã xác thực"}
          </Button>
        </Form>
        </div>
      ) : (
        <div key="forgot-step-1" className="animate-auth-slide-right">
        <Form
          form={resetForm}
          layout="vertical"
          onFinish={handleVerifyAndReset}
          requiredMark={false}
        >
          <p className="text-sm text-slate-600 mb-4 leading-relaxed">
            Mã xác thực đã được gửi tới <span className="font-semibold text-slate-900">{email}</span>.
          </p>

          <Form.Item
            name="otp"
            label={<span className="text-sm font-semibold text-slate-700">Mã xác thực (6 chữ số)</span>}
            rules={[
              { required: true, message: "Vui lòng nhập mã xác thực 6 chữ số" },
              { pattern: /^\d{6}$/, message: "Mã xác thực phải gồm đúng 6 chữ số" },
            ]}
          >
            <Input
              prefix={<KeyOutlined className="text-slate-400 text-base mr-1" />}
              placeholder="Nhập 6 chữ số xác thực"
              maxLength={6}
              inputMode="numeric"
              size="large"
              className="h-12 text-base tabular-nums tracking-widest"
            />
          </Form.Item>

          <Form.Item
            name="newPassword"
            label={<span className="text-sm font-semibold text-slate-700">Mật khẩu mới</span>}
            rules={[
              { required: true, message: "Vui lòng nhập mật khẩu mới" },
              { min: 8, message: "Mật khẩu tối thiểu 8 ký tự" },
              {
                pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
                message: "Cần có ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số",
              },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined className="text-slate-400 text-base mr-1" />}
              placeholder="Tối thiểu 8 ký tự (gồm chữ hoa, chữ thường và số)"
              size="large"
              className="h-12 text-base"
              autoComplete="new-password"
            />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            label={<span className="text-sm font-semibold text-slate-700">Xác nhận mật khẩu mới</span>}
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "Vui lòng xác nhận mật khẩu mới" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error("Mật khẩu xác nhận không khớp"));
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined className="text-slate-400 text-base mr-1" />}
              placeholder="Nhập lại mật khẩu mới"
              size="large"
              className="h-12 text-base"
              autoComplete="new-password"
            />
          </Form.Item>

          <div className="flex items-center justify-between mb-4">
            <Button
              type="link"
              onClick={handleResendOtp}
              disabled={cooldown > 0 || submitting}
              className="px-0 tabular-nums"
            >
              {cooldown > 0 ? `Gửi lại mã sau ${cooldown}s` : "Gửi lại mã xác thực"}
            </Button>
            <Button
              type="link"
              onClick={() => setStep(0)}
              disabled={submitting}
              className="px-0 text-slate-500"
            >
              Đổi email khác
            </Button>
          </div>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            loading={submitting}
            block
            className="h-12 text-base font-semibold"
          >
            {submitting ? "Đang cập nhật..." : "Xác nhận đổi mật khẩu"}
          </Button>
        </Form>
        </div>
      )}
    </div>
  );
};

export default ForgotPasswordPanel;
