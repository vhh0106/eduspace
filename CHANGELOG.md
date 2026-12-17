# Changelog — EduSpace (`vhhedu.tech`)

Tất cả các thay đổi đáng chú ý của dự án được ghi nhận tại đây theo chuẩn Keep a Changelog.

## [0.2.0] - 2026-12-17

### Added
- **Blog CMS & SEO**: Migration `20261217024010_blog_cms_seo` bổ sung `tags`, `post_tags`, `post_versions`, `comments`, `saved_posts` và seed đủ 14 danh mục Blog chuẩn.
- API Blog đầy đủ: `GET/POST /api/v1/blog/posts`, `GET/PATCH/DELETE /api/v1/blog/posts/[id]`, `POST /api/v1/blog/posts/[id]/restore`, `GET/POST /api/v1/blog/posts/[id]/comments`, `POST /api/v1/blog/posts/[id]/save`, `GET/PATCH /api/v1/admin/comments`.
- Trang công khai `/blog` (lọc 14 danh mục, thẻ tag, tìm kiếm) và `/blog/[slug]` (mục lục tự động, công thức toán, bảng, ảnh/video/audio, tài liệu đính kèm, trò chơi nhúng, lưu bài viết, bình luận kiểm duyệt, bài liên quan, Open Graph, Canonical URL, JSON-LD `Article`).
- Trang quản trị `/admin/blog` (soạn/sửa/lên lịch bài viết, SEO metadata, lịch sử phiên bản & khôi phục 1-click, hàng chờ kiểm duyệt bình luận).
- Sitemap XML động (`/sitemap.xml`) và `robots.txt` cho `vhhedu.tech`.

## [0.1.0] - 2026-12-17

### Added
- Khởi tạo kho lưu trữ `vhh0106/eduspace` và bộ 12 tài liệu phân tích, kiến trúc, CSDL, Design System, API, RBAC, bảo mật và lộ trình 11 giai đoạn.
- Cấu trúc Modular Monolith trên Next.js 15 App Router, TypeScript, Tailwind CSS, Prisma ORM (PostgreSQL 16) và Vitest.
- Hệ thống Xác thực (scrypt + HTTP-only DB sessions) và Phân quyền 10 vai trò / 23 quyền hạn.
- Design System (Light/Dark Mode, White-label tokens, i18n VI/EN, WCAG 2.2 AA) cùng bộ component dùng chung, Header + Mega Menu, Footer, Command Palette (`⌘K`) và WorkspaceShell.
- Landing Page 17 khu vực lấy dữ liệu thực từ PostgreSQL + CMS động trong Admin.
- Dashboard Giáo viên (tùy chỉnh thứ tự & ẩn/hiện widget lưu DB, 10 hành động Tạo nhanh), Dashboard Học sinh (an toàn trẻ em, font Nunito), Cổng Phụ huynh (xác minh liên kết server-side) và Admin Dashboard (KPI thực tế, RBAC Users, Landing CMS, White-label Branding, Audit Log).
- Bộ kiểm thử đơn vị & tích hợp PostgreSQL (`vitest`) và kiểm thử HTTP/RBAC end-to-end.
