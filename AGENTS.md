# AGENTS.md — Hướng dẫn Vận hành AI Agents & Phối hợp Skill (`hotel-booking-fe`)

> Tài liệu này là **quy chuẩn làm việc bắt buộc** cho mọi AI Agent (Antigravity, Claude Code, Codex, Cursor, Gemini CLI) khi thiết kế, tái cấu trúc, sửa lỗi hoặc xây dựng tính năng mới trên **VnTravel Hotel Booking — Web Management Portal (`hotel-booking-fe`)**.

---

## 1. Bối cảnh Sản phẩm & Kiến trúc Mục tiêu (Product & Stack Context)

- **Vai trò hệ thống:** Cổng Quản trị Web đa vai trò (**Operate Mode** — công cụ vận hành nội bộ, không phải trang đặt phòng cho khách lẻ).
- **3 Không gian làm việc & Phân quyền (RBAC):**
  1. **`ROLE_ADMIN` (`/admin/*`):** Duyệt/khóa Cơ sở lưu trú, quản lý User/Host, gán Host đa cơ sở, Voucher toàn sàn (`PLATFORM`), đối soát Hoàn tiền (`REFUND_PENDING` / Late Webhook), kiểm duyệt Review, tra cứu Immutable Audit Logs, Analytics toàn sàn.
  2. **`ROLE_HOST` + `ROLE_MANAGER` (`/manager/*`):** KPI Dashboard (doanh thu ngày/tháng, khách đang ở, check-in hôm nay, tỷ lệ hủy), CRUD Cơ sở lưu trú (Leaflet map), Loại phòng & Phòng vật lý, quản lý Lễ tân (`RECEPTIONIST`), Voucher cơ sở (`ACCOMMODATION`), xem Review & Hoàn tiền của cơ sở.
  3. **`ROLE_HOST` + `ROLE_RECEPTIONIST` (`/reception/*`):** Bảng điều phối vận hành trong ngày — xem lịch Check-in/Check-out, quét/nhập mã QR Check-in (`POST /api/v1/bookings/check-in-by-qr`), thao tác Check-in, Check-out, đánh dấu `NO_SHOW`. **Tuyệt đối ẩn/chặn** doanh thu, đổi giá, sửa thông tin KS, nhân sự và voucher.
- **Ngăn xếp Công nghệ v2.0 (Target Stack):**
  - **Core:** React `19.x`, TypeScript (`strict: true`, `strictNullChecks: true`, `forceConsistentCasingInFileNames: true`), Vite `8.x`.
  - **UI & Styling:** Ant Design `6.x` (`ConfigProvider` + `App.useApp()`) + Tailwind CSS `4.x` (`@theme` trong `src/index.css`) + `@ant-design/charts` + `leaflet` / `react-leaflet`.
  - **Data, Auth & Forms:** TanStack Query v5 (`useQuery`/`useMutation`), Axios (`withCredentials: true` + `HttpOnly` Cookie Refresh Queue + Access Token in-memory), React Hook Form + Zod.
  - **Testing & Quality:** Vitest + React Testing Library + Playwright E2E + ESLint + Prettier.
- **Hợp đồng Backend v2.0 bắt buộc:**
  - Mọi endpoint dùng prefix `/api/v1/...`, phân trang `PagedResponse<T>` (`page` **0-based**, truyền `total: data.totalElements` vào AntD `<Table>` — **không** truyền `totalPages`).
  - Media dùng **MinIO** qua `POST /api/v1/files/upload` (`objectKey` + full `url`); giữ nguyên `objectKey` cũ khi không đổi ảnh; luôn gọi `URL.revokeObjectURL()` cho preview local.
  - Tiền tệ tính bằng VNĐ (`BigDecimal` từ BE), giảm giá loại phòng là `discountPercent` (`0–100%`).

---

## 2. Hệ sinh thái Skill đã cài & Cách Phối hợp Tối ưu

