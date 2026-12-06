import { describe, expect, it, beforeEach } from "vitest";
import {
  clearAuthData,
  getAccessToken,
  getOrCreateDeviceId,
  setAccessToken,
} from "../config/AxiosConfig";
import { extractErrorMessage } from "../types/api";

describe("Axios Auth Token Lifecycle & ErrorResponse Parser (HBV2-35)", () => {
  beforeEach(() => {
    clearAuthData();
    localStorage.clear();
  });

  it("stores access token in-memory only and clears cleanly on logout", () => {
    setAccessToken("jwt-token-abc");
    expect(getAccessToken()).toBe("jwt-token-abc");
    expect(localStorage.getItem("accessToken")).toBeNull();

    clearAuthData();
    expect(getAccessToken()).toBeNull();
  });

  it("generates stable web device id in localStorage", () => {
    const first = getOrCreateDeviceId();
    const second = getOrCreateDeviceId();
    expect(first).toBeTruthy();
    expect(first.startsWith("web-")).toBe(true);
    expect(second).toBe(first);
  });

  it("extracts message from standardized v2.0 ErrorResponse", () => {
    expect(
      extractErrorMessage({ status: 409, errorCode: "VOUCHER_EXHAUSTED", message: "Mã voucher đã hết lượt." })
    ).toBe("Mã voucher đã hết lượt.");
    expect(extractErrorMessage(null, "Fallback")).toBe("Fallback");
  });
});
