# EduSpace (`vhhedu.tech`) — Bộ Nhận Diện Thương Hiệu (`BRAND_IDENTITY.md`)

## 1. Ý tưởng cốt lõi: "Không gian Tri thức Tỏa sáng"
- **Biểu tượng (Logo Mark)**: Đôi cánh sách mở hiện đại (biểu trưng cho nền tảng sư phạm chuẩn BGD&ĐT) ôm trọn **ngôi sao 4 cánh ánh vàng** (biểu trưng cho Trí tuệ nhân tạo AI, sáng tạo và cảm hứng học tập).
- **Tính cách thương hiệu**: Tin cậy · Tinh gọn · Sáng sủa · Nhân văn · Thân thiện với giáo viên Việt Nam.

## 2. Tài nguyên đồ họa đã đồng bộ trên hệ thống
| Tài nguyên | Đường dẫn | Ứng dụng |
|---|---|---|
| Logo Biểu tượng Vector | `public/brand/logo-mark.svg` | Favicon, PWA icon, Avatar, Watermark |
| Favicon App Router | `src/app/icon.svg` | Tab trình duyệt (Chrome, Safari, Edge Retina) |
| Logo Ngang (Nền Sáng) | `public/brand/logo-horizontal.svg` | Header, Tài liệu in, Email, Press Kit |
| Logo Ngang (Nền Tối) | `public/brand/logo-horizontal-dark.svg` | Dark Mode, Slide nền đậm, Banner |
| Ảnh bìa Open Graph (1200×630) | `public/brand/og-cover.jpg` & `.webp` | Thẻ xem trước khi chia sẻ link lên Zalo, Facebook, LinkedIn |
| Web App Manifest | `public/manifest.webmanifest` | Cài đặt PWA / Thêm ra màn hình chính iOS & Android |
| Component React dùng chung | `src/components/brand/BrandLogo.tsx` | Đồng bộ Header, Footer, Workspace Sidebar, Auth, Admin |
| Trang Brand Guidelines công khai | `/brand` | Tải bộ SVG, sao chép mã màu HEX, xem mẫu ứng dụng |

## 3. Hệ thống Màu sắc (WCAG 2.2 AA)
- **Indigo Tri Thức (`--color-primary`)**: `#4F46E5` (Dark: `#6366F1`)
- **Cyan Công Nghệ (`--color-secondary`)**: `#0891B2` (Dark: `#22D3EE`)
- **Amber Khai Phóng (`--color-accent`)**: `#F59E0B` (Dark: `#FBBF24`)
- **Emerald Tiến Bộ (Success)**: `#10B981`
- **Rose Cảnh Báo (Danger)**: `#EF4444`
- **Nền & Văn bản**: Light Canvas `#F8FAFC` / Surface `#FFFFFF` / Ink `#0F172A` · Dark Canvas `#0A0F1E` / Surface `#111827`.

## 4. Bộ 3 Kiểu chữ tối ưu tiếng Việt
- **Tiêu đề & Wordmark**: `Be Vietnam Pro` (`--font-be-vietnam`, weights 500–800)
- **Nội dung & Dữ liệu**: `Inter` (`--font-inter`, weights 400–700)
- **Khu vực Học sinh & Trò chơi**: `Nunito` (`--font-nunito`, weights 500–800)

## 5. Điểm chạm đã đồng bộ toàn hệ thống
1. **Website UI**: Header, Footer, Workspace Sidebar, Login, Register, Forgot Password, Reset Password.
2. **White-label Admin (`/admin?tab=branding`)**: Xem trước logo trực tiếp theo thời gian thực khi đổi tên thương hiệu, URL logo tùy chỉnh hoặc mã màu HEX.
3. **SEO & Social Sharing (`src/app/layout.tsx`)**: Open Graph 1200×630, Twitter Card, SVG Favicon, `manifest.webmanifest`, `themeColor`.
4. **Email giao dịch & thông báo (`src/lib/adapters/index.ts`)**: Tự động bọc khung HTML có header gradient `EduSpace ✦` và chân trang pháp lý.
