# EduSpace — Kiến Trúc Hệ Thống (`ARCHITECTURE.md`)

## 1. Phong cách kiến trúc: Modular Monolith
EduSpace được xây dựng theo kiến trúc **Modular Monolith** trên **Next.js App Router + TypeScript**, tổ chức thành các module nghiệp vụ độc lập trong `src/modules/`. Thiết kế này giúp triển khai nhanh, dễ bảo trì ở giai đoạn đầu và có thể tách bất kỳ module nặng nào (Document Worker, Realtime Game Server, AI Gateway) thành dịch vụ độc lập khi lưu lượng tăng.

```mermaid
flowchart TB
    CF["Cloudflare DNS / WAF / CDN (vhhedu.tech)"] --> APP["Next.js App Router (Modular Monolith)"]
    APP --> AUTH["Auth & 10-Role RBAC"]
    APP --> MODS["Domain Modules (Landing CMS, Blog, Shop, LMS, AI, Docs, Games, STEAM, Admin)"]
    MODS --> PRISMA["Prisma ORM"]
    PRISMA --> PG[("PostgreSQL (Primary DB + FTS)")]
    MODS --> R2[("Cloudflare R2 Storage (Signed URLs)")]
    MODS --> AI["AI Provider Abstraction (Gemini / OpenAI / Anthropic)"]
    MODS --> PAY["Payment Adapters (VietQR / VNPay / MoMo / ZaloPay / Stripe)"]
    MODS --> MAIL["Email Adapter (Resend / SMTP)"]
    MODS -. "Khi mở rộng" .-> REDIS[("Redis Cache & Job Queue")]
    MODS -. "Khi mở rộng" .-> WORKER["Document / Realtime Worker"]
```

## 2. Cấu trúc thư mục mã nguồn
```text
eduspace/
├── docs/                        # Tài liệu phân tích, kiến trúc, CSDL, API, bảo mật
├── prisma/
│   ├── schema.prisma            # Schema PostgreSQL chuẩn hóa + index + ràng buộc
│   ├── migrations/              # Prisma SQL migrations
│   └── seed.ts                  # Dữ liệu mẫu development (phân biệt rõ với production)
├── src/
│   ├── app/                     # Next.js App Router
│   │   ├── (public)/            # /, /about, /contact, /blog, /tools, /resources, /games, /steam, /courses, /shop, /pricing, /search, /help
│   │   ├── (auth)/              # /login, /register, /forgot-password, /reset-password, /verify-email
│   │   ├── (dashboard)/         # /dashboard/*, /teacher/*, /student/*, /parent/*, /creator/*, /ai/*, /documents/*, /design/*, /classroom-screen/*
│   │   ├── (admin)/             # /admin/* (40 phân hệ quản trị)
│   │   └── api/                 # REST API Route Handlers (/api/v1/*)
│   ├── components/
│   │   ├── ui/                  # Design System (22 component dùng chung chuẩn WCAG 2.2 AA)
│   │   ├── layout/              # Header, MegaMenu, Footer, Sidebar, DashboardShell, AdminShell, CommandPalette
│   │   └── providers/           # ThemeProvider (Light/Dark), I18nProvider (VI/EN), QueryProvider, ToastProvider
│   ├── lib/
│   │   ├── db.ts                # Prisma Client singleton
│   │   ├── auth/                # Password hashing (scrypt), Session token (HMAC/DB), RBAC guards
│   │   ├── i18n/                # Từ điển VI/EN và helper chuyển đổi ngôn ngữ
│   │   ├── adapters/            # R2 Storage, Gemini AI, Payment Gateways, Email (kèm Sandbox fallback)
│   │   └── validation/          # Zod schemas dùng chung client & server
│   ├── modules/                 # Logic nghiệp vụ tách biệt theo domain
│   │   ├── auth/
│   │   ├── landing/
│   │   ├── branding/
│   │   ├── dashboard/
│   │   ├── blog/
│   │   ├── resources/
│   │   ├── ecommerce/
│   │   ├── subscriptions/
│   │   ├── ai/
│   │   ├── games/
│   │   └── admin/
│   └── tests/                   # Unit, RBAC & API integration tests (Vitest)
├── DEVELOPMENT_STATUS.md
├── TASKS.md
└── CHANGELOG.md
```

## 3. Quan hệ giữa các module cốt lõi
- **Auth & RBAC** cung cấp ngữ cảnh `currentUser`, `roles`, `permissions` và `organizationId` cho mọi module.
- **Branding & Settings** cung cấp cấu hình tên thương hiệu, logo, bảng màu cho Layout công khai, Dashboard và Email.
- **Subscription & Credit Wallet** cấp hạn mức cho `AI Tools`, `Classroom`, `Games` và `Cloud Storage`; mọi thay đổi credit chạy trong `prisma.$transaction`.
- **E-commerce & Entitlements** xác minh thanh toán phía máy chủ và tự động mở khóa `Resources`, `Courses`, `Plans` hoặc tạo `Commissions` cho `Creator Marketplace`.
- **Question Bank / Content Sets** là nguồn dữ liệu chuẩn hóa dùng chung cho `40 Trò chơi`, `Interactive Worksheet`, `AI Quiz/Exam` và `Classroom Tools`.

## 4. Kiến trúc Adapter cho dịch vụ bên ngoài
Mọi dịch vụ bên thứ ba đều đi qua giao diện chuẩn trong `src/lib/adapters/`:
1. **StorageAdapter**: `CloudflareR2Adapter` (production) ↔ `LocalDiskStorageAdapter` (development).
2. **AIProviderAdapter**: `GeminiAdapter` (`@google/genai`), sẵn sàng bổ sung `OpenAIAdapter` / `AnthropicAdapter`, kèm `SandboxAIAdapter` khi chưa cấu hình API key (có gắn nhãn rõ chế độ thử nghiệm).
3. **PaymentAdapter**: Interface chung cho `VietQR`, `VNPay`, `MoMo`, `ZaloPay`, `Stripe` với hàm bắt buộc `verifyWebhookSignature()`.
4. **EmailAdapter**: `ResendAdapter` / `SmtpAdapter` ↔ `ConsoleEmailAdapter` ở môi trường dev.
