# EduSpace — Đặc Tả Yêu Cầu Hệ Thống (`REQUIREMENTS.md`)

## 1. Yêu cầu chức năng theo phân hệ

### 1.1 Website công khai & CMS Landing Page
- **Landing Page 17 khu vực**: Header (Mega Menu, tìm kiếm, VI/EN, đăng nhập/đăng ký), Hero (kèm trải nghiệm tương tác), Thanh tìm kiếm thông minh đa loại, 7 khối showcase (Công cụ nổi bật, AI giáo viên, Học liệu mới, Trò chơi, STEAM, Sản phẩm bán chạy, Khóa học đề xuất), Lợi ích theo 4 nhóm người dùng, Thống kê thực tế từ DB, Đánh giá xác minh, Bảng so sánh 4 gói thành viên, FAQ, Đăng ký bản tin, Footer đầy đủ chính sách.
- **CMS động**: Admin chỉnh sửa nội dung (VI/EN), kéo-thả thứ tự, bật/tắt từng section trên Landing Page.
- **White-label Branding**: Admin cập nhật tên thương hiệu, logo, màu chủ đạo và thông tin doanh nghiệp không cần deploy lại.

### 1.2 Tài khoản, Xác thực & Phân quyền (10 vai trò)
- Đăng ký, đăng nhập, quên mật khẩu, đặt lại mật khẩu, xác thực email, OAuth (Google), quản lý phiên đăng nhập an toàn.
- 10 vai trò: `GUEST`, `STUDENT`, `TEACHER`, `PARENT`, `CREATOR`, `SCHOOL`, `EDITOR`, `MODERATOR`, `ADMIN`, `SUPER_ADMIN` theo mô hình Role + Permission (nhiều-nhiều).

### 1.3 Dashboard theo vai trò
- **Dashboard Giáo viên**: 15 widget (lời chào cá nhân hóa, tìm kiếm, công cụ hay dùng/yêu thích, tài liệu gần đây, lớp học, lịch dạy, bài cần chấm, hoạt động, thống kê HS, thông báo, dung lượng, AI Credit, gói thành viên, tạo nhanh 10 hành động). Hỗ trợ kéo-thả sắp xếp, ẩn/hiện widget lưu theo user.
- **Dashboard Học sinh / Phụ huynh / Creator / School / Admin**: Giao diện và điều hướng chuyên biệt theo vai trò.

### 1.4 Blog & SEO
- 25 tính năng: soạn thảo, bản nháp, lên lịch xuất bản, 14 danh mục, tag, tác giả, mục lục tự động, chèn ảnh/video/audio/bảng/KaTeX/file/game/bài tập, bình luận + kiểm duyệt, lịch sử phiên bản & khôi phục.
- SEO: slug thân thiện, metadata, Open Graph, sitemap XML động, canonical URL, JSON-LD.

### 1.5 E-commerce, Thanh toán & Gói thành viên SaaS
- E-commerce 21 tính năng (danh mục, lọc, giỏ hàng, yêu thích, coupon, flash sale, combo, tồn kho, đơn hàng, hoàn tiền, hóa đơn, email xác nhận).
- Sản phẩm số: cấp quyền tự động sau xác minh server-side, Signed URL có thời hạn, giới hạn lượt tải, quản lý license & phiên bản, watermark cá nhân hóa.
- 4 gói thành viên: `Free` (0đ, 20 AI credit, 1 lớp, 5 game, 500MB), `Basic` (49.000đ, 200 credit, 5 lớp, 50 game, 5GB), `Pro` (99.000đ, 1.000 credit, 30 lớp, 500 game, 30GB), `School` (tùy chỉnh).

### 1.6 Công cụ giáo dục, AI, Học liệu & Tương tác
- **25 Công cụ AI** (Gemini API + Provider Abstraction, streaming, structured output, trừ AI Credit trong transaction).
- **19 Công cụ xử lý tài liệu** (Word/PDF/PPTX/Excel, trộn nhiều mã đề, giấy khen hàng loạt, Mail Merge).
- **30 Tiện ích giảng dạy** (Classroom Screen toàn màn hình: vòng quay, chọn HS, chia nhóm, đồng hồ, đo độ ồn, điểm danh QR, bình chọn...).
- **Education Design Studio** (Canvas kéo-thả 18 loại ấn phẩm, 8 khổ giấy, xuất PDF/PNG/JPG).
- **Digital Resource Library** (15 tiêu chí lọc, 15 loại học liệu, 15 tính năng).
- **40 Trò chơi học tập** (Template-driven Game Engine + `/join`, `/play/[pin]` realtime).
- **Interactive Worksheet Builder** (17 dạng câu hỏi trên nền PDF/Word/ảnh, chấm tự động/thủ công/AI).
- **Classroom Management & Parent Portal** (6 phân hệ, khóa dữ liệu HS theo liên kết phụ huynh xác nhận).
- **STEAM Education Hub** (8 bước EDP, hồ sơ 18 mục, triển lãm có kiểm duyệt) & **LMS** (khóa học, video resume, chứng nhận).
- **Gamification an toàn trẻ em** (14 tính năng, giáo viên bật/tắt, không công khai xếp hạng tiêu cực).
- **Content Creator Marketplace** (10 bước đăng bán, hoa hồng, đối soát, rút tiền).

### 1.7 Admin Dashboard
- 40 phân hệ quản trị, 14 KPI thống kê thực tế, lọc ngày/tuần/tháng/năm, xuất Excel/CSV, Audit Log.

## 2. Yêu cầu phi chức năng (NFR)
- **Ngôn ngữ**: Mặc định Tiếng Việt (`vi`), hỗ trợ Tiếng Anh (`en`), kiến trúc i18n mở rộng.
- **Khả năng tiếp cận**: Chuẩn **WCAG 2.2 AA**, điều hướng bàn phím đầy đủ, skip-to-content, tỷ lệ tương phản chuẩn.
- **Responsive**: Desktop, Tablet, Mobile; hỗ trợ Light Mode & Dark Mode.
- **Hiệu suất**: Core Web Vitals tối ưu, code splitting, lazy loading, pagination, database indexes.
- **Định nghĩa Hoàn thành (DoD)**: Mỗi tính năng có đủ UI, nghiệp vụ, API, DB, Loading/Empty/Error State, RBAC, Zod Validation, Tests và Hướng dẫn sử dụng.
