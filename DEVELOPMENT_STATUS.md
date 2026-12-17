# EduSpace — Trạng Thái Phát Triển (`DEVELOPMENT_STATUS.md`)

> **Cập nhật lần cuối**: 2026-12-17  
> **Giai đoạn hiện tại**: Đã hoàn thành **Giai đoạn 1 → 8** + **Live Cloudflare Edge Preview tại `https://vhhedu.tech`**  
> **Domain mục tiêu**: `vhhedu.tech` (Cloudflare `vhhmmo@gmail.com`)  
> **Repository**: `https://github.com/vhh0106/eduspace`

## 1. Đã hoàn thành & kiểm thử
- **13 tài liệu kỹ thuật & triển khai**: 12 tài liệu thiết kế + `docs/DEPLOYMENT.md`.
- **Live Preview tại `https://vhhedu.tech`**: Cloudflare Worker (`eduspace-web`) + Cloudflare D1 (`eduspace-preview-db`) đang phục vụ HTTPS 200 OK.
- **CSDL PostgreSQL 16 + Prisma ORM**: 7 migrations (`init`, `blog_cms_seo`, `ecommerce_subscriptions`, `phase5_ai_flashcards_worksheets`, `phase6_resources_design`, `phase7_games_engine`, `phase8_classroom_management`).
- **Toàn bộ phân hệ GĐ 1–8 hoạt động thật**: Landing Page CMS, Auth & 10-Role RBAC, Profile, Role Dashboards, Admin Dashboard, Blog CMS + SEO, E-commerce + HMAC/ACID + Entitlements, 30 Tiện ích Lớp học (`/classroom-screen`), 19 Công cụ Tài liệu (`/documents`), 25 Công cụ AI + Flashcards + Worksheets (`/ai`), Digital Resource Library (`/resources`), Education Design Studio (`/design`), 40 Trò chơi Học tập + Phòng thi đấu PIN (`/games`, `/join`, `/play/[pin]`), và **Quản lý Lớp học + Điểm danh + Bảng điểm Excel + Cổng Phụ huynh xác minh (`/teacher/classes`, `/parent`)**.
- **Kiểm định**: `tsc --noEmit` (0 lỗi), `next lint` (0 lỗi/cảnh báo), `vitest run` (**26/26 tests đạt**), `next build` (**67 routes thành công**).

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
1. Triển khai **Giai đoạn 9**: STEAM Education Hub (quy trình 8 bước Engineering Design Process + triển lãm sản phẩm có kiểm duyệt), Khóa học LMS (chương/bài học/ghi nhớ tiến độ/chứng nhận) & Hệ thống Gamification an toàn trẻ em.
2. Triển khai **Giai đoạn 10**: Content Creator Marketplace (quy trình đăng bán 10 bước, hoa hồng, đối soát & rút tiền) và Cộng đồng giáo viên.
