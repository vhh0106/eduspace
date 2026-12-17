export type Locale = 'vi' | 'en';

export const DICTIONARIES = {
  vi: {
    nav: {
      home: 'Trang chủ',
      tools: 'Công cụ giáo dục',
      resources: 'Kho học liệu',
      games: 'Trò chơi',
      steam: 'STEAM',
      courses: 'Khóa học',
      shop: 'Cửa hàng',
      blog: 'Blog',
      pricing: 'Bảng giá',
      searchPlaceholder: 'Tìm tài liệu, công cụ AI, trò chơi, khóa học... (⌘K)',
      login: 'Đăng nhập',
      registerFree: 'Đăng ký miễn phí',
      dashboard: 'Vào không gian làm việc',
      logout: 'Đăng xuất',
    },
    hero: {
      badge: 'Hệ sinh thái Giáo dục SaaS toàn diện • vhhedu.tech',
      ctaStart: 'Bắt đầu miễn phí',
      ctaExplore: 'Khám phá công cụ',
    },
    common: {
      loading: 'Đang tải dữ liệu...',
      empty: 'Chưa có dữ liệu phù hợp.',
      retry: 'Thử lại',
      save: 'Lưu thay đổi',
      cancel: 'Hủy',
      viewAll: 'Xem tất cả',
      free: 'Miễn phí',
      inDevelopment: 'Đang phát triển theo lộ trình',
    },
  },
  en: {
    nav: {
      home: 'Home',
      tools: 'Edu Tools',
      resources: 'Resources',
      games: 'Games',
      steam: 'STEAM',
      courses: 'Courses',
      shop: 'Shop',
      blog: 'Blog',
      pricing: 'Pricing',
      searchPlaceholder: 'Search resources, AI tools, games, courses... (⌘K)',
      login: 'Sign in',
      registerFree: 'Start Free',
      dashboard: 'Open Workspace',
      logout: 'Sign out',
    },
    hero: {
      badge: 'All-in-One Education SaaS Ecosystem • vhhedu.tech',
      ctaStart: 'Start for Free',
      ctaExplore: 'Explore Tools',
    },
    common: {
      loading: 'Loading...',
      empty: 'No matching data yet.',
      retry: 'Try again',
      save: 'Save changes',
      cancel: 'Cancel',
      viewAll: 'View all',
      free: 'Free',
      inDevelopment: 'Planned on roadmap',
    },
  },
} as const;

export type Dictionary = (typeof DICTIONARIES)['vi'];
