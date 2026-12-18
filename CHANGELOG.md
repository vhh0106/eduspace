# Changelog — EduSpace (`vhhedu.tech`)

Tất cả các thay đổi đáng chú ý của dự án được ghi nhận tại đây theo chuẩn Keep a Changelog.

## [2.4.1] - 2026-12-18

### Added — Bắt buộc Số Zalo khi mua tài khoản & Bàn giao 3 kênh (Tài khoản đã mua / Zalo / Gmail)
- **Bắt buộc nhập Số Zalo Việt Nam khi mua hàng (`/shop`, `/checkout`, `POST /api/v1/orders`)**:
  - Thêm kiểm tra định dạng SĐT Zalo Việt Nam (`src/modules/ecommerce/zalo-helper.ts`) cả phía trình duyệt lẫn máy chủ (Zod schema).
  - Lưu có cấu trúc `Zalo: <sđt> | <ghi chú>` vào đơn hàng không cần thêm migration mới.
- **Nút Bàn giao 3 kênh cho từng đơn hàng trong Admin (`/admin?tab=orders`, `/api/v1/admin/orders/deliver`, `OrderDeliveryModal.tsx`)**:
  - Hiển thị huy hiệu **Zalo** có thể bấm mở trực tiếp `https://zalo.me/<sđt>`, ghi chú khách hàng và trạng thái số tài khoản đã bàn giao ngay trên bảng đơn hàng.
  - Mở hộp thoại **Bàn giao tài khoản** với 3 lựa chọn 1 chạm:
    1. **Gửi thẳng vào "Tài khoản đã mua" (`/orders`)**: Lưu thông tin tài khoản vào `account_stocks` (`SOLD`) gắn với đơn hàng/người mua + gửi thông báo trong ứng dụng dẫn thẳng tới `/orders`.
    2. **Mở Zalo & Chép tin**: Tự sao chép mẫu tin nhắn bàn giao đầy đủ vào clipboard, mở thẳng cuộc trò chuyện Zalo của khách và đồng bộ vào `/orders`.
    3. **Gửi qua Gmail**: Gửi email HTML có thương hiệu EduSpace qua Resend trực tiếp tới Gmail khách hàng và đồng bộ vào `/orders`.

## [2.4.0] - 2026-12-18

### Changed & Added — Toàn bộ Công cụ Giáo dục Miễn phí 100% + Cửa hàng Tài khoản AI & MMO
- **Tắt hệ thống AI Credit**: Miễn phí 100% toàn bộ công cụ AI, Studio Đề 7991, Giáo án 4 Thông tư, PowerPoint, Flashcard, Worksheet (vẫn giữ Zero-Cost Guard bảo vệ trần 200 req/ngày).
- **Kho tài khoản AI & MMO (`/shop`, `/orders`, `/admin?tab=products`)**: Migration `20261218160005_mmo_account_store_free_tools` bổ sung bảng `account_stocks` và các trường bán sỉ/bảo hành; nạp sẵn 45 gói tài khoản AI, Design, Học tập, VPN & Giải trí + mã `MMO10`; bảng giá gọn kèm mua nhanh 1 chạm VietQR tự động kiểm tra giao dịch mỗi 4 giây & tự động trả tài khoản từ kho (`AccountStock`).

## [2.3.0] - 2026-12-18

### Added — Bộ Nhận diện Thương hiệu EduSpace (`/brand`, `BRAND_IDENTITY.md`)
- Thiết kế biểu tượng vector "Trang sách mở + Ngôi sao AI 4 cánh" (`logo-mark.svg`, `logo-horizontal.svg`, `logo-horizontal-dark.svg`, `icon.svg`, `og-cover.jpg/.webp`, `manifest.webmanifest`) và đồng bộ `BrandLogo` toàn hệ thống (Header, Footer, Workspace, Auth, Admin Live Preview, Email Resend HTML).

## [2.2.0] - 2026-12-18

