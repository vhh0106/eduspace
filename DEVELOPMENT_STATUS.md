# EduSpace — Trạng Thái Phát Triển (`DEVELOPMENT_STATUS.md`)

> **Cập nhật lần cuối**: 2026-12-17  
> **Giai đoạn hiện tại**: Đã hoàn thành **Giai đoạn 1, 2, 3 & 4** + **Live Cloudflare Edge Preview tại `https://vhhedu.tech`**  
> **Domain mục tiêu**: `vhhedu.tech` (Cloudflare `vhhmmo@gmail.com`)  
> **Repository**: `https://github.com/vhh0106/eduspace`

## 1. Đã hoàn thành & kiểm thử
- **13 tài liệu kỹ thuật & triển khai**: 12 tài liệu thiết kế + `docs/DEPLOYMENT.md`.
- **Live Preview tại `https://vhhedu.tech`**: Cloudflare Worker (`eduspace-web`) + Cloudflare D1 (`eduspace-preview-db`) đang phục vụ HTTPS 200 OK.
- **CSDL PostgreSQL 16 + Prisma ORM**: 3 migrations (`init`, `blog_cms_seo`, `ecommerce_subscriptions`).
- **MVP 1–11 hoạt động thật**: Landing Page 17 khu vực CMS, Auth & 10-Role RBAC, Profile, Role Dashboards, Admin Dashboard, Blog CMS + SEO, E-commerce + Thanh toán HMAC/ACID + Entitlements, **30 Tiện ích Lớp học (`/classroom-screen`)** và **19 Công cụ Xử lý Tài liệu (`/documents`)**.
- **Kiểm định**: `tsc --noEmit` (0 lỗi), `next lint` (0 lỗi/cảnh báo), `vitest run` (**16/16 tests đạt**), `next build` (**47 routes thành công**).

## 2. Dịch vụ / Biến môi trường bên ngoài cần cung cấp khi lên Production
| Biến môi trường | Trạng thái hiện tại | Ghi chú |
|---|---|---|
| `DATABASE_URL` | PostgreSQL 16 cục bộ cho Dev | Chuỗi Neon/Supabase khi chuyển `vhhedu.tech` sang bản Next.js đầy đủ |
| `SESSION_SECRET` | Giá trị Dev trong `.env` | Chuỗi ngẫu nhiên ≥ 32 ký tự ở Production |
| `GEMINI_API_KEY` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Dùng cho 25 công cụ AI ở Giai đoạn 5 |
| `R2_*` (Cloudflare R2) | Chưa bật trên Dashboard Cloudflare | Lưu file lớn 0đ phí egress |
| `VIETQR_*`, `VNPAY_*`, `MOMO_*`, `STRIPE_*` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Kích hoạt theo từng cổng đã đăng ký |
| `RESEND_API_KEY` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Email xác thực & hóa đơn |

## 3. Công việc tiếp theo
1. Triển khai **Giai đoạn 5**: 25 Công cụ AI Giáo viên (Gemini API Provider Abstraction + Streaming + trừ AI Credit trong Transaction), Flashcard Builder & Interactive Worksheet Builder.
2. Triển khai **Giai đoạn 6**: Digital Resource Library & Education Design Studio.
