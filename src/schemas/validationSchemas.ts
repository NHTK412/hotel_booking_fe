import { z } from "zod";

const VN_PHONE_REGEX = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập email")
    .email("Email không đúng định dạng"),
  password: z
    .string()
    .min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const forgotPasswordEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập email tài khoản")
    .email("Email không đúng định dạng"),
});

export const resetPasswordOtpSchema = z
  .object({
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Mã OTP phải gồm đúng 6 chữ số"),
    newPassword: z
      .string()
      .min(8, "Mật khẩu mới phải có từ 8 ký tự trở lên")
      .max(128, "Mật khẩu mới tối đa 128 ký tự")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
        "Mật khẩu mới phải gồm chữ hoa, chữ thường và chữ số"
      ),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

export const roomTypeSchema = z.object({
  name: z.string().trim().min(2, "Tên loại phòng phải có ít nhất 2 ký tự"),
  price: z.coerce.number().positive("Giá phòng phải lớn hơn 0"),
  discountPercent: z.coerce
    .number()
    .min(0, "Phần trăm giảm giá từ 0% đến 100%")
    .max(100, "Phần trăm giảm giá không được vượt quá 100%")
    .default(0),
  capacity: z.coerce.number().int().positive("Sức chứa tối thiểu là 1 người"),
  bedroom: z.coerce.number().int().positive("Số phòng ngủ tối thiểu là 1"),
  description: z.string().trim().optional(),
  image: z.string().trim().min(1, "Vui lòng tải lên ảnh đại diện cho loại phòng"),
});

export type RoomTypeFormValues = z.infer<typeof roomTypeSchema>;

export const accommodationSchema = z.object({
  accommodationName: z.string().trim().min(2, "Tên cơ sở lưu trú phải có ít nhất 2 ký tự"),
  address: z.string().trim().min(5, "Địa chỉ phải có ít nhất 5 ký tự"),
  district: z.string().trim().min(1, "Vui lòng chọn quận/huyện"),
  city: z.string().trim().min(1, "Vui lòng chọn tỉnh/thành phố"),
  type: z.enum(["HOTEL", "RESORT", "HOMESTAY", "VILLA", "APARTMENT"]),
  locationId: z.coerce.number().int().positive("Vui lòng chọn khu vực"),
  description: z.string().trim().optional(),
  image: z.string().trim().min(1, "Vui lòng tải lên ảnh đại diện cơ sở"),
});

export type AccommodationFormValues = z.infer<typeof accommodationSchema>;

export const staffSchema = z.object({
  name: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  email: z.string().trim().email("Email không đúng định dạng"),
  phone: z.string().trim().regex(VN_PHONE_REGEX, "Số điện thoại Việt Nam không hợp lệ"),
  role: z.enum(["ROLE_MANAGER", "ROLE_RECEPTIONIST"]),
});

export type StaffFormValues = z.infer<typeof staffSchema>;

export const voucherSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, "Mã voucher tối thiểu 3 ký tự")
      .max(50, "Mã voucher tối đa 50 ký tự"),
    scope: z.enum(["PLATFORM", "ACCOMMODATION"]),
    accommodationId: z.coerce.number().int().positive().nullable().optional(),
    discountType: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
    discountValue: z.coerce.number().positive("Giá trị giảm phải lớn hơn 0"),
    maxDiscountAmount: z.coerce.number().positive().nullable().optional(),
    minOrderValue: z.coerce.number().min(0, "Đơn tối thiểu không được âm").default(0),
    totalQuota: z.coerce.number().int().positive("Tổng lượt sử dụng phải lớn hơn 0"),
    maxUsagePerUser: z.coerce.number().int().positive("Lượt tối đa mỗi khách phải >= 1").default(1),
    startAt: z.string().min(1, "Vui lòng chọn ngày bắt đầu"),
    endAt: z.string().min(1, "Vui lòng chọn ngày kết thúc"),
  })
  .refine((data) => new Date(data.endAt).getTime() > new Date(data.startAt).getTime(), {
    message: "Thời gian kết thúc phải sau thời gian bắt đầu",
    path: ["endAt"],
  })
  .refine(
    (data) => data.discountType !== "PERCENTAGE" || data.discountValue <= 100,
    {
      message: "Mức giảm phần trăm không được vượt quá 100%",
      path: ["discountValue"],
    }
  );

export type VoucherFormValues = z.infer<typeof voucherSchema>;