### Added — Tích hợp trọn bộ công cụ từ `vhh0106/TaoDeKiemTra` vào `/exam-studio`
- **Studio Khảo thí CV 7991 & Hồ sơ Chuyên môn (`/exam-studio`, `/api/v1/ai/studio`, `/api/v1/ai/export-pptx`)**:
  1. **Tạo Đề Kiểm Tra Chuẩn CV 7991 (5 phần + Kiểm định 12 tiêu chí)**: Tự động sinh trọn bộ Đề kiểm tra, Đáp án, Hướng dẫn chấm, Ma trận và Bản đặc tả; hỗ trợ 4 dạng câu hỏi CV 7991 + 4 mức nhận thức + tải file `.docx`/`.txt` tham chiếu (`mammoth`); hiển thị công thức Toán KaTeX; xuất Word `.doc` có bảng & công thức Cambria Math; liên thông 1-click sang Trộn Nhiều Mã Đề (`/documents`).
  2. **Soạn Giáo án CV 5512 / CV 2345 Tích hợp 4 Thông tư Bộ GD&ĐT**: Công tắc chọn chuẩn mã Năng lực số (`TT 02/2025` & `CV 3456`), An toàn mạng (`CV 6206` ATM1–ATM8), Giáo dục AI (`QĐ 2422` & `CV 5588`), Lồng ghép GDQP&AN (`TT 08/2024`); xuất Word `.doc` & nút 1-click tạo Slide PowerPoint.
  3. **Thiết kế & Xuất Slide PowerPoint Thật (`.pptx`)**: AI sinh JSON slide (Bìa, Mục tiêu, Khởi động, Khám phá, Quiz 2×2, Vận dụng + Speaker Notes), xem trước 16:9 với 4 bảng màu (`mint`, `ocean`, `purple`, `amber`) và xuất file `.pptx` thật phía máy chủ bằng `pptxgenjs` (`/api/v1/ai/export-pptx`).
  4. **Nhận xét Học bạ Hàng loạt (Excel VNEDU/SMAS) & Phân tích Phổ điểm**: Viết nhận xét cá nhân hóa chuẩn TT27/TT22 không lặp mẫu (tối đa 60 HS/lượt) xuất `.xlsx`; tính tức thì ĐTB, Trung vị, Độ lệch chuẩn, biểu đồ cột phổ điểm và AI lập kế hoạch phụ đạo 4 tuần.
  5. **Hồ sơ Chuyên môn & Nâng cấp Giáo án Word (`.docx`)**: Đọc giáo án/đề cũ `.docx` bằng `mammoth` để nâng cấp chèn mã Thông tư mới; lập Kế hoạch dạy học PL1/PL3, Sáng kiến kinh nghiệm (SKKN 3 chế độ) và Kịch bản Sinh hoạt lớp / Họp phụ huynh.
- **Nâng cấp hiển thị Toán học & Word Export**: Tích hợp `katex/dist/katex.min.css` toàn hệ thống và nâng cấp `MarkdownView` + `markdownToWordHtml` hỗ trợ inline/display LaTeX và Cambria Math.
- **Tích hợp điều hướng & Kiểm thử**: Đưa `/exam-studio` lên Mega Menu (`SiteHeader`), Footer, Teacher Dashboard, AI Studio CTA và Global Search; bổ sung 8 kiểm thử mới trong `src/tests/eduai-studio.test.ts` (**44/44 tests đạt**, `next build` thành công 100%).

## [2.0.0] - 2026-12-18

