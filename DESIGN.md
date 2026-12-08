# DESIGN.md — Hệ thống Thiết kế Web Management Portal (`hotel-booking-fe` v2.0)

> **Chế độ bề mặt (Impeccable Surface Mode):** `Operate` (Light-only)  
> **Đối tượng sử dụng:** `ADMIN` (Quản trị sàn), `HOST / MANAGER` (Chủ & Quản lý cơ sở), `RECEPTIONIST` (Lễ tân quầy)  
> **Triết lý cốt lõi:** *Tin cậy, rõ ràng ở mật độ dữ liệu cao, thao tác chính xác không nhầm lẫn (Zero-Ambiguity Hospitality Operations).*

---

## 1. Visual Direction & Nguyên tắc Thiết kế

Hệ thống kế thừa và nâng cấp bảng màu **Trust Blue + Slate + Amber** từ `themeConfig.js` v1.0 lên chuẩn **Production Operate UI**:
- **Light-only (`Operate` Mode):** Nền chính Slate nhạt (`#f8fafc`) tạo độ tách lớp rõ ràng với các thẻ dữ liệu trắng (`#ffffff`) và viền mảnh (`#e2e8f0`), giúp nhân viên vận hành làm việc liên tục nhiều giờ không mỏi mắt và đọc nhanh bảng booking/tài chính.
- **Số liệu thẳng hàng (`tabular-nums`):** Mọi đơn giá VNĐ, phần trăm giảm giá, mã đơn, số đêm và KPI phải căn phải và bật `font-variant-numeric: tabular-nums`.
- **Phân biệt hành động phá hủy / tài chính:** Mọi thao tác chuyển trạng thái không thể đảo ngược (`Hủy đơn`, `NO_SHOW`, `Khóa cơ sở`, `Phê duyệt hoàn tiền`) bắt buộc có hộp thoại xác nhận rõ tác động (kèm tỷ lệ hoàn tiền hoặc lý do bắt buộc).
- **Quy chuẩn Cột Thao Tác 3 Gạch (`RowActionMenu`) & 2 Lớp Trạng Thái cho Mọi Bảng Quản Trị:**
  - Mọi bảng danh mục quản trị (Cơ sở lưu trú, Tài khoản/Host, Nhân sự cơ sở, Hạng phòng, Phòng vật lý, Voucher) **bắt buộc** gom toàn bộ thao tác hàng vào component dùng chung **`RowActionMenu`** (`src/components/common/RowActionMenu.tsx`) với nút **3 gạch (`MenuOutlined`)**, kích hoạt khi **di chuột hoặc nhấn (`trigger={['hover', 'click']}`)** — **không** dàn nhiều nút icon rời gây chật cột.
  - Cấu trúc menu trong `RowActionMenu` phân 3 nhóm rõ ràng bằng đường kẻ (`divider`):
    1. **Nhóm Xem / Chỉnh sửa:** Xem chi tiết, Chỉnh sửa thông tin/giá.
    2. **Nhóm Trạng thái vận hành (Lớp 1 — Tạm ngưng ngắn hạn, vẫn giữ ở bảng chính):** *Tạm ngưng / Bảo trì / Tạm đình chỉ* (`ACTIVE` ↔ `INACTIVE` hoặc `approvalStatus` — bắt buộc Modal nhập lý do khi Từ chối/Tạm đình chỉ cơ sở).
    3. *(Đường kẻ phân cách)* **Nhóm Lưu trữ / Ngừng sử dụng (Lớp 2 — cất khỏi bảng chính, bảo toàn dữ liệu lịch sử):** Dùng ngôn ngữ nghiệp vụ thuần Việt thay cho từ kỹ thuật *"Xóa mềm"* / *"Thùng rác"* (*Lưu trữ cơ sở*, *Lưu trữ tài khoản*, *Cho nghỉ việc*, *Lưu trữ loại phòng / phòng*, *Lưu trữ voucher*). Mọi màn có lưu trữ **bắt buộc** dùng thanh chuyển đổi Tab thống nhất **`ArchiveViewTabs`** (`src/components/common/ArchiveViewTabs.tsx`) với 2 tab *"Đang quản lý"* | *"Đã lưu trữ"* (không dùng Switch hay Select rời) kèm nút *Khôi phục* có `Modal.confirm`. Tuyệt đối không xóa cứng dữ liệu nghiệp vụ.

