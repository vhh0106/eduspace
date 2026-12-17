export interface DesignElement {
  id: string;
  type: 'text' | 'rect' | 'badge' | 'math' | 'qr';
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  fill?: string;
  color?: string;
  fontSize?: number;
  locked?: boolean;
}

export const DESIGN_18_PRODUCTS = [
  'Flashcard',
  'Worksheet',
  'Poster',
  'Giấy khen',
  'Chứng nhận',
  'Thời khóa biểu',
  'Bảng nội quy',
  'Phiếu bài tập',
  'Phiếu đánh giá',
  'Thẻ học sinh',
  'Bảng tên',
  'Vocabulary Card',
  'Bingo Card',
  'Tranh tô màu',
  'Sơ đồ tư duy',
  'Infographic',
  'Learning Game Board',
  'Trang trí lớp học',
] as const;

export const DESIGN_8_PAGE_SIZES: Record<string, { label: string; w: number; h: number }> = {
  A4: { label: 'A4 Ngang (794×562)', w: 794, h: 562 },
  A3: { label: 'A3 (842×595)', w: 842, h: 595 },
  A5: { label: 'A5 (595×420)', w: 595, h: 420 },
  Letter: { label: 'Letter (792×612)', w: 792, h: 612 },
  '16:9': { label: 'Slide 16:9 (800×450)', w: 800, h: 450 },
  '4:3': { label: 'Slide 4:3 (760×570)', w: 760, h: 570 },
  '1:1': { label: 'Vuông 1:1 (600×600)', w: 600, h: 600 },
  CUSTOM: { label: 'Tùy chỉnh (720×500)', w: 720, h: 500 },
};

export const DEFAULT_CERTIFICATE_ELEMENTS: DesignElement[] = [
  {
    id: 'border-1',
    type: 'rect',
    x: 24,
    y: 24,
    w: 746,
    h: 514,
    fill: '#FEF3C7',
    color: '#F59E0B',
  },
  {
    id: 'title-1',
    type: 'text',
    x: 120,
    y: 72,
    w: 554,
    h: 56,
    text: 'GIẤY KHEN HỌC SINH TIÊU BIỂU',
    color: '#4F46E5',
    fontSize: 30,
  },
  {
    id: 'sub-1',
    type: 'text',
    x: 140,
    y: 150,
    w: 514,
    h: 40,
    text: 'Trân trọng tuyên dương em: NGUYỄN MINH KHÔI — Lớp 7A1',
    color: '#0F172A',
    fontSize: 18,
  },
  {
    id: 'badge-1',
    type: 'badge',
    x: 240,
    y: 230,
    w: 314,
    h: 48,
    text: '★ XUẤT SẮC DỰ ÁN STEAM 2026 ★',
    fill: '#4F46E5',
    color: '#FFFFFF',
    fontSize: 15,
  },
  {
    id: 'qr-1',
    type: 'qr',
    x: 630,
    y: 400,
    w: 96,
    h: 96,
    text: 'vhhedu.tech',
    fill: '#0F172A',
    color: '#FFFFFF',
  },
];
