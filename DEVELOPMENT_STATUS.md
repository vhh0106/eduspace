# EduSpace — Trạng Thái Phát Triển (`DEVELOPMENT_STATUS.md`)

> **Cập nhật lần cuối**: 2026-12-17  
> **Giai đoạn hiện tại**: Đã hoàn thành **Giai đoạn 1 & Giai đoạn 2** (Kiến trúc, Design System, PostgreSQL/Prisma, Auth/RBAC 10 vai trò, Landing Page CMS, Dashboards theo vai trò, Admin Core, Blog CMS & SEO)  
> **Domain mục tiêu**: `vhhedu.tech` (Cloudflare)  
> **Repository**: `https://github.com/vhh0106/eduspace`

## 1. Đã hoàn thành & kiểm thử
- **12 tài liệu kỹ thuật & quản trị**: `docs/PROJECT_OVERVIEW.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `DATABASE.md`, `DESIGN_SYSTEM.md`, `API_SPECIFICATION.md`, `USER_ROLES.md`, `SECURITY.md`, `ROADMAP.md`, cùng `TASKS.md`, `CHANGELOG.md`, `DEVELOPMENT_STATUS.md`.
- **Cơ sở dữ liệu PostgreSQL 16 + Prisma ORM**: Migrations `20261217022023_init` & `20261217024010_blog_cms_seo`; seed 10 vai trò RBAC, 23 quyền hạn, 4 gói SaaS, Branding mặc định, 15 khối Landing CMS, 14 danh mục Blog, thẻ tag, bài viết mẫu có lịch sử phiên bản & bình luận.
- **Xác thực & Phân quyền (Auth + 10-Role RBAC)**: Đăng ký, đăng nhập, đăng xuất, quên mật khẩu, phiên HTTP-only DB, kiểm tra quyền server-side (`401`/`403`) và chống leo thang đặc quyền `ADMIN`/`SUPER_ADMIN`.
- **Design System & Giao diện chung**: Light/Dark Mode, i18n VI/EN, White-label CSS tokens, bộ component dùng chung WCAG 2.2 AA, Header + Mega Menu, Footer, Command Palette (`⌘K`), WorkspaceShell cho Giáo viên / Học sinh (`Nunito`) / Phụ huynh / Admin.
- **MVP 1–6**: Landing Page 17 khu vực động, Auth, Profile, Teacher/Student/Parent Dashboards, Admin Dashboard (KPI, RBAC Users, Landing CMS, White-label Branding, Audit Log) và **Blog CMS + SEO** (`/blog`, `/blog/[slug]`, `/admin/blog`, lịch sử phiên bản & khôi phục, kiểm duyệt bình luận, lưu bài viết, mục lục tự động, `sitemap.xml`, `robots.txt`, JSON-LD `Article`).
- **Kiểm định**: `tsc --noEmit` (0 lỗi), `next lint` (0 lỗi/cảnh báo), `vitest run` (9/9 tests đạt), `next build` (thành công 35 routes), E2E HTTP/RBAC/SEO smoke test đạt.

## 2. Dịch vụ / Biến môi trường bên ngoài cần cung cấp khi lên Production
| Biến môi trường | Trạng thái hiện tại | Ghi chú |
|---|---|---|
| `DATABASE_URL` | PostgreSQL 16 cục bộ cho Dev | Cần chuỗi PostgreSQL Production khi deploy |
| `SESSION_SECRET` | Giá trị Dev trong `.env` | Cần chuỗi ngẫu nhiên ≥ 32 ký tự ở Production |
| `GEMINI_API_KEY` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Cần key thật khi triển khai 25 công cụ AI (GĐ 5) |
| `R2_*` (Cloudflare R2) | Chưa cấu hình (`SANDBOX_ADAPTER`) | Cần bucket R2 của `vhhedu.tech` cho upload/Signed URL |
| `VNPAY_*`, `MOMO_*`, `STRIPE_*`, `VIETQR_*` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Kích hoạt ở GĐ 3 theo cổng đăng ký thực tế |
| `RESEND_API_KEY` | Chưa cấu hình (`SANDBOX_ADAPTER`) | Dùng cho email xác thực & hóa đơn |

## 3. Công việc tiếp theo
1. Triển khai **Giai đoạn 3**: E-commerce, giỏ hàng, mã giảm giá, thanh toán server-side (VietQR/VNPay/MoMo/Stripe) và nâng cấp gói thành viên / mua thêm AI Credit.
2. Triển khai **Giai đoạn 4**: 30 Tiện ích lớp học (Classroom Screen) & 19 Công cụ xử lý tài liệu.