Dự án đã cài đặt 2 UI/UX skill tại `.agents/skills/`:
1. **`ui-ux-pro-max`** (`.agents/skills/ui-ux-pro-max/`) — *Design Intelligence & UX Rule Engine* (80 styles, 194 palettes, 141 UX guidelines, 25 chart types, 23 stacks).
2. **`impeccable`** (`.agents/skills/impeccable/`) — *Design Director Workflow & Quality Gate* (context loader, `craft-floor` bans, `audit`, `polish`, `harden`, `critique`, `clarify`, `adapt`).

### Nguyên tắc phân vai (Tránh xung đột giữa 2 skill)
- **`DESIGN.md` là Nguồn Chân lý Thiết kế Duy nhất (Single Source of Truth).** Không bao giờ chạy `ui-ux-pro-max --design-system` để tự ý đổi bảng màu hay phong cách đã chốt trong `DESIGN.md`.
- **`ui-ux-pro-max` đóng vai trò "Chuyên gia Tra cứu UX & Stack":** Dùng khi cần tìm pattern UX cụ thể (accessibility, form validation, table overflow, chart accessibility, responsive breakpoints, keyboard nav).
- **`impeccable` đóng vai trò "Giám đốc Thiết kế & Cổng Kiểm duyệt (QA Gate)":** Dùng để nạp ngữ cảnh dự án (`context`), kiểm soát sàn chất lượng (`craft-floor.md`), và rà soát hoàn thiện trước khi chốt code (`audit`, `harden`, `polish`, `critique`).

---

## 3. Quy trình Làm việc 4 Bước cho Mọi Tác vụ UI/FE

### Bước 1: Tra cứu Tri thức UX (`ui-ux-pro-max`) — *Khi thiết kế màn mới hoặc xử lý bug UX*
Chạy script tra cứu theo **đúng 1 ý định chính** (2–5 từ khóa + `--domain` hoặc `--stack`):

```powershell
# Tra cứu quy tắc UX theo ngữ cảnh cụ thể
python .agents/skills/ui-ux-pro-max/scripts/search.py "data table pagination filter" --domain ux
python .agents/skills/ui-ux-pro-max/scripts/search.py "error summary form validation" --domain ux
python .agents/skills/ui-ux-pro-max/scripts/search.py "revenue dashboard kpi chart" --domain chart
python .agents/skills/ui-ux-pro-max/scripts/search.py "antd modal drawer responsive" --stack react
```

### Bước 2: Nạp Ngữ cảnh & Sàn Chất lượng (`impeccable`) — *Bắt buộc trước khi sửa UI*
1. Chạy 1 lần đầu phiên để nạp `DESIGN.md` và ngữ cảnh bề mặt:
   ```powershell
   .\.agents\skills\impeccable\scripts\impeccable.cmd context --target src/pages/
   ```
   *(Nếu launcher không chạy được, đọc trực tiếp `DESIGN.md` và không lặp lại lệnh lỗi).*
2. Đọc `.agents/skills/impeccable/reference/craft-floor.md` ngay trước khi chỉnh sửa file UI.
3. Khóa chế độ bề mặt là **`Operate`** (xem `.agents/skills/impeccable/reference/operate.md`): ưu tiên **khả năng quét nhanh (scanability), mật độ dữ liệu hợp lý, tính nhất quán và an toàn thao tác** hơn là hiệu ứng trang trí.

### Bước 3: Triển khai Code theo `DESIGN.md` & Chuẩn Kỹ thuật
Tuân thủ đồng thời các ràng buộc cứng sau:
- **Ranh giới Ant Design v6 vs Tailwind v4:**
  - Dùng **Ant Design v6** cho Table, Form, Modal, Drawer, Select, DatePicker, Tag, Pagination, Alert, Feedback (`App.useApp()`). Dùng prop chuẩn v6 (`styles={{ body: ... }}`, `variant="outlined"` — **cấm** `bodyStyle`, `bordered` đã deprecated).
  - Dùng **Tailwind v4** cho bố cục (`flex`, `grid`, `gap-*`, `p-*`), card KPI tùy biến và responsive utilities.
  - **Cấm tuyệt đối** hardcode mã hex trong component JSX/TSX; mọi màu sắc phải đi qua token trong `DESIGN.md` / `themeConfig.ts` / `@theme` CSS variables.
