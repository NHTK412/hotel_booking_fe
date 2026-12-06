import { describe, expect, it } from "vitest";
import {
  loginSchema,
  roomTypeSchema,
  staffSchema,
  voucherSchema,
} from "../schemas/validationSchemas";

describe("Zod Validation Schemas synchronized with Backend v2.0 (HBV2-35)", () => {
  it("validates login email & password constraints", () => {
    expect(loginSchema.safeParse({ email: "admin@hotel.com", password: "Password123" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "not-an-email", password: "123" }).success).toBe(false);
  });

  it("validates roomTypeSchema price > 0 and discountPercent 0-100", () => {
    const valid = roomTypeSchema.safeParse({
      name: "Deluxe Ocean",
      price: 1200000,
      discountPercent: 15,
      capacity: 2,
      bedroom: 1,
      image: "hotel-accommodations/deluxe.jpg",
    });
    expect(valid.success).toBe(true);

    const invalidDiscount = roomTypeSchema.safeParse({
      name: "Deluxe Ocean",
      price: 1200000,
      discountPercent: 120,
      capacity: 2,
      bedroom: 1,
      image: "hotel-accommodations/deluxe.jpg",
    });
    expect(invalidDiscount.success).toBe(false);

    const invalidPrice = roomTypeSchema.safeParse({
      name: "Deluxe Ocean",
      price: 0,
      discountPercent: 10,
      capacity: 2,
      bedroom: 1,
      image: "hotel-accommodations/deluxe.jpg",
    });
    expect(invalidPrice.success).toBe(false);
  });

  it("validates Vietnamese phone format in staffSchema", () => {
    expect(
      staffSchema.safeParse({
        name: "Nguyễn Văn A",
        email: "staff@hotel.com",
        phone: "0901234567",
        role: "ROLE_RECEPTIONIST",
      }).success
    ).toBe(true);

    expect(
      staffSchema.safeParse({
        name: "Nguyễn Văn A",
        email: "staff@hotel.com",
        phone: "12345",
        role: "ROLE_RECEPTIONIST",
      }).success
    ).toBe(false);
  });

  it("validates voucherSchema date ordering and percentage cap <= 100", () => {
    expect(
      voucherSchema.safeParse({
        code: "SUMMER2026",
        scope: "PLATFORM",
        discountType: "PERCENTAGE",
        discountValue: 20,
        minOrderValue: 500000,
        totalQuota: 100,
        maxUsagePerUser: 1,
        startAt: "2026-12-01T00:00:00Z",
        endAt: "2026-12-31T23:59:59Z",
      }).success
    ).toBe(true);

    expect(
      voucherSchema.safeParse({
        code: "BADDATE",
        scope: "PLATFORM",
        discountType: "PERCENTAGE",
        discountValue: 150,
        minOrderValue: 0,
        totalQuota: 10,
        maxUsagePerUser: 1,
        startAt: "2026-12-31T00:00:00Z",
        endAt: "2026-12-01T00:00:00Z",
      }).success
    ).toBe(false);
  });
});
