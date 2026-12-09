import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { App as AntdApp } from "antd";
import LoginPage from "../pages/LoginPage";
import * as AuthService from "../services/AuthService";
import * as AccommodationService from "../services/AccommodationService";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../services/AuthService", () => ({
  login: vi.fn(),
  sendOtp: vi.fn(),
  verifyOtp: vi.fn(),
  resetPassword: vi.fn(),
}));

vi.mock("../services/AccommodationService", () => ({
  getMyAccommodations: vi.fn(),
}));

const renderLogin = () =>
  render(
    <AntdApp>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AntdApp>
  );

describe("LoginPage (Full-Screen Operate Mode v2.0)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    if (!window.matchMedia) {
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));
    }
  });

  it("hiển thị thuần Việt 3 vai trò, bỏ khung logo VN và dòng kỹ thuật HttpOnly/RBAC", () => {
    renderLogin();

    expect(screen.getByText("Đăng nhập hệ thống")).toBeTruthy();
    expect(screen.getByText("Quản trị hệ thống")).toBeTruthy();
    expect(screen.getByText("Quản lý cơ sở", { selector: "div" })).toBeTruthy();
    expect(screen.getByText("Nhân viên lễ tân", { selector: "div" })).toBeTruthy();
    expect(screen.queryByText(/HttpOnly/i)).toBeNull();
    expect(screen.queryByText(/Ghi nhớ phiên/i)).toBeNull();
    expect(screen.queryByText(/Tài khoản Demo/i)).toBeNull();
  });

  it("chặn ROLE_CUSTOMER và hiển thị inline Alert lỗi ngay trong form", async () => {
    vi.mocked(AuthService.login).mockResolvedValueOnce({
      data: { accessToken: "tok-cust", role: "ROLE_CUSTOMER" },
    } as never);

    renderLogin();

    fireEvent.change(screen.getByPlaceholderText("name@hotelbooking.local"), {
      target: { value: "customer@hotelbooking.local" },
    });
    fireEvent.change(screen.getByPlaceholderText("Nhập mật khẩu tài khoản"), {
      target: { value: "Demo@123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập vào cổng quản trị/i }));

    await waitFor(() => {
      expect(screen.getByText(/Tài khoản khách hàng không có quyền truy cập/i)).toBeTruthy();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("tự động điều hướng tài khoản chỉ có quyền Lễ tân sang /reception", async () => {
    vi.mocked(AuthService.login).mockResolvedValueOnce({
      data: { accessToken: "tok-staff", role: "ROLE_HOST" },
    } as never);
    vi.mocked(AccommodationService.getMyAccommodations).mockResolvedValueOnce({
      data: [{ accommodationId: 1, accommodationName: "Furama", role: "ROLE_RECEPTIONIST" }],
    } as never);

    renderLogin();

    fireEvent.change(screen.getByPlaceholderText("name@hotelbooking.local"), {
      target: { value: "staff.danang@hotelbooking.local" },
    });
    fireEvent.change(screen.getByPlaceholderText("Nhập mật khẩu tài khoản"), {
      target: { value: "Demo@123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Đăng nhập vào cổng quản trị/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/reception", { replace: true });
    });
  });

  it("chuyển trực tiếp nội dung card sang Khôi phục mật khẩu (không popup) và gửi mã thành công", async () => {
    vi.mocked(AuthService.sendOtp).mockResolvedValueOnce({ data: true } as never);

    renderLogin();
    fireEvent.click(screen.getByRole("button", { name: /Quên mật khẩu\?/i }));

    await waitFor(() => {
      expect(screen.getByText("Khôi phục mật khẩu")).toBeTruthy();
    });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.change(screen.getByPlaceholderText("name@hotelbooking.local"), {
      target: { value: "manager.danang@hotelbooking.local" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Gửi mã xác thực/i }));

    await waitFor(() => {
      expect(AuthService.sendOtp).toHaveBeenCalledWith("manager.danang@hotelbooking.local");
      expect(screen.getByPlaceholderText("Nhập 6 chữ số xác thực")).toBeTruthy();
    });
  });
});