---

## 2. Color System & Semantic Tokens

> **Quy tắc cứng:** Không dùng mã hex thô trong component. Mọi màu sắc phải tham chiếu qua CSS variables (`@theme` trong `src/index.css`) hoặc `palette` trong `src/config/themeConfig.ts`.

### 2.1 Brand & Neutral Palette
| Token | CSS Variable | Hex | Vai trò sử dụng |
| :--- | :--- | :--- | :--- |
| **Primary Main** | `--color-primary-600` | `#1e40af` | Nút hành động chính (CTA), mục menu đang chọn, link chủ đạo |
| **Primary Hover / Active** | `--color-primary-700` / `800` | `#1d4ed8` / `#1e3a8a` | Trạng thái hover/active của nút chính |
| **Primary Soft Bg** | `--color-primary-50` | `#eff6ff` | Nền item menu active, highlight nhẹ |
| **Accent Main** | `--color-accent-500` | `#f59e0b` | Điểm nhấn sao đánh giá, badge nổi bật, cảnh báo nhẹ |
| **Layout Canvas** | `--color-surface-layout` | `#f8fafc` | Nền tổng thể vùng nội dung dashboard |
| **Card / Surface** | `--color-surface-card` | `#ffffff` | Nền Card, Table, Modal, Header, Sidebar |
| **Border Default / Soft** | `--color-surface-border` / `100` | `#e2e8f0` / `#f1f5f9` | Đường viền bảng, phân cách card |
| **Text Primary** | `--color-neutral-900` | `#0f172a` | Tiêu đề chính, số liệu KPI quan trọng |
| **Text Body / Secondary** | `--color-neutral-700` / `600` | `#334155` / `#475569` | Nội dung bảng, mô tả phụ, nhãn form |
| **Text Muted** | `--color-neutral-400` | `#94a3b8` | Placeholder, text disabled, metadata phụ |

### 2.2 Semantic Status Tokens (Chung)
- **Success:** Main `#10b981` · Bg `#ecfdf5` · Border `#a7f3d0`
- **Warning:** Main `#f59e0b` · Bg `#fffbeb` · Border `#fde68a`
- **Error / Danger:** Main `#ef4444` · Bg `#fef2f2` · Border `#fecaca`
- **Info:** Main `#0ea5e9` · Bg `#f0f9ff` · Border `#bae6fd`

### 2.3 Ma trận Trạng thái Nghiệp vụ v2.0 (Bắt buộc đồng bộ BE ↔ FE)

#### A. Booking State Machine (7 trạng thái — thay thế `PENDING` cũ)
| Enum (`BookingStatusEnum`) | Nhãn Tiếng Việt | Màu chữ / Icon | Nền (`bg`) | Viền (`border`) |
| :--- | :--- | :--- | :--- | :--- |
| `WAITING_FOR_PAYMENT` | Chờ thanh toán | `#7c3aed` | `#f5f3ff` | `#ddd6fe` |
| `CONFIRMED` | Đã xác nhận | `#d97706` | `#fffbeb` | `#fde68a` |
| `CHECKED_IN` | Đang lưu trú | `#0284c7` | `#f0f9ff` | `#bae6fd` |
| `CHECKED_OUT` | Đã trả phòng | `#059669` | `#ecfdf5` | `#a7f3d0` |
| `EXPIRED` | Hết hạn giữ phòng | `#64748b` | `#f1f5f9` | `#cbd5e1` |
| `CANCELED` | Đã hủy | `#dc2626` | `#fef2f2` | `#fecaca` |
| `NO_SHOW` | Khách không đến | `#b91c1c` | `#fff1f2` | `#fecdd3` |

