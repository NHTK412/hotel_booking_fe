import React, { useContext, useState } from "react";
import { Alert, App, Button, Form, Input } from "antd";
import {
  ApartmentOutlined,
  AuditOutlined,
  LockOutlined,
  MailOutlined,
  QrcodeOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import loginHeroImg from "../assets/login-hero.jpg";
import vntravelLogo from "../assets/vntravel-logo.svg";
import { login } from "../services/AuthService";
import { getMyAccommodations } from "../services/AccommodationService";
import { globalContext } from "../context/GlobalContext";
import { clearAuthData, setAccessToken } from "../config/AxiosConfig";
import { loginSchema } from "../schemas/validationSchemas";
import { ForgotPasswordPanel } from "../components/auth/ForgotPasswordPanel";
import type { AccommodationSummary, UserRole } from "../types/api";

interface LoginFormInput {
  email: string;
  password: string;
}

interface LoginAuthPayload {
  accessToken?: string;
  role?: UserRole;
}

const PORTAL_WORKSPACES = [
  {
    icon: AuditOutlined,
    role: "Quản trị hệ thống",
    description: "Phê duyệt cơ sở lưu trú, đối soát hoàn tiền và quản lý ưu đãi toàn sàn.",
  },
  {
    icon: ApartmentOutlined,
    role: "Quản lý cơ sở",
    description: "Theo dõi doanh thu, cập nhật hạng phòng, giá bán và điều phối nhân sự.",
  },
  {
    icon: QrcodeOutlined,
    role: "Nhân viên lễ tân",
    description: "Xử lý lịch nhận, trả phòng trong ngày và quét mã QR xác nhận lưu trú.",
  },
];

const resolveLoginError = (error: unknown): string => {
  const err = error as {
    status?: number;
    message?: string;
    response?: { status?: number; data?: { message?: string } };
  };
  const status = err?.response?.status ?? err?.status;
  const serverMessage = err?.response?.data?.message || err?.message;

  if (status === 429) {
    return (
      serverMessage ||
      "Bạn đã thử đăng nhập quá nhiều lần. Vui lòng đợi ít phút trước khi thử lại."
    );
  }
  if (status === 403) {
    return (
      serverMessage ||
      "Tài khoản của bạn không có quyền truy cập hoặc đang tạm khóa. Vui lòng liên hệ quản trị viên."
    );
  }
  if (status === 401) {
    return serverMessage || "Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.";
  }
  return serverMessage || "Không thể kết nối tới máy chủ xác thực. Vui lòng thử lại sau.";
};

const LoginPage: React.FC = () => {
  const [form] = Form.useForm<LoginFormInput>();
  const [viewMode, setViewMode] = useState<"login" | "forgot">("login");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [capsLockOn, setCapsLockOn] = useState<boolean>(false);

  const navigate = useNavigate();
  const { notification } = App.useApp();
  const ctx = useContext(globalContext);

  const handleKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const resolveHostDestination = async (role: UserRole): Promise<string> => {
    if (role === "ROLE_RECEPTIONIST") {
      return "/reception";
    }
    try {
      const accRes = (await getMyAccommodations()) as { data?: AccommodationSummary[] };
      const hotels = Array.isArray(accRes?.data) ? accRes.data : [];
      if (hotels.length > 0) {
        const hasManagerRole = hotels.some((h) => h?.role === "ROLE_MANAGER");
        const hasReceptionistRole = hotels.some((h) => h?.role === "ROLE_RECEPTIONIST");
        if (!hasManagerRole && hasReceptionistRole) {
          return "/reception";
        }
      }
    } catch {
      // Fallback an toàn về dashboard quản lý nếu chưa tải được danh sách cơ sở
    }
    return "/host/dashboard";
  };

  const handleLogin = async (values: LoginFormInput) => {
    setErrorMessage(null);

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message || "Vui lòng kiểm tra lại thông tin đăng nhập.");
      return;
    }

    try {
      setIsSubmitting(true);
      const response = (await login(parsed.data.email, parsed.data.password)) as {
        data?: LoginAuthPayload;
      };
      const authData = response?.data;

      if (!authData?.accessToken) {
        setErrorMessage("Không nhận được mã xác thực từ máy chủ. Vui lòng thử lại.");
        return;
      }

      const role = authData.role;
      if (role !== "ROLE_ADMIN" && role !== "ROLE_HOST" && role !== "ROLE_RECEPTIONIST") {
        clearAuthData();
        setErrorMessage(
          "Tài khoản khách hàng không có quyền truy cập Cổng Quản trị. Vui lòng sử dụng ứng dụng di động."
        );
        return;
      }

      clearAuthData();
      setAccessToken(authData.accessToken);
      sessionStorage.setItem("userRole", role);

      if (ctx?.initUserData) {
        await ctx.initUserData();
      }

      const destination =
        role === "ROLE_ADMIN" ? "/admin/dashboard" : await resolveHostDestination(role);

      notification.success({
        title: "Đăng nhập thành công",
        description: "Phiên làm việc của bạn đã được khởi tạo an toàn.",
      });

      navigate(destination, { replace: true });
    } catch (error) {
      setErrorMessage(resolveLoginError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToLogin = (prefillEmail?: string) => {
    setViewMode("login");
    setErrorMessage(null);
    if (prefillEmail) {
      form.setFieldsValue({ email: prefillEmail });
    }
  };

  return (
    <main className="min-h-screen w-full grid grid-cols-1 md:grid-cols-12 bg-surface-card">
      {/* Nửa trái Full-Height: Ảnh kiến trúc khách sạn cục bộ phủ gradient Trust Blue */}
      <section
        aria-label="Giới thiệu cổng quản trị"
        className="hidden md:flex md:col-span-5 lg:col-span-6 relative flex-col justify-between p-10 lg:p-14 text-white overflow-hidden"
      >
        <img
          src={loginHeroImg}
          alt="Không gian khu nghỉ dưỡng VnTravel"
          className="absolute inset-0 w-full h-full object-cover scale-105"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-primary-900/95 via-primary-800/80 to-primary-900/65"
        />

        {/* Brand Header đồng bộ logo VnTravel */}
        <div className="relative z-10 flex items-center gap-3">
          <img
            src={vntravelLogo}
            alt="VnTravel"
            className="w-10 h-10 rounded-xl shadow-md ring-1 ring-white/25 shrink-0"
          />
          <div>
            <div className="text-lg font-bold tracking-tight text-white">VnTravel Hospitality</div>
            <div className="text-xs font-medium text-primary-200 tracking-wide uppercase mt-0.5">
              Cổng quản trị &amp; vận hành lưu trú
            </div>
          </div>
        </div>

        {/* Nội dung chính & 3 vai trò thuần Việt */}
        <div className="relative z-10 max-w-lg my-auto py-8">
          <h2 className="text-3xl lg:text-4xl font-bold leading-tight text-white mb-3">
            Hệ thống vận hành khách sạn tập trung
          </h2>
          <p className="text-sm lg:text-base text-primary-100 leading-relaxed mb-8">
            Một điểm truy cập duy nhất, tự động phân luồng không gian làm việc phù hợp theo từng vị trí nhân sự.
          </p>

          <div className="space-y-3">
            {PORTAL_WORKSPACES.map(({ icon: Icon, role, description }) => (
              <div
                key={role}
                className="flex items-start gap-3.5 rounded-xl bg-white/10 border border-white/15 px-4 py-3.5 backdrop-blur-md"
              >
                <div className="mt-0.5 w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <Icon className="text-sm text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white">{role}</div>
                  <p className="text-xs text-primary-100 leading-relaxed mt-0.5 mb-0">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-primary-200/90">
          © {new Date().getFullYear()} VnTravel Hospitality
        </div>
      </section>

      {/* Nửa phải Full-Height: Chuyển đổi mượt tại chỗ Đăng nhập <-> Khôi phục mật khẩu */}
      <section className="md:col-span-7 lg:col-span-6 flex flex-col justify-center bg-surface-card px-6 py-10 sm:px-12 lg:px-16 overflow-x-hidden">
        <div className="w-full max-w-lg mx-auto">
          {/* Header gọn cho Mobile */}
          <div className="mb-8 md:hidden flex items-center gap-3">
            <img
              src={vntravelLogo}
              alt="VnTravel"
              className="w-10 h-10 rounded-xl shadow-sm shrink-0"
            />
            <div>
              <div className="text-lg font-bold text-primary-600">VnTravel Hospitality</div>
              <div className="text-sm text-slate-500">Cổng quản trị &amp; vận hành lưu trú</div>
            </div>
          </div>

          {viewMode === "login" ? (
            <div key="view-login" className="animate-auth-slide-left">
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-2">
                  Đăng nhập hệ thống
                </h1>
                <p className="text-base text-slate-600 mb-0">
                  Dành cho{" "}
                  <span className="font-medium text-slate-800">Quản trị viên</span>,{" "}
                  <span className="font-medium text-slate-800">Quản lý cơ sở</span> và{" "}
                  <span className="font-medium text-slate-800">Nhân viên lễ tân</span>.
                </p>
              </div>

              {errorMessage && (
                <Alert
                  type="error"
                  showIcon
                  closable
                  title="Không thể đăng nhập"
                  description={errorMessage}
                  onClose={() => setErrorMessage(null)}
                  className="mb-6"
                />
              )}

              <Form<LoginFormInput>
                form={form}
                name="portal-login"
                layout="vertical"
                onFinish={handleLogin}
                requiredMark={false}
                onValuesChange={() => {
                  if (errorMessage) setErrorMessage(null);
                }}
              >
                <Form.Item
                  label={<span className="text-sm font-semibold text-slate-700">Email công việc</span>}
                  name="email"
                  rules={[
                    { required: true, message: "Vui lòng nhập email đăng nhập" },
                    { type: "email", message: "Email không đúng định dạng" },
                  ]}
                  className="mb-5"
                >
                  <Input
                    prefix={<MailOutlined className="text-slate-400 text-base mr-1" />}
                    placeholder="name@hotelbooking.local"
                    size="large"
                    className="h-12 text-base"
                    autoComplete="username"
                    autoFocus
                  />
                </Form.Item>

                <Form.Item
                  label={<span className="text-sm font-semibold text-slate-700">Mật khẩu</span>}
                  name="password"
                  rules={[
                    { required: true, message: "Vui lòng nhập mật khẩu" },
                    { min: 6, message: "Mật khẩu phải có ít nhất 6 ký tự" },
                  ]}
                  className="mb-3"
                >
                  <Input.Password
                    prefix={<LockOutlined className="text-slate-400 text-base mr-1" />}
                    placeholder="Nhập mật khẩu tài khoản"
                    size="large"
                    className="h-12 text-base"
                    autoComplete="current-password"
                    onKeyUp={handleKeyEvent}
                    onKeyDown={handleKeyEvent}
                  />
                </Form.Item>

                <div className="flex justify-end mb-4">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setViewMode("forgot");
                    }}
                    className="text-sm font-medium text-primary-600 hover:text-primary-700 hover:underline bg-transparent border-0 p-0 cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                </div>

                {capsLockOn && (
                  <div
                    role="status"
                    className="flex items-center gap-2 text-sm text-warning-main bg-warning-light border border-amber-200 rounded-lg px-3 py-2 mb-4"
                  >
                    <WarningOutlined />
                    <span>Phím Caps Lock đang bật — lưu ý chữ hoa/thường khi nhập mật khẩu.</span>
                  </div>
                )}

                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  loading={isSubmitting}
                  block
                  className="mt-2 h-12 text-base font-semibold"
                >
                  {isSubmitting ? "Đang xác thực..." : "Đăng nhập vào cổng quản trị"}
                </Button>
              </Form>

              <p className="text-sm text-slate-500 text-center mt-7 mb-0">
                Cần cấp tài khoản nhân sự mới? Liên hệ Quản lý cơ sở hoặc Quản trị viên hệ thống.
              </p>
            </div>
          ) : (
            <div key="view-forgot" className="animate-auth-slide-right">
              <ForgotPasswordPanel
                initialEmail={form.getFieldValue("email") || ""}
                onBackToLogin={handleBackToLogin}
              />
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default LoginPage;
