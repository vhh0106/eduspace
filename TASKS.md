# EduSpace — Danh Sách Công Việc (`TASKS.md`)

> Quy ước trạng thái: `[x]` Hoàn thành · `[-]` Đang thực hiện · `[ ]` Chưa thực hiện

## Giai đoạn 1 — Phân tích, Khởi tạo Dự án, Design System, Database, Auth & RBAC
- [x] Khởi tạo kho mã nguồn `vhh0106/eduspace` trên GitHub và kết nối remote
- [x] Thiết lập PostgreSQL 16 cục bộ (`eduspace_dev`) cho môi trường phát triển
- [x] Hoàn thiện 12 tài liệu thiết kế & quản lý dự án (`docs/*`, `TASKS.md`, `CHANGELOG.md`, `DEVELOPMENT_STATUS.md`)
- [x] Khởi tạo dự án Next.js 15 App Router + TypeScript + Tailwind CSS + ESLint + Vitest
- [x] Cấu hình Prisma ORM + Schema Giai đoạn 1–2 + Migration `20261217022023_init` + Seed dữ liệu dev
- [x] Xây dựng Auth (Register, Login, Logout, Forgot Password, Session cookie HTTP-only) & 10-Role RBAC middleware
- [x] Xây dựng hệ thống Provider: Theme (Light/Dark + White-label), I18n (VI/EN), Toast Notification
- [x] Xây dựng bộ Component dùng chung chuẩn WCAG 2.2 AA (`src/components/ui/primitives.tsx`)
- [x] Xây dựng Giao diện chung: Header + Mega Menu, Footer, Sidebar, Dashboard Layout, Admin Layout, Global Search Command Palette (`⌘K`)

## Giai đoạn 2 — Landing Page CMS, User Profile, Dashboard Giáo viên & Admin Core
- [x] Landing Page 17 khu vực lấy dữ liệu thực từ PostgreSQL (hỗ trợ Admin chỉnh sửa nội dung, thứ tự, bật/tắt)
- [x] Trang Auth đầy đủ (`/login`, `/register`, `/forgot-password`)
- [x] Trang Hồ sơ người dùng (`/dashboard/profile`) & Điều hướng thông minh theo vai trò (`/dashboard`, `/teacher`, `/student`, `/parent`)
- [x] Dashboard Giáo viên (widget cấu hình lưu DB, 10 nút Tạo nhanh, lớp học & tài liệu thực từ PostgreSQL)
- [x] Admin Dashboard (Sidebar 40 phân hệ phân nhóm + Tổng quan KPI thực tế + Quản lý người dùng/10-Role RBAC + White-label Branding + Landing CMS + Audit Log)
- [x] Blog CMS & SEO đầy đủ (14 danh mục, CRUD bài viết, lịch sử phiên bản & khôi phục, bình luận + kiểm duyệt, lưu bài viết, mục lục tự động, `sitemap.xml`, `robots.txt`, Open Graph, Canonical URL, JSON-LD `Article`)

## Giai đoạn 3 — E-commerce, Thanh toán Server-side, Sản phẩm số & Deploy Production
- [x] Cấu hình deploy Hybrid (`vercel.json` vùng `sin1`, `vercel-build`, `Dockerfile`, `docs/DEPLOYMENT.md` cho Vercel + PostgreSQL Neon/Supabase + Cloudflare DNS/R2 `vhhedu.tech`)
- [x] E-commerce, Giỏ hàng DB, Mã giảm giá (`EDUSPACE20`, `GIAOVIEN50K`), Thanh toán xác minh Webhook HMAC-SHA256 phía máy chủ (VietQR/VNPay/MoMo/ZaloPay/Stripe), Sản phẩm số có License Key + Giới hạn lượt tải + Watermark, Nâng cấp gói & Sổ cái AI Credit trong ACID Transaction

## Giai đoạn 4 — 30 Tiện ích Lớp học & 19 Công cụ Xử lý Tài liệu
- [x] Bộ 30 Tiện ích Lớp học & Màn hình Điều khiển Toàn màn hình (`/classroom-screen`): Vòng quay may mắn, Chọn HS không lặp, Chia nhóm, Đồng hồ/Pomodoro, Bấm giờ, Bảng điểm đội, Bảng trắng Canvas (PNG), Xúc xắc/Đồng xu/Sinh số, Đèn giao thông, Đo độ ồn Web Audio API, Bình chọn/Exit Ticket, Word Cloud, Điểm danh & Sĩ số, Sơ đồ chỗ ngồi, Hộp quà bí mật, Bốc thăm câu hỏi, Nhạc nền, Bảng nội quy/Trình chiếu, Thời khóa biểu, Bảng nhiệm vụ
- [x] Bộ 19 Công cụ Xử lý Tài liệu (`/documents`): Trộn đề nhiều mã đề + Đáp án Excel (`.xlsx`) + tải Word (`.doc`), Gộp/Tách PDF thật bằng `pdf-lib`, Nhập/Xuất Bảng điểm Excel chuẩn Thông tư 22, Giấy khen hàng loạt & Mail Merge, Chuẩn hóa văn bản & Mục lục tự động

