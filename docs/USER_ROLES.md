# EduSpace — Hệ Thống Vai Trò & Phân Quyền (`USER_ROLES.md`)

## 1. Mô hình RBAC (Role-Based Access Control)
- EduSpace sử dụng mô hình **User ↔ Role ↔ Permission** (quan hệ nhiều-nhiều).
- Một tài khoản có thể đồng thời giữ nhiều vai trò (ví dụ: `TEACHER` + `CREATOR`).
- Mọi kiểm tra quyền đều được thực thi **bắt buộc ở phía máy chủ** (`requireAuth`, `requireRole`, `requirePermission`, `requireOrgMembership`, `requireVerifiedParentLink`).
- Giao diện chỉ ẩn/hiện nút dựa trên quyền trả về từ `/api/v1/auth/me` nhằm cải thiện UX, không bao giờ thay thế kiểm tra ở server.

## 2. Ma trận 10 vai trò hệ thống

| Mã vai trò | Tên hiển thị | Cấp bậc | Phạm vi truy cập mặc định | Dashboard mặc định |
|---|---|---:|---|---|
| `GUEST` | Khách | 0 | Nội dung công khai: Landing, Blog, Catalog, Search, Pricing, `/join` | `/` |
| `STUDENT` | Học sinh | 10 | Tham gia lớp, làm bài tập tương tác, chơi game, dự án STEAM, LMS, Portfolio | `/student` |
| `PARENT` | Phụ huynh | 15 | Chỉ xem tiến độ, điểm danh, điểm số, nhận xét của **con đã xác nhận liên kết** | `/parent` |
| `TEACHER` | Giáo viên | 20 | 25 công cụ AI, 19 công cụ tài liệu, 30 tiện ích lớp, Design Studio, lớp học, bài tập, game | `/teacher` |
| `CREATOR` | Content Creator | 25 | Toàn quyền cửa hàng cá nhân, tải/bán học liệu số, theo dõi hoa hồng & yêu cầu rút tiền | `/creator` |
| `SCHOOL` | Quản lý Trường / Trung tâm | 30 | Quản trị tổ chức (`organizationId`), mời giáo viên, phân bổ quota AI/lưu trữ, báo cáo trường | `/dashboard` |
| `EDITOR` | Biên tập viên | 40 | Quản lý Blog, danh mục, tag, trang tĩnh, SEO, banner | `/admin/blog` |
| `MODERATOR` | Kiểm duyệt viên | 50 | Kiểm duyệt bình luận, học liệu Creator, triển lãm STEAM, xử lý báo cáo vi phạm | `/admin/resources` |
| `ADMIN` | Quản trị viên | 80 | Quản trị vận hành hệ thống (người dùng, đơn hàng, gói, Landing CMS, branding, báo cáo) | `/admin` |
| `SUPER_ADMIN` | Siêu quản trị | 100 | Toàn quyền tuyệt đối: gán quyền Admin, cấu hình tích hợp API, sao lưu & khôi phục | `/admin` |

## 3. Nhóm quyền hạn chi tiết (`permissions`)
- `dashboard:access`, `profile:manage`
- `teacher:tools`, `classroom:manage`, `ai:use`, `documents:process`, `design:use`, `games:create`
- `student:learn`, `parent:view_linked_children`
- `creator:sell`, `creator:payout`
- `org:manage`
- `blog:manage`, `content:moderate`
- `users:manage`, `roles:manage`, `landing:manage`, `branding:manage`, `commerce:manage`, `plans:manage`, `audit:read`, `system:configure`, `admin:access`

## 4. Ràng buộc bảo vệ dữ liệu học sinh & đa tổ chức
1. **Phụ huynh (`PARENT`)**: Mọi query hồ sơ học sinh phải kiểm tra bảng `parent_student_links` có `status = 'VERIFIED'`.
2. **Tổ chức (`SCHOOL`)**: Mọi thao tác trên tài nguyên có `organizationId` phải xác nhận người gọi thuộc `organization_members` của tổ chức đó (trừ `ADMIN`/`SUPER_ADMIN` có ghi `AuditLog`).
3. **Leo thang đặc quyền**: Chỉ `SUPER_ADMIN` được gán hoặc thu hồi vai trò `ADMIN` và `SUPER_ADMIN`.
