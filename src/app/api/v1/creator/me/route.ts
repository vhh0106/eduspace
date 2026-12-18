import { NextRequest } from 'next/server';
import { z } from 'zod';
import { RoleCode } from '@prisma/client';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { computeCreatorBalance, slugifyVietnamese } from '@/modules/creator/marketplace';
import { fail, handleApiError, ok } from '@/lib/api-response';

const profileSchema = z.object({
  displayName: z.string().trim().min(2, 'Tên cửa hàng tối thiểu 2 ký tự').max(80),
  bio: z.string().trim().max(600).optional(),
  bannerUrl: z.string().trim().url('URL banner không hợp lệ').optional().or(z.literal('')),
  bankName: z.string().trim().max(80).optional(),
  bankAccountNo: z.string().trim().max(40).optional(),
  bankAccountName: z.string().trim().max(80).optional(),
});

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'MODERATOR'];

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const isAdminOrMod = user.roles.some((r) => ADMIN_ROLES.includes(r));

    const [profile, pendingListings, pendingPayouts] = await Promise.all([
      db.creatorProfile.findUnique({
        where: { userId: user.id },
        include: {
          listings: {
            orderBy: { createdAt: 'desc' },
            include: { product: { select: { id: true, slug: true, soldCount: true } } },
          },
          commissions: {
            orderBy: { createdAt: 'desc' },
            take: 50,
            include: { listing: { select: { title: true } } },
          },
          payouts: {
            orderBy: { requestedAt: 'desc' },
            take: 30,
          },
        },
      }),
      isAdminOrMod
        ? db.creatorListing.findMany({
            where: { status: 'PENDING_REVIEW' },
            orderBy: { createdAt: 'asc' },
            include: { creator: { select: { displayName: true, slug: true } } },
          })
        : Promise.resolve([]),
      isAdminOrMod
        ? db.creatorPayout.findMany({
            where: { status: { in: ['PENDING', 'APPROVED'] } },
            orderBy: { requestedAt: 'asc' },
            include: { creator: { select: { displayName: true, slug: true } } },
          })
        : Promise.resolve([]),
    ]);

    const balance = profile
      ? computeCreatorBalance(profile.commissions, profile.payouts)
      : { totalEarnedVnd: 0, reservedOrPaidVnd: 0, paidOutVnd: 0, pendingPayoutVnd: 0, availableBalanceVnd: 0 };

    return ok({
      profile,
      balance,
      isAdminOrMod,
      pendingListings,
      pendingPayouts,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để đăng ký Content Creator.', 401);

    const input = profileSchema.parse(await req.json());
    const existing = await db.creatorProfile.findUnique({ where: { userId: user.id } });

    if (existing) {
      const updated = await db.creatorProfile.update({
        where: { id: existing.id },
        data: {
          displayName: input.displayName,
          bio: input.bio || null,
          bannerUrl: input.bannerUrl || null,
          bankName: input.bankName || null,
          bankAccountNo: input.bankAccountNo || null,
          bankAccountName: input.bankAccountName || null,
        },
      });
      return ok(updated);
    }

    const baseSlug = slugifyVietnamese(input.displayName) || 'creator';
    let slug = baseSlug;
    for (let i = 1; i <= 5; i++) {
      const conflict = await db.creatorProfile.findUnique({ where: { slug } });
      if (!conflict) break;
      slug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
    }

    const created = await db.$transaction(async (tx) => {
      const profile = await tx.creatorProfile.create({
        data: {
          userId: user.id,
          slug,
          displayName: input.displayName,
          bio: input.bio || null,
          bannerUrl: input.bannerUrl || null,
          bankName: input.bankName || null,
          bankAccountNo: input.bankAccountNo || null,
          bankAccountName: input.bankAccountName || null,
        },
      });

      const creatorRole = await tx.role.findUnique({ where: { code: RoleCode.CREATOR } });
      if (creatorRole) {
        const hasRole = await tx.userRole.findFirst({
          where: { userId: user.id, roleId: creatorRole.id },
        });
        if (!hasRole) {
          await tx.userRole.create({ data: { userId: user.id, roleId: creatorRole.id } });
        }
      }

      return profile;
    });

    return ok(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
