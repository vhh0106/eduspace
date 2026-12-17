# Hướng Dẫn Triển Khai EduSpace Lên `vhhedu.tech` (Kiến trúc Hybrid)

Kiến trúc khuyến nghị cho dữ liệu lớn:
- **Web App (Next.js 15)**: Vercel (vùng `sin1` – Singapore, độ trễ thấp nhất về Việt Nam) hoặc VPS Docker (`Dockerfile`).
- **Database (PostgreSQL)**: Neon (`neon.tech`) hoặc Supabase PostgreSQL.
- **DNS, CDN, SSL & Lưu trữ file lớn**: Cloudflare (`vhhedu.tech` trên tài khoản `vhhmmo@gmail.com`) + **Cloudflare R2** (0đ phí băng thông tải ra).

## Bước 1 — Tạo PostgreSQL Production (Neon hoặc Supabase)
1. Đăng ký/đăng nhập **Neon.tech** (chọn Region: `AWS Asia Pacific (Singapore)`) hoặc **Supabase** (Region: `Singapore`).
2. Sao chép chuỗi kết nối PostgreSQL dạng `postgresql://user:pass@host/db?sslmode=require` làm biến `DATABASE_URL`.

## Bước 2 — Kết nối GitHub `vhh0106/eduspace` vào Vercel
1. Vào **Vercel → Add New Project → Import `vhh0106/eduspace`**.
2. Vercel tự đọc [vercel.json](../vercel.json) (`regions: ["sin1"]`, `buildCommand: "npm run vercel-build"` — tự chạy `prisma generate`, `prisma migrate deploy` và `next build`).
3. Thêm các Environment Variables trong **Settings → Environment Variables**:
   - `DATABASE_URL`: chuỗi PostgreSQL Production từ Bước 1
   - `SESSION_SECRET`: chuỗi ngẫu nhiên ≥ 32 ký tự
   - `APP_URL`: `https://vhhedu.tech`
   - `NEXT_PUBLIC_APP_URL`: `https://vhhedu.tech`
   - `NEXT_PUBLIC_DOMAIN`: `vhhedu.tech`
   - *(Tùy chọn khi bật tính năng)*: `GEMINI_API_KEY`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `RESEND_API_KEY`, `VIETQR_*`, `VNPAY_*`, `MOMO_*`, `STRIPE_*`.
4. Nhấn **Deploy**. Sau lần deploy đầu tiên, chạy 1 lần từ máy local trỏ `DATABASE_URL` production để seed 10 roles, 4 plans và 14 danh mục Blog:
   ```bash
   NODE_ENV=production DATABASE_URL="postgresql://..." npm run db:seed
   NODE_ENV=production DATABASE_URL="postgresql://..." npm run db:seed:blog
   ```
   *(Lưu ý: với `NODE_ENV=production`, script seed **chỉ** nạp dữ liệu danh mục hệ thống, không tạo dữ liệu mẫu Dev).*

## Bước 3 — Trỏ Domain `vhhedu.tech` trên Cloudflare (`vhhmmo@gmail.com`)
1. Trong **Vercel → Project Settings → Domains**, thêm `vhhedu.tech` và `www.vhhedu.tech`.
2. Đăng nhập **Cloudflare (`vhhmmo@gmail.com`) → Chọn zone `vhhedu.tech` → DNS → Records** và thêm 2 bản ghi theo giá trị Vercel hiển thị (thường là):
   - Type `A`, Name `@`, Content `76.76.21.21` (Proxy status: DNS only lúc cấp SSL, sau đó bật Proxied nếu muốn WAF).
   - Type `CNAME`, Name `www`, Content `cname.vercel-dns.com`.
3. Kiểm tra tại `https://vhhedu.tech/api/v1/health` → trả về `{"success":true,"data":{"status":"healthy","database":"connected"}}`.
