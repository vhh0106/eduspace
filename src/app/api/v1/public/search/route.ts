import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError, ok } from '@/lib/api-response';

const STATIC_TOOLS_CATALOG = [
  { slug: 'ai-lesson-plan', title: 'AI Lesson Plan — Tạo giáo án', href: '/ai/lesson-plan', category: 'Công cụ AI' },
  { slug: 'ai-exam-generator', title: 'AI Exam Generator — Tạo đề kiểm tra', href: '/ai/quiz', category: 'Công cụ AI' },
  { slug: 'ai-worksheet', title: 'AI Worksheet — Tạo phiếu học tập', href: '/ai/worksheet', category: 'Công cụ AI' },
  { slug: 'ai-flashcard', title: 'AI Flashcard — Tạo thẻ từ vựng', href: '/ai/flashcard', category: 'Công cụ AI' },
  { slug: 'classroom-wheel', title: 'Vòng quay may mắn lớp học', href: '/classroom-screen/wheel', category: 'Tiện ích lớp học' },
  { slug: 'classroom-timer', title: 'Đồng hồ đếm ngược & Pomodoro', href: '/classroom-screen/timer', category: 'Tiện ích lớp học' },
  { slug: 'pdf-merge', title: 'Gộp & tách tài liệu PDF/Word', href: '/documents/merge-pdf', category: 'Xử lý tài liệu' },
  { slug: 'design-studio', title: 'Education Design Studio', href: '/design', category: 'Thiết kế học liệu' },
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
