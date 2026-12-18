import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError, ok } from '@/lib/api-response';

const STATIC_TOOLS_CATALOG = [
  { slug: 'exam-studio-7991', title: 'Studio Đề Kiểm Tra CV 7991 (5 phần + 12 tiêu chí)', href: '/exam-studio', category: 'Khảo thí BGD&ĐT' },
  { slug: 'lesson-plan-4-circulars', title: 'Soạn Giáo án CV 5512/2345 (Tích hợp 4 Thông tư NLS/ATM/AI/GDQP)', href: '/exam-studio', category: 'Khảo thí BGD&ĐT' },
  { slug: 'slides-pptx-studio', title: 'Thiết kế & Xuất Slide PowerPoint (.pptx) thật', href: '/exam-studio', category: 'Khảo thí BGD&ĐT' },
  { slug: 'batch-comments-excel', title: 'Nhận xét Học bạ TT27/TT22 Excel & Phân tích Phổ điểm', href: '/exam-studio', category: 'Hồ sơ giáo viên' },
  { slug: 'ai-lesson-plan', title: 'AI Studio — Soạn giáo án nhanh', href: '/ai?tool=lesson-plan', category: 'AI Studio' },
  { slug: 'ai-worksheet', title: 'AI Studio — Tạo phiếu bài tập phân hóa', href: '/ai?tool=worksheet', category: 'AI Studio' },
  { slug: 'ai-flashcard', title: 'AI Studio — Tạo thẻ Flashcard', href: '/ai?tab=flashcards', category: 'AI Studio' },
  { slug: 'classroom-wheel', title: 'Classroom Screen — Vòng quay & Gọi tên', href: '/classroom-screen', category: 'Lớp học' },
  { slug: 'pdf-merge', title: 'Trộn Đề Pro & Gộp/Tách/Watermark PDF', href: '/documents', category: 'Khảo thí & PDF' },
  { slug: 'design-studio', title: 'Education Design Studio', href: '/design', category: 'Thiết kế' },
  { slug: 'virtual-lab', title: 'Phòng Thí nghiệm Ảo & AI Chat PDF', href: '/tools', category: 'Công cụ mở rộng' },
];

export async function GET(req: NextRequest) {
  try {
    const q = (req.nextUrl.searchParams.get('q') || '').trim();
    if (q.length < 1) {
      return ok({
        tools: STATIC_TOOLS_CATALOG.slice(0, 4),
        resources: [],
        games: [],
        steam: [],
        courses: [],
        products: [],
        posts: [],
      });
    }

    const qLower = q.toLowerCase();
    const matchedTools = STATIC_TOOLS_CATALOG.filter(
      (t) => t.title.toLowerCase().includes(qLower) || t.category.toLowerCase().includes(qLower)
    );

    const [resources, games, steam, courses, products, posts] = await Promise.all([
      db.resource.findMany({
        where: {
          visibility: 'PUBLIC',
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { subject: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, slug: true, title: true, subject: true, gradeLevel: true, isFree: true },
      }),
      db.gameTemplate.findMany({
        where: {
          OR: [
            { nameVi: { contains: q, mode: 'insensitive' } },
            { nameEn: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, slug: true, nameVi: true, category: true },
      }),
      db.steamProject.findMany({
        where: {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { summary: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, slug: true, title: true, gradeBand: true },
      }),
      db.course.findMany({
        where: {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { summary: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, slug: true, title: true, priceVnd: true },
      }),
      db.product.findMany({
        where: {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { summary: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, slug: true, title: true, priceVnd: true, salePriceVnd: true },
      }),
      db.post.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [
            { titleVi: { contains: q, mode: 'insensitive' } },
            { excerptVi: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, slug: true, titleVi: true },
      }),
    ]);

    return ok({
      tools: matchedTools,
      resources,
      games,
      steam,
      courses,
      products,
      posts,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
