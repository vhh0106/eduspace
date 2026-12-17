# Changelog — EduSpace (`vhhedu.tech`)

Tất cả các thay đổi đáng chú ý của dự án được ghi nhận tại đây theo chuẩn Keep a Changelog.

## [0.1.0] - 2026-12-17

### Added
- Khởi tạo kho lưu trữ `vhh0106/eduspace` và bộ 12 tài liệu phân tích, kiến trúc, CSDL, Design System, API, RBAC, bảo mật và lộ trình 11 giai đoạn.
- Cấu trúc Modular Monolith trên Next.js 15 App Router, TypeScript, Tailwind CSS, Prisma ORM (PostgreSQL 16) và Vitest.
- Hệ thống Xác thực (scrypt + HTTP-only DB sessions) và Phân quyền 10 vai trò / 23 quyền hạn.
- Design System (Light/Dark Mode, White-label tokens, i18n VI/EN, WCAG 2.2 AA) cùng bộ component dùng chung, Header + Mega Menu, Footer, Command Palette (`⌘K`) và WorkspaceShell.
- Landing Page 17 khu vực lấy dữ liệu thực từ PostgreSQL + CMS động trong Admin.
- Dashboard Giáo viên (tùy chỉnh thứ tự & ẩn/hiện widget lưu DB, 10 hành động Tạo nhanh), Dashboard Học sinh (an toàn trẻ em, font Nunito), Cổng Phụ huynh (xác minh liên kết server-side) và Admin Dashboard (KPI thực tế, RBAC Users, Landing CMS, White-label Branding, Audit Log).
- Bộ kiểm thử đơn vị & tích hợp PostgreSQL (`vitest`) và kiểm thử HTTP/RBAC end-to-end.
