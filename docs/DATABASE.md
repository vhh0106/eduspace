# EduSpace — Thiết Kế Cơ Sở Dữ Liệu (`DATABASE.md`)

## 1. Hệ quản trị & Quy ước chung
- **DBMS**: PostgreSQL 16+ thông qua **Prisma ORM** (migration có phiên bản trong `prisma/migrations/`).
- **Khóa chính**: `cuid()` (chuỗi ngắn, an toàn URL, không lộ số thứ tự bản ghi).
- **Dấu thời gian**: `createdAt`, `updatedAt`, và `deletedAt` (soft delete cho dữ liệu học thuật/thương mại quan trọng).
- **Multi-tenancy (`organizationId`)**: Các bảng dữ liệu thuộc trường học/trung tâm (`classrooms`, `student_profiles`, `attendance`, `assignments`, `grades`, `resources`, `courses`, `games`, `steam_projects`, `audit_logs`) đều có trường `organizationId` (nullable cho tài khoản cá nhân) kèm index kết hợp `(organizationId, createdAt)`.
- **Phạm vi hiển thị (`Visibility`)**: `PUBLIC` | `ORGANIZATION` | `CLASSROOM` | `PRIVATE`.
- **Toàn vẹn giao dịch**:
  - Thanh toán (`payments`) và ví AI Credit (`credit_transactions`) dùng `idempotencyKey` (`@unique`) và chạy trong `prisma.$transaction()`.
  - Số dư ví (`credit_wallets.balance`) không được âm (`>= 0`), cập nhật nguyên tử kèm bản ghi sổ cái `credit_transactions`.

## 2. Bản đồ 13 nhóm bảng (93 bảng mục tiêu theo lộ trình)

| Nhóm | Các bảng chính | Giai đoạn triển khai |
|---|---|---|
| **1. AUTHENTICATION** | `users`, `profiles`, `roles`, `permissions`, `user_roles`, `role_permissions`, `sessions`, `oauth_accounts`, `verification_tokens` | **GĐ 1 (Đang triển khai)** |
| **2. ORGANIZATION** | `organizations`, `organization_members`, `invitations`, `classrooms`, `classroom_members`, `student_profiles`, `parent_student_links`, `attendance` | GĐ 1 (Org cơ bản) & GĐ 8 |
| **3. CONTENT & CMS** | `landing_sections`, `posts`, `categories`, `tags`, `post_tags`, `comments`, `media`, `pages`, `banners`, `newsletter_subscribers` | **GĐ 1–2 (Core CMS)** |
| **4. RESOURCES** | `resources`, `resource_files`, `resource_versions`, `collections`, `favorites`, `downloads`, `licenses` | GĐ 2 (Showcase) & GĐ 6 |
| **5. EDUCATION (LMS)** | `courses`, `course_sections`, `lessons`, `enrollments`, `lesson_progress`, `assignments`, `submissions`, `grades`, `feedback`, `certificates` | GĐ 8–9 |
| **6. QUESTION BANK** | `question_banks`, `questions`, `question_options`, `question_assets`, `content_sets`, `content_items` | GĐ 4–5 |
| **7. GAMES** | `game_templates`, `games`, `game_sessions`, `game_participants`, `game_answers`, `game_results` | GĐ 7 |
| **8. STEAM** | `steam_projects`, `steam_materials`, `steam_steps`, `steam_teams`, `steam_submissions`, `steam_reviews` | GĐ 9 |
| **9. ECOMMERCE** | `products`, `product_variants`, `product_files`, `carts`, `cart_items`, `orders`, `order_items`, `payments`, `refunds`, `coupons`, `product_reviews`, `entitlements` | GĐ 3 |
| **10. SUBSCRIPTION** | `plans`, `plan_features`, `subscriptions`, `subscription_events`, `usage_records`, `credit_wallets`, `credit_transactions` | **GĐ 1 (Plans + Wallets)** & GĐ 3 |
| **11. AI** | `ai_tools`, `ai_providers`, `ai_prompt_templates`, `ai_generations`, `ai_usage_logs` | GĐ 5 |
| **12. MARKETPLACE** | `creator_profiles`, `creator_products`, `commissions`, `payouts` | GĐ 10 |
| **13. SYSTEM** | `notifications`, `settings`, `dashboard_layouts`, `audit_logs`, `support_tickets`, `background_jobs`, `file_processing_jobs` | **GĐ 1 (Settings, Layouts, Notifications, Audit)** |

## 3. Lược đồ quan hệ cốt lõi Giai đoạn 1
```mermaid
erDiagram
    User ||--o| Profile : has
    User ||--o{ UserRole : assigned
    Role ||--o{ UserRole : has
    Role ||--o{ RolePermission : grants
    Permission ||--o{ RolePermission : granted_by
    User ||--o{ Session : owns
    User ||--o| CreditWallet : owns
    CreditWallet ||--o{ CreditTransaction : records
    User ||--o{ Subscription : subscribes
    Plan ||--o{ Subscription : defines
    User ||--o{ AuditLog : performs
    Organization ||--o{ OrganizationMember : includes
    User ||--o{ OrganizationMember : joins
```

## 4. Phân biệt dữ liệu mẫu (Dev) và dữ liệu thật (Production)
- Mọi bản ghi seed cho môi trường phát triển được tạo riêng trong `prisma/seed.ts` (chỉ chạy khi `NODE_ENV !== 'production'` trừ dữ liệu danh mục hệ thống bắt buộc như 10 `roles`, `permissions`, 4 `plans` và cấu hình mặc định `settings`).
- Dữ liệu showcase mẫu trong môi trường dev được gắn cờ `isSampleData: true` (hoặc tài khoản email `@eduspace.local`) để dễ lọc và dọn sạch trước khi go-live trên `vhhedu.tech`.