## Giai đoạn 5 — 25 Công cụ AI Giáo viên, Flashcard Builder & Interactive Worksheet
- [x] Bộ 25 Công cụ AI Giáo viên (`/ai`, `/api/v1/ai/generate`): Gemini API Provider Abstraction (`@google/genai`, `gemini-2.5-flash` + Sandbox Adapter minh bạch), trừ AI Credit nguyên tử trong PostgreSQL Transaction, lưu lịch sử `ai_generations` & xuất Word (`.doc`)
- [x] Flashcard Builder & Chế độ Học Lật Thẻ (`/api/v1/flashcards`, `flashcard_decks`, `flashcard_items`)
- [x] Interactive Worksheet Builder & Chấm tự động (`/api/v1/worksheets`, `/api/v1/worksheets/[id]/submit`, `interactive_worksheets`, `worksheet_submissions`)

## Giai đoạn 6 — Kho Học liệu Số & Education Design Studio
- [x] Digital Resource Library (`/resources`, `/api/v1/resources`, `/api/v1/resources/[id]/favorite`): lọc đa tiêu chí (môn, khối lớp, bộ sách, 15 loại học liệu, miễn phí/trả phí), yêu thích (`resource_favorites`), đếm lượt tải & đóng góp học liệu mới
- [x] Education Design Studio (`/design`, `/api/v1/designs`, `design_projects`): Canvas kéo-thả 18 loại ấn phẩm & 8 khổ giấy, thêm Văn bản/Khung/Nhãn/Công thức/QR, Khóa/Nhân bản/Undo/Redo, lưu PostgreSQL và xuất **PNG, JPG, PDF chất lượng in** (`pdf-lib`)

## Giai đoạn 7 — Hệ thống 40 Trò chơi Học tập & Thi đấu PIN Trực tuyến
- [x] Danh mục 40 mẫu Trò chơi Học tập (`GAMES_40_CATALOG`) trên 4 engine tương tác thật (`quiz`, `matching`, `word`, `box`) từ 1 bộ nội dung dùng chung (`/games`, `src/modules/games/GamesHubClient.tsx`)
- [x] Lưu trò chơi vào PostgreSQL (`game_activities`, `/api/v1/games`) & Mở phòng thi đấu mã PIN 6 số (`game_sessions`, `game_participants`, `/api/v1/games/sessions`, `/api/v1/games/sessions/[pin]`)
- [x] Cổng vào phòng học sinh (`/join`) & Phòng thi đấu trực tuyến (`/play/[pin]`) tính điểm streak phía máy chủ + tùy chọn ẩn/hiện bảng xếp hạng an toàn trẻ em

## Giai đoạn 8 — Quản lý Lớp học, Học sinh, Điểm danh, Bảng điểm & Kết nối Phụ huynh
- [x] CSDL PostgreSQL (`20261217084307_phase8_classroom_management`): `classroom_members`, `attendance_records`, `classroom_assignments`, `assignment_submissions`, `student_reward_logs`
- [x] Không gian Quản lý Lớp học (`/teacher/classes`, `/api/v1/classrooms`, `/api/v1/classrooms/[id]`): Tạo lớp & mã lớp `EDU-XXXX`, thêm/nhập danh sách học sinh + gắn tài khoản, Điểm danh theo ngày, Giao bài tập (hệ số 1/2/3), Chấm điểm & phản hồi, Bảng điểm tự tính ĐTB trọng số + Xuất Excel (`.xlsx`), Khen thưởng huy hiệu tích cực (ACID Transaction)
- [x] Cổng Phụ huynh xác minh phía máy chủ (`/parent`, `/api/v1/parent/children`): Cô lập dữ liệu chặt chẽ theo `status = VERIFIED`, hiển thị tỷ lệ chuyên cần, ĐTB trọng số, bài tập đã chấm, huy hiệu khen thưởng và gửi yêu cầu liên kết tài khoản con