### Changed & Improved — Tinh gọn sản phẩm & Nâng tầm công cụ cốt lõi
- **Xóa sạch trang giữ chỗ & liên kết lỗi/trùng lặp**: Dọn bỏ 11 route placeholder cũ trong `src/app/[module]/page.tsx`, xóa các nút mạng xã hội trỏ vòng về trang chủ ở Footer, sửa toàn bộ nút Tạo nhanh bị trỏ vòng ở Teacher Dashboard (`/teacher`) và bổ sung đủ 4 mục pháp lý (`#privacy`, `#terms`, `#payment`, `#refund`) tại `/help`.
- **AI Studio Giáo viên (`/ai`)**: Tinh gọn từ 25 ô chung chung thành **8 AI Studio Chuyên sâu** (Giáo án CV 5512, Đề kiểm tra CV 7991, Phiếu phân hóa 3 mức, Nhận xét TT22, Slide, Rubric, Tiếng Anh CEFR, Dự án STEAM) kèm bộ tham số sư phạm riêng, nút gợi ý 1 chạm, trình hiển thị Markdown an toàn (`MarkdownView`), chế độ sửa trực tiếp, xuất Word định dạng chuẩn và nút **1-Click "Chuyển sang Trộn mã đề →"** liên thông trực tiếp sang `/documents`.
- **Trộn Đề & PDF Pro (`/documents`)**: Xóa bỏ các mục giả/chưa hoạt động và các tab trùng lặp với `/teacher/classes` & `/tools`; nâng cấp **Trộn Đề Kiểm Tra Pro** (nhận đề từ AI, tùy biến tiêu đề trường/kỳ thi, xem trước chuẩn A4, xuất file Word từng mã đề hoặc gộp tất cả mã đề + bảng đáp án Excel) và bổ sung **Sắp xếp trang PDF** & **Đóng dấu bản quyền Watermark PDF** bằng `pdf-lib`.
- **Classroom Screen Pro (`/classroom-screen`)**: Gom 30 nút rải rác thành **8 tiện ích trình chiếu cỡ lớn** tối ưu máy chiếu lớp học (Vòng quay không gọi lặp lại tự lưu danh sách lớp, Chia nhóm & Sơ đồ chỗ ngồi, Đồng hồ vòng tiến độ SVG & Pomodoro + Bấm giờ, Bảng điểm đội nhóm tự lưu, Bảng trắng có Tẩy/Kẻ ô/Hoàn tác, Đèn lớp & Đo độ ồn Micro, Xúc xắc/Xu/Số/9 Hộp bí mật, Bảng trình chiếu chữ lớn & Exit Ticket).
- **Game Arena (`/games`)**: Nổi bật **4 Chế độ Chơi Chính** (Speed Quiz đếm giờ + điểm tốc độ, Ghép cặp nhanh, Giải mã từ có gợi ý, Mở hộp bí mật), bổ sung hiệu ứng âm thanh Web Audio có nút tắt tiếng và thu gọn 40 chủ đề mẫu vào thư viện tìm kiếm gọn gàng.
- **Tối ưu điều hướng & Landing Page**: Giảm thanh Header từ 9 mục xuống **6 mục chính** với Mega Menu trực quan; Landing Page tự động ẩn các khối danh mục chưa có dữ liệu trên DB Production sạch để tránh khoảng trống thừa.
- **Kiểm định**: `tsc --noEmit` (0 lỗi), `next lint` (0 lỗi), `vitest run` (**33/33 tests đạt**), `next build` (**94 routes thành công**).

## [1.0.0] - 2026-12-18

### Added
- **Giai đoạn 11 — Các Phân hệ Mở rộng (`/tools`, `/q/[shortCode]`, `/help`)**: Migration `20261218035112_phase11_extensions` bổ sung `qr_links`, `issued_certificates`, `pdf_chat_sessions`, `support_tickets`.
- **Phòng Thí nghiệm Ảo (Virtual Lab)**: 3 mô phỏng khoa học tương tác trực tiếp (Định luật Ohm `I = U/R` với bóng đèn phát sáng động, Con lắc đơn `T = 2π√(L/g)` trên Trái Đất/Mặt Trăng/Sao Hỏa, và Thang đo pH 0–14).
- **AI Chat With PDF (`/api/v1/ai/chat-pdf`)**: Hỏi đáp trực tiếp trên nội dung tài liệu bằng Gemini `gemini-2.5-flash` (hoặc Sandbox Adapter), trừ 1 AI Credit nguyên tử và lưu phiên hội thoại trong PostgreSQL.
- **Certificate Builder & Verifier (`/api/v1/certificates`)**: Cấp hàng loạt chứng nhận có mã xác thực `EDU-AWARD-XXXXXXXX`, xuất PDF khổ A4 ngang (`pdf-lib`) và tra cứu xác thực công khai.
- **QR Generator & Scan Tracker (`/api/v1/qr-codes`, `/q/[shortCode]`)**: Sinh mã QR PNG bằng thư viện `qrcode`, rút gọn liên kết và tự động đếm lượt quét thực tế.
- **Help Center & Support Tickets (`/help`, `/api/v1/support/tickets`)**: Tra cứu FAQ, gửi phiếu yêu cầu hỗ trợ lưu PostgreSQL và xử lý/phản hồi cho Quản trị viên.
- Bộ test `src/tests/phase11-extensions.test.ts` (tổng **33/33 tests đạt**, **90 routes build thành công** — hoàn tất 11/11 giai đoạn).

## [0.10.0] - 2026-12-18