#### B. Payment & Refund State Machine (5 trạng thái)
| Enum (`PaymentStatusEnum`) | Nhãn Tiếng Việt | Màu chữ | Nền (`bg`) |
| :--- | :--- | :--- | :--- |
| `PENDING` | Đang chờ xử lý | `#d97706` | `#fffbeb` |
| `SUCCESS` | Thanh toán thành công | `#059669` | `#ecfdf5` |
| `FAILED` | Thanh toán thất bại | `#dc2626` | `#fef2f2` |
| `REFUND_PENDING` | Chờ hoàn tiền *(ưu tiên xử lý)* | `#c2410c` | `#fff7ed` |
| `REFUNDED` | Đã hoàn tiền | `#0f766e` | `#f0fdfa` |

#### C. Physical Room Status
| Enum | Nhãn Tiếng Việt | Màu chữ | Nền (`bg`) |
| :--- | :--- | :--- | :--- |
| `ACTIVE` | Sẵn sàng hoạt động | `#059669` | `#ecfdf5` |
| `INACTIVE` | Ngưng / Bảo trì | `#64748b` | `#f1f5f9` |

---

## 3. Typography & Số liệu

- **Font chính (UI & Headings):** `'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Font số liệu / Mã định danh:** `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace` (hoặc bật class `.tabular-nums` trên font chính cho giá tiền, bảng dữ liệu).
- **Thang kích thước (Type Scale):**
  - **Page Title (H1):** `24px` (`1.5rem`), `font-weight: 700`, `line-height: 1.3`, màu `#0f172a`.
  - **Section / Card Title (H2/H3):** `16px–18px`, `font-weight: 600`, `line-height: 1.4`.
  - **KPI Metric Number:** `28px–32px`, `font-weight: 700`, `tabular-nums`, `line-height: 1.2`.
  - **Body / Table Cell:** `14px`, `font-weight: 400`, `line-height: 1.5` (tối thiểu `12px` cho caption/badge — cấm text < `12px`).
- **Định dạng dữ liệu chuẩn Việt Nam:**
  - Tiền tệ: `1.250.000 ₫` (không có số thập phân lẻ nếu là VNĐ chẵn, căn phải trong bảng).
  - Ngày / Giờ: `DD/MM/YYYY` và `HH:mm` theo `Asia/Ho_Chi_Minh` (Check-in chuẩn `14:00`, Check-out chuẩn `12:00`).

---

## 4. Layout, Spacing & 3 Role Workspaces

### 4.1 Cấu trúc Khung ứng dụng (App Shell)
- **Sidebar cố định bên trái** (`240px` mở rộng / `80px` thu gọn trên tablet, chuyển thành `Drawer` trên `< 768px`), logo & badge vai trò ở đầu sidebar.
- **Top Header (`64px`):** Bộ chọn Cơ sở lưu trú hiện tại (đối với `MANAGER` / `RECEPTIONIST`), chuông Thông báo (nếu có), Avatar + Tên + Vai trò + Nút Đăng xuất thật (`POST /api/v1/auth/logout`).
- **Vùng nội dung chính:** `padding: 24px` (desktop) / `16px` (mobile), `max-width: 1440px`, khoảng cách giữa các block/card `16px–24px` (bội số `4px`/`8px`).
- **Bo góc & Đổ bóng:** Card `12px`, Button/Input `6px–8px`, Tag `4px`; ưu tiên viền `#e2e8f0` + shadow rất nhẹ (`0 1px 2px rgba(15, 23, 42, 0.04)`), không lạm dụng đổ bóng nặng.

### 4.2 Đặc thù Giao diện theo 3 Vai trò
1. **Admin Portal (`/admin/*`):**
   - Nhấn mạnh tính **kiểm soát & đối soát**: bộ lọc trạng thái rõ ràng (`PENDING_APPROVAL`, `ACTIVE`, `LOCKED`, `DELETED`), badge cảnh báo đỏ cho danh sách `REFUND_PENDING` (nhất là **Late Webhook**), bảng Audit Log hiển thị `traceId`, `actorRole`, diff `before_state` ↔ `after_state`.
