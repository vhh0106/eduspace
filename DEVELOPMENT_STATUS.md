# EduSpace — Trạng Thái Phát Triển (`DEVELOPMENT_STATUS.md`)

> **Cập nhật lần cuối**: 2026-12-18  
> **Phiên bản hiện tại**: **`v2.0.0` (Tinh gọn & Nâng tầm công cụ cốt lõi)** trên nhánh `dev` (`https://dev.vhhedu.tech`) · Production đang chạy **`v1.0.0`** tại `https://www.vhhedu.tech`  
> **Môi trường**: Production (`www.vhhedu.tech` + Neon `production`) · Dev (`dev.vhhedu.tech` + Neon `dev`, Vercel Auth bật)  
> **Repository**: `https://github.com/vhh0106/eduspace`

## 1. Đã hoàn thành & kiểm thử
- **Toàn bộ 11/11 Giai đoạn Roadmap + Bản nâng cấp v2.0.0**:
  - **AI Studio Giáo viên (`/ai`)**: 8 Studio AI chuyên sâu chạy Gemini API thật, Markdown đẹp, xuất Word chuẩn, liên thông 1-click sang Trộn mã đề.
  - **Trộn Đề & PDF Pro (`/documents`)**: Trộn nhiều mã đề chuẩn A4, xuất Word + đáp án Excel, gộp/tách/sắp trang/đóng dấu Watermark PDF (`pdf-lib`).
  - **Classroom Screen Pro (`/classroom-screen`)**: 8 tiện ích trình chiếu tối ưu máy chiếu, tự lưu danh sách lớp & điểm tổ trên trình duyệt.
  - **Game Arena (`/games`, `/join`, `/play/[pin]`)**: 4 chế độ chơi chủ lực có âm thanh Web Audio, đếm giờ Speed Quiz & phòng thi đấu PIN 6 số.
  - **Hệ sinh thái đầy đủ**: Landing Page CMS, Auth & 10-Role RBAC + Google OAuth, Blog CMS + SEO, E-commerce + VietQR/SePay Webhook + Entitlements, Kho học liệu, Education Design Studio, Quản lý lớp học & Cổng Phụ huynh xác minh, STEAM Hub 8 bước EDP, LMS Khóa học & Chứng nhận, Gamification an toàn trẻ em, Creator Marketplace (80/20 ACID), Cộng đồng Giáo viên, Virtual Lab, AI Chat With PDF, QR Tracker và Trung tâm Trợ giúp (`/help`).
- **Kiểm định v2.0.0**: `tsc --noEmit` (0 lỗi), `next lint` (0 lỗi), `vitest run` (**33/33 tests đạt**), `next build` (**94 routes thành công**).

## 2. Dịch vụ thương mại bên ngoài trên Production (`www.vhhedu.tech`)
| Dịch vụ | Trạng thái Production | Chi tiết cấu hình |
|---|---|---|
| PostgreSQL (`DATABASE_URL`) | **LIVE** | Neon Singapore tách riêng nhánh `production` và `dev` |
| Gemini AI (`GEMINI_API_KEY`) | **LIVE** | `gemini-2.5-flash` chạy thật cho 8 AI Studio & AI Chat PDF |
| Cloudflare R2 (`R2_*`) | **LIVE** | Bucket `eduspace-media`, CDN `https://cdn.vhhedu.tech`, Signed URL 15 phút |
| Resend Email (`RESEND_API_KEY`) | **LIVE** | Tên miền `vhhedu.tech` đã xác thực DKIM/SPF/DMARC (`no-reply@vhhedu.tech`) |
| Thanh toán VietQR + SePay | **LIVE** | MB Bank `610162` (`VU HOANG HIEP`) + Webhook SePay tự động kích hoạt đơn hàng |
| Google OAuth 2.0 | **LIVE** | Đăng nhập 1 chạm Google tại `/login` & `/register` |

## 3. Công việc tiếp theo
1. Người dùng trải nghiệm và kiểm tra bản nâng cấp **`v2.0.0`** trên môi trường thử nghiệm **`https://dev.vhhedu.tech`**.
2. Khi xác nhận hài lòng, gộp nhánh **`dev → main`** để phát hành **`v2.0.0`** lên Production **`https://www.vhhedu.tech`**.
