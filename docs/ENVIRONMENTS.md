# Kiến trúc 2 Môi trường: Dev (`dev.vhhedu.tech`) & Production (`www.vhhedu.tech`)

EduSpace áp dụng quy trình tách biệt hoàn toàn **mã nguồn, cơ sở dữ liệu, tên miền và biến môi trường** giữa môi trường phát triển/kiểm thử (**Dev**) và môi trường vận hành chính thức (**Production**) với **chi phí 0đ phát sinh thêm** nhờ tận dụng Neon Database Branching + Vercel Preview + Cloudflare DNS.

## 1. Bảng so sánh 2 môi trường

| Thành phần | Môi trường **DEV (Staging)** | Môi trường **PRODUCTION (Chính thức)** |
|---|---|---|
| **Git Branch** | `dev` | `main` |
| **Tên miền** | `https://dev.vhhedu.tech` | `https://www.vhhedu.tech` (`vhhedu.tech` redirect 308) |
| **Vercel Environment** | **Preview** (gắn nhánh `dev`) | **Production** (gắn nhánh `main`) |
| **PostgreSQL (Neon)** | Nhánh DB **`dev`** (tách biệt dữ liệu hoàn toàn) | Nhánh DB **`main`** (dữ liệu người dùng thật) |
| **Banner cảnh báo** | Có thanh màu hổ phách `MÔI TRƯỜNG DEV` ở đầu trang | Không hiển thị |
| **SEO / Google Index** | **Chặn tuyệt đối** (`X-Robots-Tag: noindex`, `robots.txt Disallow: /`) | Cho phép Index (`sitemap.xml`, Open Graph, JSON-LD) |
| **Dữ liệu mẫu (`SEED_SAMPLE_DATA`)** | `true` (tự tạo tài khoản test `admin@eduspace.local`, `teacher@eduspace.local`...) | `false` (tuyệt đối không tạo tài khoản mẫu) |
| **Thanh toán & Email** | `SANDBOX_ADAPTER` (test thoải mái không mất tiền) | Key thật khi kích hoạt |

## 2. Quy trình phát triển chuẩn (Dev → Prod)

```text
1. Phát triển tính năng mới trên nhánh `dev` (hoặc tạo nhánh feature từ `dev`)
2. Push lên `origin dev`
   ├─ GitHub Actions tự chạy `typecheck`, `lint`, `build`
   └─ Vercel tự deploy lên https://dev.vhhedu.tech (chạy migration trên Neon DB nhánh `dev`)
3. Kiểm thử thực tế giao diện, phân quyền, thanh toán Sandbox trên https://dev.vhhedu.tech
4. Khi mọi thứ ổn định → Tạo Pull Request `dev` → `main` trên GitHub và Merge
   └─ Vercel tự động chạy migration an toàn trên Neon DB `main` và phát hành lên https://www.vhhedu.tech
```

## 3. Hướng dẫn hoàn tất liên kết Dev trong 2 phút

### Bước A — Tạo nhánh Database `dev` trên Neon (30 giây, miễn phí)
1. Vào **Neon Console** → mở Project `eduspace` → chọn mục **Branches** ở menu trái.
2. Nhấn **Create branch**:
   - **Branch name**: `dev`
   - **Parent branch**: `main` (chọn *Schema only* hoặc *Head* để copy cấu trúc bảng).
3. Nhấn **Create** → sao chép chuỗi **Connection String** của nhánh `dev` (khác hoàn toàn chuỗi `main`).

### Bước B — Gắn biến môi trường riêng cho Preview (Dev) trên Vercel (1 phút)
1. Mở Project **`eduspace`** trên **Vercel** → **Settings → Environment Variables**.
2. Kiểm tra các biến hiện có chỉ tick ở **Production** (bỏ tick Preview ở `DATABASE_URL` và `SESSION_SECRET` cũ).
3. Thêm bộ biến mới và **chỉ tick `Preview`** (hoặc chọn nhánh cụ thể `dev`):
   - `DATABASE_URL` = *(chuỗi Neon nhánh `dev` ở Bước A)*
   - `SESSION_SECRET` = *(1 chuỗi ngẫu nhiên ≥ 32 ký tự khác bản Production)*
   - `NEXT_PUBLIC_APP_ENV` = `development`
   - `APP_URL` = `https://dev.vhhedu.tech`
   - `NEXT_PUBLIC_APP_URL` = `https://dev.vhhedu.tech`
   - `NEXT_PUBLIC_DOMAIN` = `dev.vhhedu.tech`
   - `SEED_SAMPLE_DATA` = `true`
   - *(Tùy chọn)* `GEMINI_API_KEY` = key test riêng hoặc để trống để test Sandbox.

### Bước C — Gắn domain `dev.vhhedu.tech` vào nhánh `dev` trên Vercel (30 giây)
*(Bản ghi DNS `CNAME dev.vhhedu.tech → 688bbce537b579d9.vercel-dns-017.com` đã được cấu hình sẵn trên Cloudflare.)*
1. Vào **Vercel → Settings → Domains** → nhấn **Add** → nhập **`dev.vhhedu.tech`**.
2. Nhấn **Edit** ở dòng `dev.vhhedu.tech` → mục **Git Branch** chọn **`dev`** → **Save**.
3. Từ giờ mọi lần push vào `dev` sẽ tự cập nhật `https://dev.vhhedu.tech`, còn `main` luôn ổn định cho người dùng thật tại `https://www.vhhedu.tech`!
