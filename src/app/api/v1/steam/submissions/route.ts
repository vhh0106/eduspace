import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';
import { awardXp } from '@/modules/gamification/engine';
import { containsPersonalInfo, countCompletedEdpSteps, EDP_STEPS } from '@/modules/steam/edp';

const edpShape = Object.fromEntries(
  EDP_STEPS.map((s) => [s.key, z.string().trim().max(2000).optional()])
) as Record<string, z.ZodOptional<z.ZodString>>;

const submitSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(3, 'Tên sản phẩm tối thiểu 3 ký tự').max(160),
  description: z.string().trim().min(10, 'Mô tả tối thiểu 10 ký tự').max(2000),
  imageUrl: z.string().trim().url('Đường dẫn ảnh không hợp lệ').optional().or(z.literal('')),
  edp: z.object(edpShape),
});

const moderateSchema = z.object({
  submissionId: z.string().min(1),
  decision: z.enum(['APPROVED', 'REJECTED']),
  moderatorNote: z.string().trim().max(500).optional(),
});

const MODERATOR_ROLES = ['TEACHER', 'MODERATOR', 'ADMIN', 'SUPER_ADMIN'];

/** GET: approved public gallery + (if logged in) own submissions + (if moderator) pending queue */
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const projectId = req.nextUrl.searchParams.get('projectId') || undefined;
    const isModerator = Boolean(user && user.roles.some((r) => MODERATOR_ROLES.includes(r)));

    const [gallery, mine, pending] = await Promise.all([
      db.steamSubmission.findMany({
        where: { status: 'APPROVED', ...(projectId ? { projectId } : {}) },
        orderBy: { moderatedAt: 'desc' },
        take: 24,
        include: {
          project: { select: { title: true, slug: true } },
          // Child-safe: only expose first name initial of author
          author: { select: { fullName: true } },
        },
      }),
      user
        ? db.steamSubmission.findMany({
            where: { authorId: user.id },
            orderBy: { createdAt: 'desc' },
            include: { project: { select: { title: true, slug: true } } },
          })
        : Promise.resolve([]),
      isModerator
        ? db.steamSubmission.findMany({
            where: { status: 'PENDING' },
            orderBy: { createdAt: 'asc' },
            take: 30,
            include: {
              project: { select: { title: true } },
              author: { select: { fullName: true, email: true } },
            },
          })
        : Promise.resolve([]),
    ]);

    return ok({
      gallery: gallery.map((g) => ({
        ...g,
        author: { displayName: g.author.fullName.split(' ').slice(-1)[0] || 'Học sinh' },
      })),
      mine,
      pending,
      isModerator,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để nộp sản phẩm STEAM.', 401);

    const input = submitSchema.parse(await req.json());
    const project = await db.steamProject.findUnique({ where: { id: input.projectId } });
    if (!project) return fail('NOT_FOUND', 'Không tìm thấy dự án STEAM.', 404);

    const allText = [input.title, input.description, ...Object.values(input.edp).filter(Boolean)].join(' ');
    if (containsPersonalInfo(allText)) {
      return fail(
        'CHILD_SAFETY',
        'Vì an toàn của em, vui lòng không ghi số điện thoại, email hoặc liên kết mạng xã hội trong bài nộp.',
        400
      );
    }

    const completedSteps = countCompletedEdpSteps(input.edp);
    if (completedSteps < 4) {
      return fail('BAD_REQUEST', 'Hãy hoàn thành ít nhất 4/8 bước EDP (mỗi bước tối thiểu 10 ký tự) trước khi nộp.', 400);
    }

    const result = await db.$transaction(async (tx) => {
      const submission = await tx.steamSubmission.create({
        data: {
          projectId: project.id,
          authorId: user.id,
          title: input.title,
          description: input.description,
          imageUrl: input.imageUrl || null,
          edpJson: input.edp,
          completedSteps,
          status: 'PENDING',
        },
      });
      const gamification = await awardXp(tx, {
        userId: user.id,
        source: 'STEAM',
        refKey: `steam:${submission.id}`,
        amount: 20 + completedSteps * 10,
        coins: 10,
      });
      return { submission, gamification };
    });

    return ok(result, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

/** PATCH: moderation (Teacher/Moderator/Admin only) */
export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!user.roles.some((r) => MODERATOR_ROLES.includes(r))) {
      return fail('FORBIDDEN', 'Chỉ giáo viên hoặc kiểm duyệt viên mới được duyệt sản phẩm.', 403);
    }

    const input = moderateSchema.parse(await req.json());
    const submission = await db.steamSubmission.findUnique({ where: { id: input.submissionId } });
    if (!submission) return fail('NOT_FOUND', 'Không tìm thấy bài nộp.', 404);

    const updated = await db.$transaction(async (tx) => {
      const s = await tx.steamSubmission.update({
        where: { id: submission.id },
        data: {
          status: input.decision,
          moderatorNote: input.moderatorNote || null,
          moderatedById: user.id,
          moderatedAt: new Date(),
        },
      });
      if (input.decision === 'APPROVED') {
        await awardXp(tx, {
          userId: submission.authorId,
          source: 'STEAM_SHOWCASE',
          refKey: `steam-showcase:${submission.id}`,
          amount: 50,
          coins: 20,
        });
        await tx.userBadge.createMany({
          data: [{ userId: submission.authorId, badgeCode: 'steam-showcase' }],
          skipDuplicates: true,
        });
      }
      return s;
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
