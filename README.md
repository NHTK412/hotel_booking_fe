# Hotel Booking — Cổng Quản Trị Web (Web Portal)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF.svg?logo=vite&logoColor=white)](https://vite.dev/)
[![Ant Design](https://img.shields.io/badge/Ant%20Design-6-0170FE.svg?logo=antdesign&logoColor=white)](https://ant.design/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4.svg?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TanStack Query](https://img.shields.io/badge/TanStack%20Query-v5-FF4154.svg?logo=reactquery&logoColor=white)](https://tanstack.com/query)
[![Playwright](https://img.shields.io/badge/Tests-Vitest%20%2B%20Playwright-2EAD33.svg?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Docker](https://img.shields.io/badge/Docker-Nginx-2496ED.svg?logo=docker&logoColor=white)](https://www.docker.com/)

Ứng dụng web phục vụ đội ngũ vận hành khách sạn trong hệ thống **Hotel Booking**, chia thành 3 không gian làm việc riêng biệt cho **Quản trị viên**, **Quản lý cơ sở** và **Nhân viên lễ tân**. Sau khi đăng nhập, hệ thống tự động điều hướng người dùng đến đúng cổng công việc tương ứng với vai trò của mình.

> Thuộc dự án [**Hotel Booking (Kho mã nguồn gốc)**](https://github.com/NHTK412/hotel-booking) · [Backend API](https://github.com/NHTK412/hotel-booking-be) · [Mobile App](https://github.com/NHTK412/hotel-booking-app)

---

## Mục Lục

- [3 Cổng Làm Việc Theo Vai Trò](#3-cổng-làm-việc-theo-vai-trò)
- [Luồng Điều Hướng Sau Khi Đăng Nhập](#luồng-điều-hướng-sau-khi-đăng-nhập)
- [Hướng Dẫn Chạy Ứng Dụng](#hướng-dẫn-chạy-ứng-dụng)
- [Kiểm Thử & Kiểm Tra Mã Nguồn](#kiểm-thử--kiểm-tra-mã-nguồn)
- [Các Bài Toán Kỹ Thuật Đã Giải Quyết](#các-bài-toán-kỹ-thuật-đã-giải-quyết)
- [Công Nghệ & Cấu Trúc Thư Mục](#công-nghệ--cấu-trúc-thư-mục)
- [Ảnh Chụp Màn Hình](#ảnh-chụp-màn-hình)
- [Giấy Phép](#giấy-phép)

---

## 3 Cổng Làm Việc Theo Vai Trò

### 1. Cổng Quản Trị Viên (`/admin`)
- Xem xét và phê duyệt (hoặc từ chối kèm lý do) hồ sơ khách sạn mới đăng ký.
- Quản lý tài khoản người dùng và kiểm duyệt các đánh giá công khai.
- Tạo và quản lý mã giảm giá toàn sàn kèm ngân sách trợ giá.
- Đối soát yêu cầu hoàn tiền, duyệt lệnh rút tiền từ ví của chủ khách sạn và cài đặt tỷ lệ hoa hồng.
- Tra cứu lịch sử thao tác quản trị (Audit Logs).

### 2. Cổng Quản Lý Cơ Sở (`/manager`)
- Xem biểu đồ doanh thu, số đơn và tỷ lệ lấp đầy phòng theo thời gian.
- Quản lý danh sách khách sạn, hạng phòng, từng phòng vật lý, chọn vị trí trên bản đồ **Leaflet** và tải ảnh phòng lên **MinIO**.
- Thêm và phân công tài khoản nhân viên lễ tân theo từng cơ sở.
- Theo dõi số dư **Ví cơ sở**, lịch sử giao dịch và gửi yêu cầu rút tiền.
- Tạo mã giảm giá riêng cho khách sạn và theo dõi đánh giá/phản hồi từ khách.

### 3. Cổng Lễ Tân (`/reception`)
- Theo dõi lịch khách sắp nhận phòng (Check-in) và trả phòng (Check-out) trong ngày.
- Quét **mã QR Check-in** từ ứng dụng di động của khách để xác nhận nhận phòng nhanh.
- Tạo đơn đặt phòng trực tiếp tại quầy cho khách vãng lai (**Walk-in**) và xử lý trường hợp khách không đến (**No-Show**).
- Xem phản hồi riêng tư do khách đang lưu trú gửi qua mã QR tại phòng.

---

## Luồng Điều Hướng Sau Khi Đăng Nhập

```mermaid
flowchart LR
    Login["Trang Đăng Nhập"] --> Check{"Kiểm tra vai trò\ntài khoản"}
    Check -->|Quản trị viên| Admin["/admin\nDuyệt KS · Hoàn tiền · Voucher sàn"]
    Check -->|Quản lý cơ sở| Manager["/manager\nDoanh thu · Phòng · Nhân sự · Ví"]
    Check -->|Lễ tân| Reception["/reception\nCheck-in QR · Walk-in · Lịch phòng"]
    Check -.->|Truy cập sai quyền| Denied["Trang thông báo\nkhông có quyền truy cập"]
```

---

## Hướng Dẫn Chạy Ứng Dụng

### Yêu cầu
- Đã cài **Node.js** và **npm** (hoặc **Docker** nếu chạy qua container).
- Máy chủ **Backend API** (`hotel-booking-be`) đang chạy tại `http://localhost:8080/api`.

### Cách 1: Chạy trực tiếp trên máy (phát triển)

```bash
# 1. Tải mã nguồn
git clone https://github.com/NHTK412/hotel_booking_fe.git
cd hotel_booking_fe

# 2. Cài đặt các gói phụ thuộc
npm install

# 3. Tạo file cấu hình từ file mẫu
cp .env.example .env

# 4. Chạy máy chủ phát triển (mở tại http://localhost:5173)
npm run dev
```

**Biến môi trường (`.env`):**
- `VITE_BACKEND_URL`: Địa chỉ API của Backend (mặc định `http://localhost:8080/api`).

> Nếu chạy toàn bộ hệ thống bằng Docker Compose từ [kho mã nguồn gốc](https://github.com/NHTK412/hotel-booking), cổng web được mở sẵn tại `http://localhost:3000`. Khi bật `MOCK_DATA=true` ở Backend, bạn có thể đăng nhập thử ngay bằng các tài khoản Admin, Quản lý và Lễ tân mẫu.

### Cách 2: Build và chạy bằng Docker (Nginx)

```bash
npm run build
docker build -t hotel-booking-fe .
docker run -p 3000:80 hotel-booking-fe
```

---

## Kiểm Thử & Kiểm Tra Mã Nguồn

```bash
# Kiểm tra lỗi kiểu dữ liệu TypeScript
npm run typecheck

# Chạy Unit & Component Test (Vitest + React Testing Library)
npm run test

# Chạy kiểm thử toàn luồng giao diện (Playwright E2E)
npm run test:e2e

# Kiểm tra quy chuẩn code & đóng gói bản build
npm run lint
npm run build
```

---

## Các Bài Toán Kỹ Thuật Đã Giải Quyết

| Bài toán | Cách xử lý |
| :--- | :--- |
| **Ngăn đánh cắp phiên đăng nhập qua trình duyệt (XSS)** | Access Token chỉ giữ trong bộ nhớ tạm (in-memory), không lưu vào `localStorage`; Refresh Token được đặt trong **HttpOnly Cookie**. |
| **Nhiều API cùng hết hạn token tại một thời điểm** | Cài đặt hàng đợi làm mới token trong **Axios Interceptor** để chỉ gọi làm mới đúng một lần rồi tự động gửi lại các yêu cầu đang chờ. |
| **Kiểm soát quyền truy cập giữa 3 cổng vận hành** | Bọc toàn bộ tuyến đường bằng **Route Guard** theo vai trò và đồng bộ trạng thái dữ liệu qua **TanStack Query**. |
| **Kiểm tra dữ liệu biểu mẫu nhất quán** | Kết hợp **React Hook Form** và **Zod** để kiểm tra dữ liệu đầu vào trước khi gửi lên máy chủ, đồng bộ quy chuẩn giao diện trong `DESIGN.md`. |

---

## Công Nghệ & Cấu Trúc Thư Mục

**Công nghệ sử dụng:** React, TypeScript, Vite, Ant Design, Tailwind CSS, TanStack Query, React Hook Form, Zod, Axios, React Router, Leaflet, Vitest, React Testing Library, Playwright, Docker (Nginx).

```text
hotel-booking-fe/
├── Dockerfile                # Đóng gói giao diện tĩnh chạy trên Nginx
├── nginx.conf                # Cấu hình điều hướng SPA và kiểm tra sức khỏe (/health)
├── DESIGN.md                 # Quy chuẩn màu sắc, bố cục và thành phần giao diện
├── e2e/                      # Các kịch bản kiểm thử tự động toàn luồng (Playwright)
├── .env.example              # Mẫu biến môi trường
└── src/
    ├── assets/               # Hình ảnh và tài nguyên tĩnh cục bộ
    ├── components/           # Các thành phần giao diện dùng chung
    ├── config/               # Cấu hình Axios (token in-memory & hàng đợi refresh)
    ├── context/              # Quản lý trạng thái đăng nhập và thông tin người dùng
    ├── hooks/                # Custom hooks và hooks gọi API
    ├── layouts/              # Khung giao diện riêng cho Admin, Manager, Receptionist
    ├── lib/                  # Hàm định dạng tiền tệ, ngày giờ và tiện ích chung
    ├── pages/
    │   ├── admin/            # Các màn hình của Quản trị viên
    │   ├── manager/          # Các màn hình của Quản lý cơ sở
    │   ├── reception/        # Các màn hình của Lễ tân
    │   └── public/           # Các trang công khai (phản hồi qua QR tại phòng)
    ├── routers/              # Khai báo đường dẫn và bảo vệ quyền truy cập
    ├── schemas/              # Bộ quy tắc kiểm tra dữ liệu biểu mẫu (Zod)
    ├── services/             # Các hàm giao tiếp với Backend API
    ├── types/                # Định nghĩa kiểu dữ liệu TypeScript
    └── __tests__/            # Kiểm thử đơn vị và giao diện (Vitest + RTL)
```

---

## Ảnh Chụp Màn Hình

| Cổng Quản Trị (Admin) | Cổng Quản Lý Cơ Sở (Manager) |
| :---: | :---: |
| ![Admin Portal](screenshots/admin-portal.png) | ![Manager Portal](screenshots/manager-portal.png) |

| Cổng Lễ Tân (Receptionist) | Trang Đăng Nhập |
| :---: | :---: |
| ![Receptionist Portal](screenshots/reception-portal.png) | ![Login Page](screenshots/login-page.png) |

---

## Giấy Phép

Dự án được phát hành theo giấy phép **MIT**. Xem chi tiết tại tệp [LICENSE](LICENSE).
