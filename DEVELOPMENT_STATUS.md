# EduSpace — Trạng Thái Phát Triển (`DEVELOPMENT_STATUS.md`)

> **Cập nhật lần cuối**: 2026-12-17  
> **Giai đoạn hiện tại**: Đã hoàn thành **Giai đoạn 1** & **Phần lõi Giai đoạn 2** (Landing Page CMS, Auth, Profile, Role Dashboards, Admin Core)  
> **Domain mục tiêu**: `vhhedu.tech` (Cloudflare)  
> **Repository**: `https://github.com/vhh0106/eduspace`

## 1. Đã hoàn thành & kiểm thử
- **12 tài liệu kỹ thuật & quản trị**: `docs/PROJECT_OVERVIEW.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `DATABASE.md`, `DESIGN_SYSTEM.md`, `API_SPECIFICATION.md`, `USER_ROLES.md`, `SECURITY.md`, `ROADMAP.md`, cùng `TASKS.md`, `CHANGELOG.md`, `DEVELOPMENT_STATUS.md`.
- **Cơ sở dữ liệu PostgreSQL 16 + Prisma ORM**: Migration `20261217022023_init` & seed thành công 10 vai trò RBAC, 23 quyền hạn, 4 gói SaaS (`Free`/`Basic`/`Pro`/`School`), Branding mặc định, 15 khối Landing CMS và dữ liệu mẫu Dev (`isSampleData: true`).
- **Xác thực & Phân quyền (Auth + 10-Role RBAC)**: Đăng ký, đăng nhập, đăng xuất, quên mật khẩu, phiên HTTP-only DB, kiểm tra quyền server-side (`401`/`403`) và chống leo thang đặc quyền `ADMIN`/`SUPER_ADMIN`.
- **Design System & Giao diện chung**: Light/Dark Mode, i18n VI/EN, White-label CSS tokens, bộ component dùng chung WCAG 2.2 AA, Header + Mega Menu, Footer, Command Palette (`⌘K`), WorkspaceShell cho Giáo viên / Học sinh (`Nunito`) / Phụ huynh / Admin.
- **MVP 1–5**: Landing Page 17 khu vực động từ PostgreSQL, Auth pages, Profile editor, Teacher Dashboard tùy biến bố cục lưu DB, Student/Parent Dashboards (cô lập dữ liệu phụ huynh theo `VERIFIED` link), Admin Dashboard (KPI thực tế, RBAC Users, Landing CMS, White-label Branding, Audit Log).
- **Kiểm định**: `tsc --noEmit` (0 lỗi), `next lint` (0 cảnh báo/lỗi), `vitest run` (5/5 test đạt), `next build` (thành công 25 routes), HTTP/RBAC smoke test đạt.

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
1. Hoàn thiện **Blog CMS & SEO** đầy đủ (CRUD bài viết, lịch sử phiên bản, kiểm duyệt bình luận, sitemap XML, JSON-LD).
2. Triển khai **Giai đoạn 3**: E-commerce, giỏ hàng, thanh toán server-side (VietQR/VNPay/MoMo/Stripe) và nâng cấp gói thành viên / mua thêm AI Credit.