- **Số liệu & Trạng thái:**
  - Mọi giá tiền VNĐ, mã booking, số liệu KPI/bảng bắt buộc dùng `tabular-nums` (`font-variant-numeric: tabular-nums`) để thẳng cột.
  - Dùng đúng bảng ánh xạ **7 trạng thái Booking** và **5 trạng thái Payment/Refund** trong `DESIGN.md`.
  - Mọi bảng danh mục quản trị phải sử dụng component **`RowActionMenu`** (`MenuOutlined` 3 gạch, `trigger={['hover', 'click']}`) phân tách rõ **Lớp 1: Tạm khóa / Đổi trạng thái (`status`/`approvalStatus`)** và **Lớp 2: Xóa mềm / Khôi phục (`isDeleted` + `/restore`)**, xác nhận qua `App.useApp().modal.confirm` (kèm Modal nhập lý do bắt buộc khi Từ chối/Tạm đình chỉ cơ sở lưu trú).
- **An toàn & Vệ sinh mã nguồn:**
  - Bắt buộc null-guard (`?.`, `??`), trạng thái Empty/Error tách biệt, loading button chống double-click khi gọi mutation.
  - Tuyệt đối đúng hoa/thường tên file trong import (Linux/Docker case-sensitive). Không để lại `console.log`, unused imports hay link ảnh hotlink ngoài.

### Bước 4: Nghiệm thu Chất lượng (`impeccable` Gates + Build Checks)
Trước khi đánh dấu task hoàn thành:
1. **Rà soát bằng `impeccable`:**
   - **Mọi PR/Task UI:** Chạy rà soát theo checklist **`polish`** (spacing, alignment, contrast, trạng thái hover/focus) và **`harden`** (loading, empty state, error state `ErrorResponse`, edge-case tên dài/số lớn, i18n/việt hóa nhất quán).
   - **Thay đổi lớn (Dashboard/Portal mới):** Chạy thêm **`critique`** và **`audit`** (accessibility contrast >= 4.5:1, keyboard nav, responsive 1440px / 1024px / 375px).
2. **Kiểm tra Build & Test bắt buộc:**
   ```powershell
   npx tsc --noEmit
   npm run lint
   npm run test
   npm run build
   ```
   *(Phải pass 100% không lỗi trước khi commit/push).*

---

## 4. Bảng Tra nhanh Lệnh `impeccable` hay dùng cho Portal này

| Khi bạn cần... | Dùng lệnh / tham chiếu | Mục đích thực tế trên `hotel-booking-fe` |
| :--- | :--- | :--- |
| Lên cấu trúc màn mới (VD: `/reception`, Audit Logs) | `shape` + `ui-ux-pro-max --domain ux` | Chốt layout, luồng thao tác, phân cấp thông tin trước khi code |
| Kiểm tra lỗi logic UI, empty/error/overflow | `harden` | Bắt lỗi `listHotel` rỗng, API `403`/`409`/`429`, tên KS quá dài |
| Rà soát độ mượt & chỉn chu trước khi merge | `polish` | Căn chỉnh padding, badge trạng thái, bảng biểu, nút hành động |
| Kiểm tra A11y & hiệu năng render | `audit` | Contrast nút/tag, aria-label icon button, CLS bảng & chart |
| Cải thiện câu chữ thông báo lỗi & modal xác nhận | `clarify` | Chuẩn hóa thông báo hủy phòng hoàn tiền 100%/50%/0%, lỗi 409 |
| Tối ưu giao diện trên tablet/mobile | `adapt` | Chuyển Modal rộng thành Drawer/fullscreen responsive cho quầy lễ tân |