### Added
- **Kiến trúc 2 Môi trường Dev & Production**: Tách biệt hoàn toàn nhánh `dev` (`https://dev.vhhedu.tech` + Neon DB `dev` + `X-Robots-Tag: noindex` + Banner Dev) và `main` (`https://www.vhhedu.tech` + Neon DB `production` + Gemini `LIVE`), bổ sung GitHub Actions CI (`.github/workflows/ci.yml`) và `docs/ENVIRONMENTS.md`.
- **Giai đoạn 10 — Content Creator Marketplace (`/creator`, `/creators/[slug]`)**: Migration `20261218033044_phase10_marketplace_community` bổ sung `creator_profiles`, `creator_followers`, `creator_listings`, `creator_commissions`, `creator_payouts`; quy trình đăng bán 10 bước bắt buộc xác nhận bản quyền, phê duyệt Admin tự xuất bản lên `/shop`, ghi nhận hoa hồng 80%/20% nguyên tử ngay trong `fulfillOrderPayment`, và rút tiền đối soát ACID chống rút vượt số dư.
- **Cộng đồng Giáo viên (`/community`)**: Bảng `community_topics`, `community_replies`, `community_topic_likes`; 6 chuyên mục sư phạm, tìm kiếm, bình luận, thích nguyên tử & đánh dấu đã giải quyết.
- Bộ test `src/tests/phase10-marketplace-community.test.ts` (tổng 31/31 tests đạt, 83 routes build thành công).

## [0.9.0] - 2026-12-17

### Added
- **Giai đoạn 9 — STEAM Education Hub (`/steam`, `/steam/[slug]`, `/api/v1/steam/submissions`)**: Migration `20261217085419_phase9_steam_lms_gamification` và seed `prisma/seed-lms.ts`; bộ lọc đa tiêu chí (cấp học, S-T-E-A-M, độ khó, thời lượng, chi phí, nhóm), nhật ký 8 bước Engineering Design Process (tự lưu bản nháp), bộ lọc bảo vệ dữ liệu cá nhân trẻ em và Triển lãm sản phẩm có kiểm duyệt giáo viên.
- **Hệ thống Khóa học LMS (`/courses`, `/courses/[slug]`, `/api/v1/courses/[slug]`)**: Ghi danh miễn phí hoặc xác minh quyền `entitlements` cho khóa trả phí, học Video/Bài đọc/Quiz chấm điểm phía máy chủ, lưu vị trí đang học, theo dõi tiến độ và cấp mã Chứng nhận hoàn thành (`EDU-CERT-XXXXXXXX`) in PDF.
- **Gamification An toàn Trẻ em (`/student`, `/api/v1/gamification/me`)**: Hệ thống XP nguyên tử không trùng lặp (`xp_events`), Cấp độ, Xu, Chuỗi ngày học khích lệ tích cực, Nhiệm vụ hằng ngày, Huy hiệu và Tùy chỉnh Avatar mở khóa theo cấp độ.
- Bộ test `src/tests/phase9-steam-lms-gamification.test.ts` (tổng 29/29 tests đạt, 74 routes build thành công).

## [0.8.0] - 2026-12-17

### Added
- **Giai đoạn 8 — Quản lý Lớp học (`/teacher/classes`)**: Migration `20261217084307_phase8_classroom_management` bổ sung `classroom_members`, `attendance_records`, `classroom_assignments`, `assignment_submissions`, `student_reward_logs`; API `/api/v1/classrooms` và `/api/v1/classrooms/[id]` (kiểm tra quyền sở hữu lớp phía máy chủ); quản lý danh sách học sinh, điểm danh theo ngày, giao bài tập hệ số 1/2/3, chấm điểm, sổ điểm ĐTB trọng số xuất Excel (`.xlsx`) và khen thưởng huy hiệu tích cực trong ACID Transaction.
- **Cổng Phụ huynh xác minh (`/parent`, `/api/v1/parent/children`)**: Cô lập quyền truy cập phía máy chủ chỉ cho phép phụ huynh xem dữ liệu của học sinh có liên kết `VERIFIED`, hiển thị tỷ lệ chuyên cần, điểm trung bình hệ số, bài tập đã chấm và huy hiệu khen thưởng thực tế.
- Bộ test `src/tests/phase8-classrooms.test.ts` (tổng 26/26 tests đạt, 67 routes build thành công).

## [0.7.0] - 2026-12-17

