# EduSpace — Kiến Trúc Bảo Mật & Bảo Vệ Dữ Liệu (`SECURITY.md`)

## 1. Xác thực & Quản lý phiên
- **Băm mật khẩu**: Sử dụng thuật toán `crypto.scrypt` tích hợp sẵn của Node.js với salt ngẫu nhiên 16-byte cho từng tài khoản và so sánh bằng `crypto.timingSafeEqual` chống timing attack.
- **Phiên đăng nhập (Sessions)**: Token ngẫu nhiên 32-byte lưu dạng băm SHA-256 trong bảng `sessions` (PostgreSQL), gửi qua cookie `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` khi chạy HTTPS (`vhhedu.tech`).
- **Thu hồi phiên**: Đăng xuất, đổi mật khẩu hoặc khóa tài khoản sẽ hủy ngay bản ghi session tương ứng trong DB.

## 2. Phân quyền & Phòng chống tấn công Web
- **Server-side RBAC**: Mọi Route Handler và Server Action đều gọi guard xác thực & kiểm tra quyền trước khi chạm DB.
- **Chống SQL Injection**: 100% truy vấn qua Prisma ORM (parameterized queries), cấm nối chuỗi SQL thô.
- **Chống XSS**: React auto-escaping mặc định; mọi nội dung Rich Text / Blog phải được làm sạch (sanitize) trước khi render HTML; thiết lập Security Headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`).
- **Chống CSRF**: Cookie `SameSite=Lax` kết hợp kiểm tra `Origin`/`Host` cho các request thay đổi trạng thái.
- **Rate Limiting**: Giới hạn tần suất đăng nhập, đăng ký, quên mật khẩu, tìm kiếm và gọi AI API theo IP và User ID.
- **Validation đầu vào**: Mọi body/query/params đều được xác thực nghiêm ngặt bằng **Zod**.

## 3. Bí mật, AI & Thanh toán
- **Biến môi trường**: Không bao giờ commit `.env`, không bao giờ để lộ `GEMINI_API_KEY`, `DATABASE_URL`, `R2_SECRET_ACCESS_KEY` hay webhook secret ra bundle frontend (`NEXT_PUBLIC_*` chỉ chứa thông tin công khai).
- **Thanh toán**: Mọi webhook (VNPay, MoMo, ZaloPay, VietQR, Stripe) đều phải xác minh chữ ký mật mã ở server, kiểm tra số tiền và `idempotencyKey` trong DB transaction trước khi cấp `entitlements`. Tuyệt đối không tin trạng thái thành công từ query URL của trình duyệt.
- **AI Credit**: Trừ credit và ghi sổ cái `credit_transactions` nguyên tử trong transaction để tránh race condition.

## 4. Tệp tải lên & Xử lý tài liệu
- Kiểm tra danh sách MIME hợp lệ, giới hạn dung lượng theo gói thành viên và xác minh magic bytes khi mở rộng upload file thật.
- Lưu trữ qua **Cloudflare R2** với Signed URL ngắn hạn; không cấp URL public trực tiếp cho sản phẩm số trả phí.
- Tách tiến trình xử lý tài liệu nặng (LibreOffice/OCR/FFmpeg) vào worker cô lập khi triển khai GĐ 4.

## 5. Bảo vệ dữ liệu học sinh & Audit Log
- Dữ liệu học sinh mặc định ở chế độ riêng tư (`PRIVATE` / `CLASSROOM`), không index lên công cụ tìm kiếm.
- Ghi `audit_logs` cho mọi thao tác quản trị: đổi branding, đổi Landing CMS, gán vai trò, khóa tài khoản, duyệt sản phẩm, xử lý hoàn tiền/rút tiền.
- Chính sách lưu giữ và xóa dữ liệu theo yêu cầu người dùng/tổ chức; kiểm thử sao lưu & khôi phục PostgreSQL định kỳ.
