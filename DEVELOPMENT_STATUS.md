# EduSpace — Trạng Thái Phát Triển (`DEVELOPMENT_STATUS.md`)

> **Cập nhật lần cuối**: 2026-12-18  
> **Giai đoạn hiện tại**: Đã hoàn thành **toàn bộ 11/11 Giai đoạn Roadmap (`v1.0.0`)** trên nhánh `dev` (`https://dev.vhhedu.tech`) — sẵn sàng gộp PR `dev → main` lên Production (`https://www.vhhedu.tech`)  
> **Môi trường**: Production (`www.vhhedu.tech` + Neon `production` + Gemini `LIVE`) · Dev (`dev.vhhedu.tech` + Neon `dev`)  
> **Repository**: `https://github.com/vhh0106/eduspace`

## 1. Đã hoàn thành & kiểm thử
- **14 tài liệu kỹ thuật & triển khai**: 12 tài liệu thiết kế + `docs/DEPLOYMENT.md` + `docs/ENVIRONMENTS.md`.
- **2 Môi trường tách biệt (CI/CD tự động)**: Production (`main` → `https://www.vhhedu.tech`) & Dev (`dev` → `https://dev.vhhedu.tech`, chặn Google Index `noindex`, có banner Dev và dữ liệu mẫu riêng).
- **CSDL PostgreSQL 16 + Prisma ORM**: **10 migrations** (`init` → `phase11_extensions`).
- **Toàn bộ 11 Giai đoạn hoạt động thật**: Landing Page CMS, Auth & 10-Role RBAC, Profile, Role Dashboards, Admin Dashboard, Blog CMS + SEO, E-commerce + HMAC/ACID + Entitlements, 30 Tiện ích Lớp học (`/classroom-screen`), 19 Công cụ Tài liệu (`/documents`), 25 Công cụ AI + Flashcards + Worksheets (`/ai`), Digital Resource Library (`/resources`), Education Design Studio (`/design`), 40 Trò chơi Học tập + Phòng thi đấu PIN (`/games`, `/join`, `/play/[pin]`), Quản lý Lớp học + Cổng Phụ huynh (`/teacher/classes`, `/parent`), STEAM Hub 8 bước EDP + LMS Khóa học & Chứng nhận + Gamification An toàn Trẻ em (`/steam`, `/courses`, `/student`), Creator Marketplace + Cộng đồng Giáo viên (`/creator`, `/creators/[slug]`, `/community`), và **Virtual Lab + AI Chat With PDF + Certificate Builder + QR Tracker + Help Center (`/tools`, `/q/[shortCode]`, `/help`)**.
- **Kiểm định**: `tsc --noEmit` (0 lỗi), `next lint` (0 lỗi/cảnh báo), `vitest run` (**33/33 tests đạt**), `next build` (**90 routes thành công**).

## 2. Dịch vụ / Biến môi trường bên ngoài
| Biến môi trường | Trạng thái Production | Ghi chú |
|---|---|---|
| `DATABASE_URL` | **LIVE** (Neon Singapore `production` / `dev`) | Tách riêng hoàn toàn giữa Production & Dev |
| `SESSION_SECRET` | **LIVE** (riêng từng môi trường) | Quản lý trên Vercel Environment Variables |
| `GEMINI_API_KEY` | **LIVE** trên Production (`gemini-2.5-flash`) | 25 công cụ AI & AI Chat With PDF chạy thật trên `vhhedu.tech` |
| `R2_*` (Cloudflare R2) | Chưa bật trên Dashboard Cloudflare | Lưu file lớn 0đ phí egress |
| `VIETQR_*`, `VNPAY_*`, `MOMO_*`, `STRIPE_*` | `SANDBOX_ADAPTER` | Kích hoạt theo từng cổng đã đăng ký |
| `RESEND_API_KEY` | `SANDBOX_ADAPTER` | Email xác thực & hóa đơn |

## 3. Công việc tiếp theo
1. Kiểm thử toàn diện Giai đoạn 10 & 11 trên **`https://dev.vhhedu.tech`**.
2. Merge Pull Request **`dev → main`** để phát hành bản hoàn chỉnh **`v1.0.0`** (toàn bộ 11 giai đoạn) lên **`https://www.vhhedu.tech`**.