### Added
- **Giai đoạn 7 — 40 Trò chơi Học tập Tương tác (`/games`)**: Migration `20261217083438_phase7_games_engine` bổ sung `game_activities`, `game_sessions`, `game_participants`; danh mục đầy đủ 40 mẫu trò chơi (`GAMES_40_CATALOG`) vận hành trên 4 engine tương tác trực tiếp (`quiz`, `matching`, `word`, `box`) từ 1 bộ nội dung dùng chung và modal tạo bộ trò chơi lưu PostgreSQL.
- **Thi đấu trực tuyến mã PIN 6 số (`/join`, `/play/[pin]`)**: API `/api/v1/games`, `/api/v1/games/sessions`, `/api/v1/games/sessions/[pin]` chấm điểm & thưởng chuỗi streak phía máy chủ, tự động cập nhật phòng thi đấu và hỗ trợ tùy chọn bật/tắt bảng xếp hạng công khai an toàn trẻ em.
- Bộ test `src/tests/phase7-games.test.ts` (tổng 24/24 tests đạt, 63 routes build thành công).

## [0.6.0] - 2026-12-17

### Added
- **Giai đoạn 6 — Digital Resource Library (`/resources`)**: Migration `20261217082922_phase6_resources_design` bổ sung `resource_favorites`, `resource_collections`, `resource_collection_items`, bộ lọc đa tiêu chí (môn, khối lớp, bộ sách, loại học liệu, miễn phí/trả phí), yêu thích, đếm lượt tải & đóng góp học liệu mới.
- **Giai đoạn 6 — Education Design Studio (`/design`)**: Bảng `design_projects`, trình biên tập Canvas kéo-thả hỗ trợ 18 loại ấn phẩm, 8 khổ giấy (`A3`/`A4`/`A5`/`Letter`/`16:9`/`4:3`/`1:1`/`CUSTOM`), Undo/Redo, khóa/nhân bản đối tượng, lưu PostgreSQL và xuất **PNG, JPG, PDF chất lượng in** (`pdf-lib`).
- Bộ test `src/tests/phase6-library-design.test.ts` (tổng 21/21 tests đạt, 57 routes build thành công).

## [0.5.0] - 2026-12-17

### Added
- **Giai đoạn 5 — 25 Công cụ AI Giáo viên (`/ai`, `/api/v1/ai/generate`)**: Tích hợp `@google/genai` (`gemini-2.5-flash` + Sandbox Adapter minh bạch), trừ AI Credit nguyên tử trong PostgreSQL Transaction, lưu lịch sử `ai_generations` và tải kết quả Word (`.doc`).
- **Flashcard Builder & Chế độ Học Lật Thẻ**: Bảng `flashcard_decks`, `flashcard_items`, API `/api/v1/flashcards` và giao diện lật thẻ tương tác.
- **Interactive Worksheet Builder & Chấm tự động**: Bảng `interactive_worksheets`, `worksheet_submissions`, API `/api/v1/worksheets` + `/api/v1/worksheets/[id]/submit` tự chấm điểm khách quan.
- Bộ test `src/tests/phase5-ai.test.ts` (tổng 19/19 tests đạt, 52 routes build thành công).

## [0.4.0] - 2026-12-17

### Added
- **Giai đoạn 4 — 30 Tiện ích Lớp học (`/classroom-screen`)**: Màn hình điều khiển toàn màn hình tích hợp Vòng quay may mắn, Chọn HS không lặp, Chia nhóm, Đồng hồ/Pomodoro, Bấm giờ, Bảng điểm đội, Bảng trắng Canvas (xuất PNG), Xúc xắc/Đồng xu/Sinh số, Đèn giao thông, Đo độ ồn Web Audio API, Bình chọn/Exit Ticket, Đám mây từ khóa, Điểm danh & Sĩ số, Sơ đồ chỗ ngồi, Hộp quà bí mật, Bốc thăm câu hỏi, Nhạc nền êm dịu, Trình chiếu văn bản/Nội quy, Thời khóa biểu và Bảng nhiệm vụ.
- **Giai đoạn 4 — 19 Công cụ Xử lý Tài liệu (`/documents`)**: API `/api/v1/documents/shuffle-exam` & `/api/v1/documents/normalize`; trộn nhiều mã đề + xuất Word (`.doc`) & bảng đáp án Excel (`.xlsx`), gộp/tách PDF thật bằng `pdf-lib`, nhập/xuất Bảng điểm Excel chuẩn Thông tư 22, Giấy khen hàng loạt & Mail Merge, chuẩn hóa dấu câu & tạo mục lục tự động.
- Bộ test `src/tests/phase4-tools.test.ts` (tổng 16/16 tests đạt).

