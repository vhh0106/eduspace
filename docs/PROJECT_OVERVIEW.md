# EduSpace — Tổng Quan Dự Án (`PROJECT_OVERVIEW.md`)

## 1. Tầm nhìn & Mục tiêu
**EduSpace** (domain chính thức: **`vhhedu.tech`**) là hệ sinh thái giáo dục trực tuyến toàn diện xây dựng theo mô hình **Modern Education SaaS**, kết hợp:
- **LMS & Quản lý lớp học** (Classroom, Student Portfolio, Parent Portal, Courses)
- **AI Education & Công cụ giảng dạy** (25 công cụ AI Gemini, 19 công cụ xử lý tài liệu, 30 tiện ích lớp học, Education Design Studio)
- **Học tập tương tác & STEAM** (40 trò chơi học tập template-driven, Interactive Worksheet Builder, STEAM Hub theo quy trình 8 bước EDP, Thi đấu trực tuyến realtime)
- **Thư viện học liệu & Marketplace** (Digital Resource Library, Content Creator Store, E-commerce sản phẩm số & vật lý, Gói thành viên SaaS)
- **White-label & Đa ngôn ngữ**: Cho phép Quản trị viên đổi tên thương hiệu, logo, bảng màu và thông tin doanh nghiệp ngay trong Admin; hỗ trợ mặc định **Tiếng Việt (`vi`)**, **Tiếng Anh (`en`)** và kiến trúc i18n mở rộng.

## 2. Đối tượng phục vụ
| Đối tượng | Giá trị cốt lõi |
|---|---|
| **Giáo viên** | Giảm 70% thời gian soạn giáo án, đề thi, phiếu học tập, trò chơi & quản lý lớp học; không cần am hiểu kỹ thuật |
| **Học sinh** | Học qua trò chơi, bài tập tương tác, dự án STEAM và gamification tích cực, an toàn |
| **Phụ huynh** | Theo dõi minh bạch điểm danh, bài tập, tiến bộ và nhận xét của đúng con em mình |
| **Content Creator** | Đăng bán học liệu số, theo dõi doanh thu, hoa hồng và đối soát rút tiền |
| **Trường học / Trung tâm** | Quản trị đa lớp học, phân quyền đồng giáo viên, hạn mức AI/lưu trữ theo tổ chức (`organization_id`) |
| **Quản trị viên** | Điều hành 40 phân hệ vận hành, CMS Landing Page động, kiểm duyệt nội dung và báo cáo doanh thu |

## 3. Cấu trúc 5 trụ cột (19 phân hệ)
1. **Website công khai**: Landing Page (17 khối CMS động), Blog & Kiến thức, Giới thiệu & Liên hệ.
2. **Không gian giáo dục**: Quản lý lớp học, Thư viện học liệu, Khóa học LMS, Quản lý học sinh.
3. **Công cụ & AI**: 25 công cụ AI giáo viên, 19 công cụ xử lý tài liệu, Education Design Studio, 30 tiện ích giảng dạy.
4. **Học tập tương tác**: 40 trò chơi học tập, Bài tập tương tác (Interactive Worksheet), STEAM Hub, Thi đấu trực tuyến (`/join`, `/play/[pin]`).
5. **Thương mại & Quản trị**: Cửa hàng E-commerce, 4 gói thành viên SaaS, Admin Dashboard 40 mục, Báo cáo doanh thu.

## 4. Nguyên tắc kỹ thuật & thương mại
- **Modular Monolith**: Triển khai tinh gọn trên Next.js App Router + PostgreSQL + Prisma + Cloudflare R2; phân tách rõ ranh giới module để dễ tách microservice/worker khi lưu lượng tăng.
- **Không nút bấm giả**: Mọi tính năng công khai đều có DB, API, validation, phân quyền và xử lý lỗi thật; các mục thuộc giai đoạn sau được đánh dấu rõ trạng thái phát triển (feature-flagged).
- **An toàn thanh toán & dữ liệu trẻ em**: Xác minh thanh toán/webhook 100% ở server; phụ huynh chỉ truy cập học sinh đã xác nhận liên kết; gamification không công khai xếp hạng tiêu cực.

## 5. Phụ thuộc & Chi phí dịch vụ bên ngoài dự kiến
| Dịch vụ | Vai trò | Chế độ mặc định giai đoạn đầu | Chi phí dự kiến khi vận hành |
|---|---|---|---|
| **Cloudflare** (`vhhedu.tech`, DNS, CDN, R2) | Domain, WAF, lưu trữ file Signed URL | Adapter local + sẵn sàng R2 | R2 miễn phí 10GB/tháng, sau đó ~$0.015/GB |
| **PostgreSQL** (Neon / Supabase / VPS) | Cơ sở dữ liệu chính + Full-Text Search | PostgreSQL cục bộ / Docker | Miễn phí tầng Dev, ~$19–$25/tháng Production |
| **Gemini API** (`@google/genai`) | 25 công cụ AI giáo viên | Mock/Sandbox adapter nếu thiếu key | Pay-as-you-go theo token (giới hạn bởi AI Credit) |
| **Cổng thanh toán** (VietQR, VNPay, MoMo, ZaloPay, Stripe) | E-commerce & Subscription | Sandbox/Adapter xác minh server-side | Phí giao dịch 1%–3% tùy cổng đã đăng ký |
| **Email** (Resend / SMTP) | Xác thực email, đơn hàng, nhắc hạn | Console/Log adapter ở Dev | Miễn phí 3.000 email/tháng (Resend) |
| **Redis** (Upstash / self-hosted) | Cache, Rate Limit phân tán, Job Queue | In-memory/DB fallback ở GĐ 1 | Miễn phí tầng Dev, ~$10/tháng khi mở rộng |
