import type { RoleCode } from '@prisma/client';

export interface RoleDefinition {
  code: RoleCode;
  nameVi: string;
  nameEn: string;
  description: string;
  rank: number;
  defaultRoute: string;
  permissions: string[];
}

export const ALL_PERMISSIONS = [
  { code: 'dashboard:access', module: 'dashboard', description: 'Truy cập không gian cá nhân' },
  { code: 'profile:manage', module: 'profile', description: 'Chỉnh sửa hồ sơ cá nhân' },
  { code: 'teacher:tools', module: 'teacher', description: 'Sử dụng 30 tiện ích giảng dạy và 19 công cụ tài liệu' },
  { code: 'classroom:manage', module: 'classroom', description: 'Tạo và quản lý lớp học, điểm danh, điểm số' },
  { code: 'ai:use', module: 'ai', description: 'Sử dụng 25 công cụ AI giáo dục theo AI Credit' },
  { code: 'design:use', module: 'design', description: 'Sử dụng Education Design Studio' },
  { code: 'games:create', module: 'games', description: 'Tạo và tổ chức trò chơi học tập' },
  { code: 'student:learn', module: 'student', description: 'Học tập, làm bài tương tác, chơi game, dự án STEAM' },
  { code: 'parent:view_linked_children', module: 'parent', description: 'Xem kết quả học tập của con đã xác nhận liên kết' },
  { code: 'creator:sell', module: 'creator', description: 'Đăng bán học liệu trên Marketplace' },
  { code: 'creator:payout', module: 'creator', description: 'Theo dõi hoa hồng và yêu cầu rút tiền' },
  { code: 'org:manage', module: 'organization', description: 'Quản lý trường học, trung tâm và giáo viên trực thuộc' },
  { code: 'blog:manage', module: 'blog', description: 'Viết, sửa, lên lịch và xuất bản bài viết Blog' },
  { code: 'content:moderate', module: 'moderation', description: 'Kiểm duyệt bình luận, học liệu và triển lãm STEAM' },
  { code: 'users:manage', module: 'admin', description: 'Quản lý tài khoản người dùng' },
  { code: 'roles:manage', module: 'admin', description: 'Phân quyền và gán vai trò' },
  { code: 'landing:manage', module: 'admin', description: 'Chỉnh sửa nội dung, thứ tự và ẩn/hiện Landing Page' },
  { code: 'branding:manage', module: 'admin', description: 'Thay đổi tên thương hiệu, logo, màu sắc và thông tin doanh nghiệp' },
  { code: 'commerce:manage', module: 'admin', description: 'Quản lý sản phẩm, đơn hàng, thanh toán và hoàn tiền' },
  { code: 'plans:manage', module: 'admin', description: 'Quản lý gói thành viên và hạn mức' },
  { code: 'audit:read', module: 'admin', description: 'Xem nhật ký hoạt động hệ thống' },
  { code: 'system:configure', module: 'admin', description: 'Cấu hình tích hợp API, sao lưu và khôi phục' },
  { code: 'admin:access', module: 'admin', description: 'Truy cập Admin Dashboard' },
] as const;

export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    code: 'GUEST',
    nameVi: 'Khách',
    nameEn: 'Guest',
    description: 'Truy cập nội dung công khai',
    rank: 0,
    defaultRoute: '/',
    permissions: [],
  },
  {
    code: 'STUDENT',
    nameVi: 'Học sinh',
    nameEn: 'Student',
    description: 'Học tập, làm bài, chơi game, tham gia dự án STEAM',
    rank: 10,
    defaultRoute: '/student',
    permissions: ['dashboard:access', 'profile:manage', 'student:learn'],
  },
  {
    code: 'PARENT',
    nameVi: 'Phụ huynh',
    nameEn: 'Parent',
    description: 'Theo dõi tiến độ và kết quả học tập của con đã xác nhận liên kết',
    rank: 15,
    defaultRoute: '/parent',
    permissions: ['dashboard:access', 'profile:manage', 'parent:view_linked_children'],
  },
  {
    code: 'TEACHER',
    nameVi: 'Giáo viên',
    nameEn: 'Teacher',
    description: 'Soạn bài, quản lý lớp, tạo học liệu, dùng công cụ AI và trò chơi',
    rank: 20,
    defaultRoute: '/teacher',
    permissions: [
      'dashboard:access',
      'profile:manage',
      'teacher:tools',
      'classroom:manage',
      'ai:use',
      'design:use',
      'games:create',
    ],
  },
  {
    code: 'CREATOR',
    nameVi: 'Content Creator',
    nameEn: 'Creator',
    description: 'Sáng tạo và bán học liệu trên Marketplace',
    rank: 25,
    defaultRoute: '/creator',
    permissions: [
      'dashboard:access',
      'profile:manage',
      'teacher:tools',
      'ai:use',
      'design:use',
      'creator:sell',
      'creator:payout',
    ],
  },
  {
    code: 'SCHOOL',
    nameVi: 'Trường học / Trung tâm',
    nameEn: 'School',
    description: 'Quản lý trường học, trung tâm, đồng giáo viên và hạn mức tổ chức',
    rank: 30,
    defaultRoute: '/dashboard',
    permissions: [
      'dashboard:access',
      'profile:manage',
      'teacher:tools',
      'classroom:manage',
      'ai:use',
      'org:manage',
    ],
  },
  {
    code: 'EDITOR',
    nameVi: 'Biên tập viên',
    nameEn: 'Editor',
    description: 'Quản lý nội dung Blog, danh mục, SEO và banner',
    rank: 40,
    defaultRoute: '/admin',
    permissions: ['dashboard:access', 'profile:manage', 'blog:manage', 'admin:access'],
  },
  {
    code: 'MODERATOR',
    nameVi: 'Kiểm duyệt viên',
    nameEn: 'Moderator',
    description: 'Kiểm duyệt bình luận, học liệu Creator và triển lãm STEAM',
    rank: 50,
    defaultRoute: '/admin',
    permissions: ['dashboard:access', 'profile:manage', 'content:moderate', 'admin:access'],
  },
  {
    code: 'ADMIN',
    nameVi: 'Quản trị viên',
    nameEn: 'Admin',
    description: 'Quản trị vận hành hệ thống EduSpace',
    rank: 80,
    defaultRoute: '/admin',
    permissions: ALL_PERMISSIONS.map((p) => p.code).filter((c) => c !== 'system:configure'),
  },
  {
    code: 'SUPER_ADMIN',
    nameVi: 'Siêu quản trị',
    nameEn: 'Super Admin',
    description: 'Toàn quyền hệ thống',
    rank: 100,
    defaultRoute: '/admin',
    permissions: ALL_PERMISSIONS.map((p) => p.code),
  },
];

export function resolveDefaultDashboard(roles: RoleCode[]): string {
  const ordered = [...ROLE_DEFINITIONS].sort((a, b) => b.rank - a.rank);
  for (const def of ordered) {
    if (roles.includes(def.code)) {
      return def.defaultRoute;
    }
  }
  return '/dashboard';
}

export function hasAnyRole(userRoles: RoleCode[], allowed: RoleCode[]): boolean {
  return allowed.some((r) => userRoles.includes(r));
}

export function hasPermission(userPermissions: string[], required: string): boolean {
  return userPermissions.includes(required);
}