## [0.3.0] - 2026-12-17

### Added
- **Deploy Production Hybrid**: `vercel.json` (region `sin1`), `vercel-build` tự động chạy `prisma migrate deploy`, `Dockerfile` và `docs/DEPLOYMENT.md` cho Vercel + PostgreSQL + Cloudflare DNS/R2 (`vhhedu.tech`).
- **E-commerce, Thanh toán Server-side & Gói Thành viên**: Migration `20261217031938_ecommerce_subscriptions` (`carts`, `cart_items`, `coupons`, `orders`, `order_items`, `payments`, `entitlements`, `product_reviews`).
- APIs: `/api/v1/cart`, `/api/v1/coupons/validate`, `/api/v1/orders`, `/api/v1/payments/webhook/[provider]` (xác minh HMAC-SHA256 + ACID Idempotency), `/api/v1/downloads/[entitlementId]` (License Key, giới hạn lượt tải, Watermark, R2 adapter).
- Giao diện `/shop`, `/checkout` (kèm VietQR & kiểm thử Webhook HMAC Dev) và `/orders` (Thư viện sản phẩm số, Lịch sử đơn hàng & Sổ cái AI Credit).
- Kiểm thử Vitest cho Coupon, HMAC Webhook và ACID Idempotency (`12/12 tests` đạt).

## [0.2.0] - 2026-12-17

### Added
- **Blog CMS & SEO**: Migration `20261217024010_blog_cms_seo` bổ sung `tags`, `post_tags`, `post_versions`, `comments`, `saved_posts` và seed đủ 14 danh mục Blog chuẩn.
- API Blog đầy đủ: `GET/POST /api/v1/blog/posts`, `GET/PATCH/DELETE /api/v1/blog/posts/[id]`, `POST /api/v1/blog/posts/[id]/restore`, `GET/POST /api/v1/blog/posts/[id]/comments`, `POST /api/v1/blog/posts/[id]/save`, `GET/PATCH /api/v1/admin/comments`.
- Trang công khai `/blog` (lọc 14 danh mục, thẻ tag, tìm kiếm) và `/blog/[slug]` (mục lục tự động, công thức toán, bảng, ảnh/video/audio, tài liệu đính kèm, trò chơi nhúng, lưu bài viết, bình luận kiểm duyệt, bài liên quan, Open Graph, Canonical URL, JSON-LD `Article`).
- Trang quản trị `/admin/blog` (soạn/sửa/lên lịch bài viết, SEO metadata, lịch sử phiên bản & khôi phục 1-click, hàng chờ kiểm duyệt bình luận).
- Sitemap XML động (`/sitemap.xml`) và `robots.txt` cho `vhhedu.tech`.

## [0.1.0] - 2026-12-17

### Added
- Khởi tạo kho lưu trữ `vhh0106/eduspace` và bộ 12 tài liệu phân tích, kiến trúc, CSDL, Design System, API, RBAC, bảo mật và lộ trình 11 giai đoạn.
- Cấu trúc Modular Monolith trên Next.js 15 App Router, TypeScript, Tailwind CSS, Prisma ORM (PostgreSQL 16) và Vitest.
- Hệ thống Xác thực (scrypt + HTTP-only DB sessions) và Phân quyền 10 vai trò / 23 quyền hạn.
- Design System (Light/Dark Mode, White-label tokens, i18n VI/EN, WCAG 2.2 AA) cùng bộ component dùng chung, Header + Mega Menu, Footer, Command Palette (`⌘K`) và WorkspaceShell.
- Landing Page 17 khu vực lấy dữ liệu thực từ PostgreSQL + CMS động trong Admin.
- Dashboard Giáo viên (tùy chỉnh thứ tự & ẩn/hiện widget lưu DB, 10 hành động Tạo nhanh), Dashboard Học sinh (an toàn trẻ em, font Nunito), Cổng Phụ huynh (xác minh liên kết server-side) và Admin Dashboard (KPI thực tế, RBAC Users, Landing CMS, White-label Branding, Audit Log).
- Bộ kiểm thử đơn vị & tích hợp PostgreSQL (`vitest`) và kiểm thử HTTP/RBAC end-to-end.
