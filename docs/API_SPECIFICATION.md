# EduSpace — Đặc Tả API (`API_SPECIFICATION.md`)

## 1. Quy ước chung
- **Base path**: `/api/v1`
- **Định dạng**: JSON (`Content-Type: application/json`), UTF-8.
- **Cấu trúc phản hồi chuẩn**:
  - Thành công: `{ "success": true, "data": ..., "meta": { "page": 1, "limit": 20, "total": 100 } }`
  - Lỗi: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Mô tả tiếng Việt dễ hiểu", "details": [...] } }`
- **Mã trạng thái HTTP**: `200`, `201`, `400` (Validation), `401` (Chưa đăng nhập), `403` (Không đủ quyền RBAC), `404`, `409` (Trùng lặp), `429` (Rate limit), `500`.
- **Xác thực**: Cookie phiên HTTP-only `eduspace_session` (`SameSite=Lax`, `Secure` ở production) kiểm tra trực tiếp bảng `sessions` và tải `roles`/`permissions` ở phía server.

## 2. Nhóm API Giai đoạn 1–2 (Core, Auth, Branding, Landing CMS, Dashboard)

### Authentication (`/api/v1/auth`)
| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Đăng ký tài khoản (chọn vai trò khởi tạo: Teacher / Student / Parent), tự động tạo `Profile`, `CreditWallet` (20 credit Free), `Subscription` Free |
| `POST` | `/api/v1/auth/login` | Public | Đăng nhập email/mật khẩu (xác minh `scrypt`, tạo phiên DB, ghi `AuditLog`) |
| `POST` | `/api/v1/auth/logout` | Authenticated | Hủy phiên hiện tại và xóa cookie |
| `GET` | `/api/v1/auth/me` | Authenticated | Lấy thông tin người dùng, vai trò, quyền hạn, gói thành viên và số dư AI Credit |
| `POST` | `/api/v1/auth/forgot-password` | Public | Tạo token đặt lại mật khẩu có thời hạn 30 phút (gửi qua EmailAdapter) |
| `POST` | `/api/v1/auth/reset-password` | Public | Xác minh token và cập nhật mật khẩu mới, thu hồi các phiên cũ |

### Branding & Landing CMS (`/api/v1/public`, `/api/v1/admin/landing`)
| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/v1/public/branding` | Public | Lấy tên thương hiệu, logo, bảng màu, thông tin doanh nghiệp |
| `GET` | `/api/v1/public/landing` | Public | Lấy danh sách section Landing Page đang bật theo thứ tự + thống kê thực tế từ DB + các gói thành viên |
| `GET` | `/api/v1/public/search?q=...` | Public | Tìm kiếm thông minh đa loại (công cụ, học liệu, bài viết, trò chơi, STEAM, khóa học, sản phẩm) |
| `POST` | `/api/v1/public/newsletter` | Public | Đăng ký nhận bản tin (chống trùng lặp email) |
| `PATCH` | `/api/v1/admin/branding` | `branding:manage` | Cập nhật white-label branding (ghi `AuditLog`) |
| `GET` / `PATCH` | `/api/v1/admin/landing` | `landing:manage` | Lấy/cập nhật nội dung VI/EN, thứ tự `sortOrder`, bật/tắt `isVisible` của từng section |

### Dashboard & Profile (`/api/v1/dashboard`, `/api/v1/profile`)
| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| `GET` / `PUT` | `/api/v1/dashboard/layout` | Authenticated | Lấy và lưu bố cục widget kéo-thả / ẩn-hiện riêng theo user |
| `GET` | `/api/v1/dashboard/summary` | Authenticated | Trả số liệu thực tế: AI credit, dung lượng, gói thành viên, hoạt động gần đây |
| `PATCH` | `/api/v1/profile` | Authenticated | Cập nhật hồ sơ cá nhân, ngôn ngữ ưu tiên, giao diện Light/Dark |

### Admin & RBAC (`/api/v1/admin`)
| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/v1/admin/overview` | `admin:access` | 14 KPI thống kê thực tế từ DB theo bộ lọc thời gian |
| `GET` / `PATCH` | `/api/v1/admin/users` | `users:manage` | Danh sách người dùng (lọc/phân trang), gán vai trò, khóa/mở khóa tài khoản |
| `GET` | `/api/v1/admin/audit-logs` | `audit:read` | Tra cứu nhật ký hoạt động quản trị |

## 3. Nhóm API Giai đoạn 3–10 (Đã chuẩn hóa đường dẫn)
- `/api/v1/blog/*` — Quản lý bài viết, danh mục, bình luận, kiểm duyệt, phiên bản.
- `/api/v1/shop/*`, `/api/v1/cart/*`, `/api/v1/orders/*`, `/api/v1/payments/webhook/[provider]` — E-commerce & xác minh thanh toán server-side.
- `/api/v1/subscriptions/*`, `/api/v1/credits/*` — Gói thành viên & ví AI Credit.
- `/api/v1/ai/[toolSlug]` — Thực thi 25 công cụ AI qua Gemini Provider Abstraction (streaming NDJSON).
- `/api/v1/documents/*` — 19 công cụ xử lý tài liệu & tạo job nền.
- `/api/v1/resources/*`, `/api/v1/games/*`, `/api/v1/classrooms/*`, `/api/v1/steam/*`, `/api/v1/courses/*`, `/api/v1/creator/*`.
