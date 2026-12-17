# EduSpace — Trạng Thái Phát Triển (`DEVELOPMENT_STATUS.md`)

> **Cập nhật lần cuối**: 2026-12-17  
> **Giai đoạn hiện tại**: Đã hoàn thành **Giai đoạn 1, 2 & 3** + **Cấu hình Deploy Production** (`vercel.json` vùng `sin1`, `Dockerfile`, `docs/DEPLOYMENT.md`)  
> **Domain mục tiêu**: `vhhedu.tech` (Cloudflare `vhhmmo@gmail.com`)  
> **Repository**: `https://github.com/vhh0106/eduspace`

## 1. Đã hoàn thành & kiểm thử
- **13 tài liệu kỹ thuật & triển khai**: 12 tài liệu thiết kế ban đầu + `docs/DEPLOYMENT.md` hướng dẫn chi tiết Vercel + Neon/Supabase PostgreSQL + Cloudflare DNS/R2.
- **CSDL PostgreSQL 16 + Prisma ORM**: 3 migrations (`init`, `blog_cms_seo`, `ecommerce_subscriptions`); seed 10 vai trò RBAC, 4 gói SaaS, 14 danh mục Blog, sản phẩm số, gói AI Credit và mã giảm giá.
- **MVP 1–9 hoạt động thật**: Landing Page 17 khu vực CMS động, Auth & 10-Role RBAC, Profile, Dashboards (Teacher/Student/Parent/Admin), Blog CMS + SEO (`sitemap.xml`, `robots.txt`, JSON-LD `Article`), và **E-commerce + Thanh toán Server-side** (`/shop`, `/checkout`, `/orders`, `/api/v1/cart`, `/api/v1/coupons/validate`, `/api/v1/orders`, `/api/v1/payments/webhook/[provider]` xác minh HMAC-SHA256 + ACID Idempotency, `/api/v1/downloads/[entitlementId]` kèm License Key & Watermark).
- **Kiểm định**: `tsc --noEmit` (0 lỗi), `next lint` (0 lỗi/cảnh báo), `vitest run` (**12/12 tests đạt**), `next build` (**43 routes thành công**).

## 2. Dịch vụ / Biến môi trường bên ngoài cần cung cấp khi lên Production
| Biến môi trường | Trạng thái hiện tại | Ghi chú |
|---|---|---|
| `DATABASE_URL` | PostgreSQL 16 cục bộ cho Dev | Cần chuỗi PostgreSQL Neon/Supabase khi deploy Vercel |
| `SESSION_SECRET` | Giá trị Dev trong `.env` | Cần chuỗi ngẫu nhiên ≥ 32 ký tự ở Production |
| `GEMINI_API_KEY` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Cần key thật cho 25 công cụ AI (GĐ 5) |
| `R2_*` (Cloudflare R2) | Chưa cấu hình (`SANDBOX_ADAPTER`) | Bucket R2 trên Cloudflare `vhhmmo@gmail.com` cho file lớn (0đ egress) |
| `VIETQR_*`, `VNPAY_*`, `MOMO_*`, `STRIPE_*` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Kích hoạt theo từng cổng thanh toán đã đăng ký |
| `RESEND_API_KEY` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Dùng cho email xác thực & hóa đơn |

## 3. Công việc tiếp theo
1. Deploy repo `vhh0106/eduspace` lên **Vercel + Neon/Supabase** và trỏ DNS `vhhedu.tech` trên Cloudflare `vhhmmo@gmail.com` (theo `docs/DEPLOYMENT.md`).
2. Triển khai **Giai đoạn 4**: 30 Tiện ích lớp học (Classroom Screen toàn màn hình) & 19 Công cụ xử lý tài liệu (Word/PDF/PPTX/Excel, trộn nhiều mã đề).