2. **Host / Manager Portal (`/manager/*`):**
   - **KPI Dashboard** đầu trang: 4 thẻ KPI (Doanh thu tháng, Đơn đặt hôm nay, Khách đang lưu trú, Tỷ lệ hủy) + biểu đồ doanh thu 12 tháng có bộ lọc Năm & Khách sạn.
   - Quản lý Loại phòng & Phòng: form RHF+Zod rõ đơn vị **`discountPercent` (%)** (0–100%), preview ảnh MinIO tỷ lệ `16:9` / `4:3` có placeholder khi lỗi tải ảnh.
3. **Receptionist Portal (`/reception/*`):**
   - Tối ưu **tốc độ thao tác tại quầy**: thanh tìm kiếm nhanh theo Mã đơn / SĐT / Tên khách, 3 tab rõ ràng (`Sắp Check-in hôm nay`, `Đang lưu trú`, `Sắp Check-out hôm nay`), nút nổi bật **Quét / Nhập mã QR Check-in**, nút hành động trực diện (`Check-in`, `Check-out`, `No-show`).

---

## 5. Ranh giới Ant Design v6 & Tailwind CSS v4

| Thành phần | Công nghệ sử dụng | Quy ước bắt buộc |
| :--- | :--- | :--- |
| **Table, Pagination, Form, Input, Select, DatePicker, Modal, Drawer, Tag, Tabs, Tooltip** | **Ant Design v6** | Cấu hình tập trung qua `antdTheme` trong `ConfigProvider`. Luôn dùng `App.useApp()` cho `message` / `notification` / `modal`. Dùng `styles.body` và `variant` (không dùng prop cũ `bodyStyle`, `bordered`). |
| **Layout Grid, Flex, Spacing, Custom KPI Card, Wrapper, Responsive Hide/Show** | **Tailwind CSS v4** | Dùng class utility kết hợp `@theme` tokens trong `src/index.css`. Không viết CSS tùy biến trùng lặp với AntD. |
| **Biểu đồ (Charts)** | **`@ant-design/charts`** | Đồng bộ màu series với `palette` (`#1e40af`, `#10b981`, `#f59e0b`, `#ef4444`), luôn có legend, tooltip định dạng VNĐ và Empty state khi chưa có dữ liệu. |
| **Bản đồ (Maps)** | **`leaflet` + `react-leaflet`** | Luôn gắn kích thước container cố định (`min-h-[360px]`) tránh CLS, cập nhật marker mượt khi chọn địa điểm. |

---

## 6. Checklist Nghiệm thu Giao diện (Pre-Delivery UI Gate)

- [ ] **Độ tương phản & A11y:** Text đạt tối thiểu `4.5:1`; mọi nút chỉ có icon đều có `aria-label` + `<Tooltip>`; giữ nguyên focus ring bàn phím.
- [ ] **Kích thước chạm & Responsive:** Vùng bấm tối thiểu `36px–44px`; không có thanh cuộn ngang ở `1440px`, `1024px` và `375px`; Modal lớn tự co `width="min(92vw, 760px)"` hoặc chuyển sang `Drawer`.
- [ ] **4 Trạng thái Dữ liệu:** Mọi màn hình đều xử lý đủ `Loading` (Skeleton/Spin không treo vô hạn khi lỗi), `Empty` (Empty state rõ hành động tiếp theo), `Error` (đọc `ErrorResponse.message` + nút Thử lại), và `Success`.
- [ ] **Phân trang 0-based:** AntD `<Table pagination={{ current: data.page + 1, pageSize: data.size, total: data.totalElements }} />`, tự reset về trang 1 (`page = 0`) khi đổi khách sạn hoặc bộ lọc.
- [ ] **Media MinIO:** Ảnh hiển thị qua URL đầy đủ từ BE, có `alt` mô tả, `object-cover`, fallback sạch khi thiếu ảnh và không rò rỉ `URL.createObjectURL`.
