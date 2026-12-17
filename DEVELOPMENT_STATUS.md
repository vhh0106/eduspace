# EduSpace — Trạng Thái Phát Triển (`DEVELOPMENT_STATUS.md`)

> **Cập nhật lần cuối**: 2026-12-17  
> **Giai đoạn hiện tại**: Đã hoàn thành **Giai đoạn 1 → 7** + **Live Cloudflare Edge Preview tại `https://vhhedu.tech`**  
> **Domain mục tiêu**: `vhhedu.tech` (Cloudflare `vhhmmo@gmail.com`)  
> **Repository**: `https://github.com/vhh0106/eduspace`

## 1. Đã hoàn thành & kiểm thử
- **13 tài liệu kỹ thuật & triển khai**: 12 tài liệu thiết kế + `docs/DEPLOYMENT.md`.
- **Live Preview tại `https://vhhedu.tech`**: Cloudflare Worker (`eduspace-web`) + Cloudflare D1 (`eduspace-preview-db`) đang phục vụ HTTPS 200 OK.
- **CSDL PostgreSQL 16 + Prisma ORM**: 6 migrations (`init`, `blog_cms_seo`, `ecommerce_subscriptions`, `phase5_ai_flashcards_worksheets`, `phase6_resources_design`, `phase7_games_engine`).
- **MVP 1–14 hoạt động thật**: Landing Page CMS, Auth & 10-Role RBAC, Profile, Role Dashboards, Admin Dashboard, Blog CMS + SEO, E-commerce + HMAC/ACID + Entitlements, 30 Tiện ích Lớp học (`/classroom-screen`), 19 Công cụ Tài liệu (`/documents`), 25 Công cụ AI + Flashcards + Interactive Worksheets (`/ai`), Digital Resource Library (`/resources`), Education Design Studio (`/design`), và **Hệ thống 40 Trò chơi Học tập + Phòng thi đấu mã PIN 6 số (`/games`, `/join`, `/play/[pin]`)**.
- **Kiểm định**: `tsc --noEmit` (0 lỗi), `next lint` (0 lỗi/cảnh báo), `vitest run` (**24/24 tests đạt**), `next build` (**63 routes thành công**).

## 2. Dịch vụ / Biến môi trường bên ngoài cần cung cấp khi lên Production
| Biến môi trường | Trạng thái hiện tại | Ghi chú |
|---|---|---|
| `DATABASE_URL` | PostgreSQL 16 cục bộ cho Dev | Chuỗi Neon/Supabase khi chuyển `vhhedu.tech` sang bản Next.js đầy đủ |
| `SESSION_SECRET` | Giá trị Dev trong `.env` | Chuỗi ngẫu nhiên ≥ 32 ký tự ở Production |
| `GEMINI_API_KEY` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Thêm key để bật model `gemini-2.5-flash` thật cho 25 công cụ AI |
| `R2_*` (Cloudflare R2) | Chưa bật trên Dashboard Cloudflare | Lưu file lớn 0đ phí egress |
| `VIETQR_*`, `VNPAY_*`, `MOMO_*`, `STRIPE_*` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Kích hoạt theo từng cổng đã đăng ký |
| `RESEND_API_KEY` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Email xác thực & hóa đơn |

## 3. Công việc tiếp theo
1. Triển khai **Giai đoạn 8**: Quản lý Lớp học, Học sinh, Bài tập, Bảng điểm, Điểm danh & Cổng Kết nối Phụ huynh xác minh quyền truy cập.
2. Triển khai **Giai đoạn 9**: STEAM Education Hub (8 bước EDP + triển lãm kiểm duyệt), Khóa học LMS & Gamification an toàn trẻ em.
