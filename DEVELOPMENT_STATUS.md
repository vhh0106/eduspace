# EduSpace — Trạng Thái Phát Triển (`DEVELOPMENT_STATUS.md`)

> **Cập nhật lần cuối**: 2026-12-18  
> **Phiên bản hiện tại**: **`v2.2.0` (Studio Đề 7991 · Giáo án 4 Thông tư · PowerPoint `.pptx` · Zero-Cost Guard)** trên cả **`main`** (`https://www.vhhedu.tech`) và **`dev`** (`https://dev.vhhedu.tech`)  
> **Môi trường**: Production (`www.vhhedu.tech` + Neon `production`) · Dev (`dev.vhhedu.tech` + Neon `dev`)  
> **Repository**: `https://github.com/vhh0106/eduspace`

## 1. Đã hoàn thành & kiểm thử
- **Studio Khảo thí CV 7991 & Hồ sơ Chuyên môn (`/exam-studio`)** — tích hợp trọn bộ từ `vhh0106/TaoDeKiemTra`:
  - Đề kiểm tra CV 7991 (5 phần: Đề, Đáp án, HDC, Ma trận, Đặc tả + Kiểm định 12 tiêu chí + tải `.docx` tham chiếu + KaTeX + xuất Word Cambria Math + đẩy 1-click sang Trộn Mã Đề).
  - Giáo án CV 5512/2345 tích hợp 4 Thông tư BGD&ĐT (NLS TT 02/2025, ATM CV 6206, AI QĐ 2422, GDQP&AN TT 08/2024).
  - Thiết kế & Xuất file PowerPoint thật (`.pptx`) phía máy chủ (`/api/v1/ai/export-pptx`) với 4 bảng màu.
  - Nhận xét học bạ TT27/TT22 hàng loạt (xuất Excel `.xlsx` nạp VNEDU/SMAS) & Phân tích phổ điểm + Kế hoạch phụ đạo 4 tuần.
  - Nâng cấp giáo án Word `.docx` cũ (`mammoth`), Kế hoạch dạy học PL1/PL3, SKKN và Kịch bản Sinh hoạt lớp / Họp phụ huynh.
- **Toàn bộ 11/11 Giai đoạn Roadmap + Bảo vệ Chi phí 0đ (`/admin?tab=cost-guard`)**:
  - AI Studio (`/ai`), Trộn Đề & PDF Pro (`/documents`), Classroom Screen Pro với Vòng quay SVG hiển thị tên (`/classroom-screen`), Game Arena (`/games`), Admin E-commerce/Orders/Coupons/Email/API Diagnostics (`/admin`), Zero-Cost Data Guard + Vercel Daily Cron (`/api/v1/cron/cleanup`), Landing Page Interactive Playground & Hero WebP.
- **Kiểm định v2.2.0**: `tsc --noEmit` (0 lỗi), `next lint` (0 lỗi), `vitest run` (**44/44 tests đạt**, 13/13 file), `next build` (62/62 routes thành công).

## 2. Dịch vụ thương mại bên ngoài trên Production (`www.vhhedu.tech`)
| Dịch vụ | Trạng thái Production | Chi tiết cấu hình |
|---|---|---|
| PostgreSQL (`DATABASE_URL`) | **LIVE** | Neon Singapore tách riêng nhánh `production` và `dev` |
| Gemini AI (`GEMINI_API_KEY`) | **LIVE** | `v1beta` (`gemini-2.5-flash` + auto-fallback + trần bảo vệ 200 req/ngày) |
| Cloudflare R2 (`R2_*`) | **LIVE** | Bucket `eduspace-media`, CDN `https://cdn.vhhedu.tech`, trần bảo vệ 8 GB / 10 MB/file |
| Resend Email (`RESEND_API_KEY`) | **LIVE** | Tên miền `vhhedu.tech` đã xác thực DKIM/SPF/DMARC (trần 90 email/ngày) |
| Thanh toán VietQR + SePay | **LIVE** | MB Bank `610162` (`VU HOANG HIEP`) + Webhook SePay tự động kích hoạt đơn hàng |
| Google OAuth 2.0 | **LIVE** | Đăng nhập 1 chạm Google tại `/login` & `/register` |
| Vercel Cron (`CRON_SECRET`) | **LIVE** | Dọn dữ liệu rác hàng ngày lúc `02:00 UTC` (`/api/v1/cron/cleanup`) |

## 3. Trạng thái triển khai
- Cả nhánh **`dev`** (`https://dev.vhhedu.tech/exam-studio`) và nhánh **`main`** (`https://www.vhhedu.tech/exam-studio`) đều đã đồng bộ **`v2.2.0`**.