## Giai đoạn 9 — STEAM Education Hub, LMS & Gamification An Toàn Trẻ Em
- [x] CSDL PostgreSQL (`20261217085419_phase9_steam_lms_gamification`) & Seed (`prisma/seed-lms.ts`): `steam_submissions`, `course_sections`, `course_lessons`, `course_enrollments`, `lesson_progress`, `student_gamification`, `xp_events`, `user_badges`
- [x] STEAM Education Hub (`/steam`, `/steam/[slug]`, `/api/v1/steam/submissions`): Bộ lọc đa tiêu chí (cấp học, trụ cột S-T-E-A-M, độ khó, thời lượng, chi phí, cá nhân/nhóm), nhật ký 8 bước Engineering Design Process tự lưu nháp, bộ lọc bảo vệ thông tin cá nhân trẻ em & Triển lãm sản phẩm có hàng chờ kiểm duyệt của giáo viên
- [x] Hệ thống Khóa học LMS (`/courses`, `/courses/[slug]`, `/api/v1/courses/[slug]`): Ghi danh miễn phí / xác minh quyền sở hữu trả phí (`entitlements`), trình học Video/Bài đọc/Quiz chấm điểm phía máy chủ, lưu vị trí đang học, tính tiến độ & cấp mã Chứng nhận hoàn thành (`EDU-CERT-XXXXXXXX`) in PDF
- [x] Không gian Gamification An toàn Trẻ em (`/student`, `/api/v1/gamification/me`): Hệ thống XP nguyên tử không trùng lặp (`xp_events`), Cấp độ, Xu học tập, Chuỗi ngày học không tạo áp lực, Nhiệm vụ hằng ngày, Bộ sưu tập huy hiệu & Tùy chỉnh Avatar mở khóa theo cấp độ

## Giai đoạn 10 — Content Creator Marketplace & Cộng đồng Giáo viên
- [x] CSDL PostgreSQL (`20261218033044_phase10_marketplace_community`): `creator_profiles`, `creator_followers`, `creator_listings`, `creator_commissions`, `creator_payouts`, `community_topics`, `community_replies`, `community_topic_likes`
- [x] Creator Studio (`/creator`, `/api/v1/creator/me`, `/api/v1/creator/listings`, `/api/v1/creator/payouts`): Đăng ký Creator (tự gán vai trò `CREATOR`), quy trình đăng bán 10 bước bắt buộc xác nhận bản quyền, hàng chờ kiểm duyệt Admin tự xuất bản thành sản phẩm thật trên `/shop`, tự động ghi nhận hoa hồng 80%/20% ngay trong ACID Billing Transaction (`src/modules/ecommerce/billing.ts`) và đối soát rút tiền chống rút vượt số dư
- [x] Cửa hàng tác giả công khai (`/creators/[slug]`, `/api/v1/creators/[slug]/follow`) & Diễn đàn Cộng đồng Giáo viên (`/community`, `/api/v1/community`, `/api/v1/community/[id]`): 6 chuyên mục sư phạm, tìm kiếm, thảo luận, bình luận, thích nguyên tử & đánh dấu đã giải quyết

## Giai đoạn 11 — Các Phân hệ Mở rộng (Virtual Lab, AI Chat With PDF, Certificates, QR & Help Center)
- [x] CSDL PostgreSQL (`20261218035112_phase11_extensions`): `qr_links`, `issued_certificates`, `pdf_chat_sessions`, `support_tickets`
- [x] Trung tâm Công cụ & Bộ mở rộng Tương tác (`/tools`):
  - **Phòng Thí nghiệm Ảo (Virtual Lab)**: 3 mô phỏng Vật lý/Hóa học thời gian thực (Định luật Ohm `I = U/R` bóng đèn phát sáng, Con lắc đơn `T = 2π√(L/g)` trên Trái Đất/Mặt Trăng/Sao Hỏa, Thang đo pH & Quỳ tím 0–14)
  - **AI Chat With PDF** (`/api/v1/ai/chat-pdf`): Nạp tài liệu, hỏi đáp bằng Gemini `gemini-2.5-flash` (hoặc Sandbox Adapter), trừ 1 AI Credit nguyên tử & lưu phiên hỏi đáp
  - **Tạo & Xác thực Chứng nhận** (`/api/v1/certificates`): Cấp hàng loạt chứng nhận có mã xác thực `EDU-AWARD-XXXXXXXX`, xuất PDF khổ A4 ngang (`pdf-lib`) & tra cứu xác thực công khai
  - **Trình tạo & Quản lý Mã QR** (`/api/v1/qr-codes`, `/q/[shortCode]`): Sinh mã QR PNG sắc nét, rút gọn link & tự động đếm lượt quét thực tế
- [x] Trung tâm Trợ giúp & Hỗ trợ Khách hàng (`/help`, `/api/v1/support/tickets`): Tra cứu FAQ thông minh, gửi phiếu yêu cầu hỗ trợ lưu PostgreSQL & bảng phản hồi/giải quyết cho Quản trị viên
