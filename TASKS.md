# EduSpace — Danh Sách Công Việc (`TASKS.md`)

> Quy ước trạng thái: `[x]` Hoàn thành · `[-]` Đang thực hiện · `[ ]` Chưa thực hiện

## Giai đoạn 1 — Phân tích, Khởi tạo Dự án, Design System, Database, Auth & RBAC
- [x] Khởi tạo kho mã nguồn `vhh0106/eduspace` trên GitHub và kết nối remote
- [x] Thiết lập PostgreSQL 16 cục bộ (`eduspace_dev`) cho môi trường phát triển
- [x] Hoàn thiện 12 tài liệu thiết kế & quản lý dự án (`docs/*`, `TASKS.md`, `CHANGELOG.md`, `DEVELOPMENT_STATUS.md`)
- [x] Khởi tạo dự án Next.js 15 App Router + TypeScript + Tailwind CSS + ESLint + Vitest
- [x] Cấu hình Prisma ORM + Schema Giai đoạn 1–2 + Migration `20261217022023_init` + Seed dữ liệu dev
- [x] Xây dựng Auth (Register, Login, Logout, Forgot Password, Session cookie HTTP-only) & 10-Role RBAC middleware
- [x] Xây dựng hệ thống Provider: Theme (Light/Dark + White-label), I18n (VI/EN), Toast Notification
- [x] Xây dựng bộ Component dùng chung chuẩn WCAG 2.2 AA (`src/components/ui/primitives.tsx`)
- [x] Xây dựng Giao diện chung: Header + Mega Menu, Footer, Sidebar, Dashboard Layout, Admin Layout, Global Search Command Palette (`⌘K`)

## Giai đoạn 2 — Landing Page CMS, User Profile, Dashboard Giáo viên & Admin Core
- [x] Landing Page 17 khu vực lấy dữ liệu thực từ PostgreSQL (hỗ trợ Admin chỉnh sửa nội dung, thứ tự, bật/tắt)
- [x] Trang Auth đầy đủ (`/login`, `/register`, `/forgot-password`)
- [x] Trang Hồ sơ người dùng (`/dashboard/profile`) & Điều hướng thông minh theo vai trò (`/dashboard`, `/teacher`, `/student`, `/parent`)
- [x] Dashboard Giáo viên (widget cấu hình lưu DB, 10 nút Tạo nhanh, lớp học & tài liệu thực từ PostgreSQL)
- [x] Admin Dashboard (Sidebar 40 phân hệ phân nhóm + Tổng quan KPI thực tế + Quản lý người dùng/10-Role RBAC + White-label Branding + Landing CMS + Audit Log)
- [x] Blog CMS & SEO đầy đủ (14 danh mục, CRUD bài viết, lịch sử phiên bản & khôi phục, bình luận + kiểm duyệt, lưu bài viết, mục lục tự động, `sitemap.xml`, `robots.txt`, Open Graph, Canonical URL, JSON-LD `Article`)

## Giai đoạn 3–11 — Các phân hệ tiếp theo (theo `docs/ROADMAP.md`)
- [ ] GĐ 3: E-commerce, Cổng thanh toán (VietQR/VNPay/MoMo/ZaloPay/Stripe) & 4 Gói thành viên SaaS
- [ ] GĐ 4: 30 Tiện ích lớp học & 19 Công cụ xử lý tài liệu
- [ ] GĐ 5: 25 Công cụ AI (Gemini API), Flashcard Builder & Interactive Worksheet Builder
- [ ] GĐ 6: Kho học liệu số & Education Design Studio
- [ ] GĐ 7: 40 Trò chơi học tập & Thi đấu trực tuyến realtime
- [ ] GĐ 8: Quản lý lớp học, học sinh & kết nối phụ huynh
- [ ] GĐ 9: STEAM Education Hub, LMS & Gamification an toàn trẻ em
- [ ] GĐ 10–11: Creator Marketplace, Cộng đồng & Các module mở rộng
