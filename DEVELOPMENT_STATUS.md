# EduSpace — Trạng Thái Phát Triển (`DEVELOPMENT_STATUS.md`)

> **Cập nhật lần cuối**: 2026-12-18  
> **Phiên bản hiện tại**: **`v2.4.1` (Miễn phí 100% Công cụ Giáo dục · Cửa hàng Tài khoản AI & MMO · Bắt buộc Zalo · Bàn giao Web/Zalo/Gmail)** trên cả **`main`** (`https://www.vhhedu.tech`) và **`dev`** (`https://dev.vhhedu.tech`)  
> **Môi trường**: Production (`www.vhhedu.tech` + Neon `production`) · Dev (`dev.vhhedu.tech` + Neon `dev`)  
> **Repository**: `https://github.com/vhh0106/eduspace`

## 1. Đã hoàn thành & kiểm thử
- **Cửa hàng Tài khoản AI & MMO (`/shop`, `/checkout`, `/orders`, `/admin?tab=orders`)**:
  - **45 gói tài khoản AI, Design, Học tập, VPN & Giải trí** (ChatGPT Plus/Pro/Team, Gemini Pro/Ultra, Veo3, Perplexity, Kling, ElevenLabs, CapCut Pro, Adobe, Coursera, Quizlet, NordVPN, Spotify, Netflix...) kèm giá sỉ MMO & mã `MMO10`.
  - **Mua nhanh 1 chạm VietQR** (tự động kiểm tra trạng thái thanh toán mỗi 4 giây) & **Giỏ hàng Thanh toán** đều **bắt buộc nhập Số Zalo Việt Nam** (kiểm tra định dạng phía client + server Zod).
  - **Bàn giao tài khoản 3 kênh ngay tại `/admin?tab=orders`** (`OrderDeliveryModal` + `POST /api/v1/admin/orders/deliver`):
    1. **Gửi thẳng vào mục "Tài khoản đã mua" (`/orders`)** của khách + gửi thông báo trong ứng dụng.
    2. **Mở Zalo & Chép tin** (`https://zalo.me/<sđt>`) kèm mẫu tin nhắn bàn giao đầy đủ.
    3. **Gửi qua Gmail** trực tiếp bằng Resend HTML mang nhận diện EduSpace.
  - **Kho tài khoản tự động (`AccountStock`)**: Nhập kho hàng loạt tại `/admin?tab=products` và tự động bàn giao nguyên tử ACID khi SePay xác nhận thanh toán.
- **Tất cả Công cụ Giáo dục & AI Miễn phí 100%**:
  - Đã tắt hoàn toàn hệ thống AI Credit (`creditsCharged = 0`), giữ Zero-Cost Guardrail bảo vệ ngân sách 0đ.
  - **Studio Khảo thí CV 7991 & Hồ sơ Chuyên môn (`/exam-studio`)**: Đề kiểm tra 5 phần + kiểm định 12 tiêu chí, Giáo án 4 Thông tư (NLS TT 02/2025, ATM CV 6206, AI QĐ 2422, GDQP&AN TT 08/2024), PowerPoint `.pptx` thật (`/api/v1/ai/export-pptx`), Nhận xét học bạ TT27/TT22 Excel & Nâng cấp Word `.docx`.
  - **Bộ nhận diện thương hiệu EduSpace (`/brand`, `BRAND_IDENTITY.md`)** đồng bộ toàn trang & email.
- **Kiểm định v2.4.1**: `tsc --noEmit` (0 lỗi), `next lint` (0 lỗi), `vitest run` (**46/46 tests đạt**, 13/13 file), `next build` thành công 100%.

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
- Cả nhánh **`dev`** (`https://dev.vhhedu.tech`) và nhánh **`main`** (`https://www.vhhedu.tech`) đều đã đồng bộ **`v2.4.1`**.
