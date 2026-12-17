# EduSpace (`vhhedu.tech`)

Hệ sinh thái giáo dục trực tuyến toàn diện theo mô hình **Modern Education SaaS** (LMS, Marketplace, AI Education, Digital Tools, Interactive Learning & STEAM), kiến trúc **Modular Monolith** trên **Next.js 15 App Router + TypeScript + Tailwind CSS + PostgreSQL + Prisma ORM**.

## Tài liệu dự án
- [Tổng quan dự án](docs/PROJECT_OVERVIEW.md)
- [Đặc tả yêu cầu](docs/REQUIREMENTS.md)
- [Kiến trúc hệ thống](docs/ARCHITECTURE.md)
- [Thiết kế cơ sở dữ liệu](docs/DATABASE.md)
- [Hệ thống thiết kế UI/UX](docs/DESIGN_SYSTEM.md)
- [Đặc tả API](docs/API_SPECIFICATION.md)
- [Vai trò & Phân quyền 10 cấp](docs/USER_ROLES.md)
- [Bảo mật & Bảo vệ dữ liệu](docs/SECURITY.md)
- [Lộ trình 11 giai đoạn](docs/ROADMAP.md)
- [Trạng thái phát triển](DEVELOPMENT_STATUS.md) · [Danh sách công việc](TASKS.md) · [Changelog](CHANGELOG.md)

## Khởi chạy cục bộ
```bash
cp .env.example .env
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Tài khoản thử nghiệm môi trường Dev (mật khẩu chung `EduSpace@2026`):
- Super Admin: `admin@eduspace.local`
- Giáo viên: `teacher@eduspace.local`
- Học sinh: `student@eduspace.local`
- Phụ huynh: `parent@eduspace.local`
