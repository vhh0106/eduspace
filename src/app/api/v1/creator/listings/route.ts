import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { slugifyVietnamese } from '@/modules/creator/marketplace';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createListingSchema = z.object({
  title: z.string().trim().min(5, 'Tên sản phẩm tối thiểu 5 ký tự').max(160),
  summary: z.string().trim().min(10, 'Mô tả ngắn tối thiểu 10 ký tự').max(400),
  description: z.string().trim().max(4000).optional(),
  categoryName: z.string().trim().min(2).max(80).default('Học liệu số'),
  fileUrl: z.string().trim().max(500).optional(),
  previewUrl: z.string().trim().max(500).optional(),
  priceVnd: z.number().int().min(0).max(50_000_000),
  ownershipConfirmed: z.boolean(),
  licenseTerms: z.string().trim().max(300).default('Sử dụng cá nhân & giảng dạy trên lớp'),
});

const moderateSchema = z.object({
  listingId: z.string().min(1),
  decision: z.enum(['APPROVED', 'REJECTED']),
  moderatorNote: z.string().trim().max(500).optional(),
});

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'MODERATOR'];

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const creator = await db.creatorProfile.findUnique({ where: { userId: user.id } });
    if (!creator) {
      return fail('FORBIDDEN', 'Bạn cần kích hoạt hồ sơ Content Creator trước khi đăng bán học liệu.', 403);
    }

    const input = createListingSchema.parse(await req.json());
    if (!input.ownershipConfirmed) {
      return fail(
        'COPYRIGHT_REQUIRED',
        'Bạn bắt buộc phải xác nhận quyền sở hữu hoặc quyền phân phối hợp pháp trước khi gửi kiểm duyệt.',
        400
      );
    }

    const baseSlug = slugifyVietnamese(input.title) || 'san-pham';
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const listing = await db.creatorListing.create({
      data: {
        creatorId: creator.id,
        slug,
        title: input.title,
        summary: input.summary,
        description: input.description || null,
        categoryName: input.categoryName,
        fileUrl: input.fileUrl || null,
        previewUrl: input.previewUrl || null,
        priceVnd: input.priceVnd,
        ownershipConfirmed: true,
        licenseTerms: input.licenseTerms,
        status: 'PENDING_REVIEW',
      },
    });

    return ok(listing, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!user.roles.some((r) => ADMIN_ROLES.includes(r))) {
      return fail('FORBIDDEN', 'Chỉ quản trị viên hoặc kiểm duyệt viên mới được duyệt sản phẩm Marketplace.', 403);
    }

    const input = moderateSchema.parse(await req.json());
    const listing = await db.creatorListing.findUnique({
      where: { id: input.listingId },
      include: { creator: true },
    });
    if (!listing) return fail('NOT_FOUND', 'Không tìm thấy sản phẩm chờ duyệt.', 404);

    const updated = await db.$transaction(async (tx) => {
      let productId = listing.productId;

      if (input.decision === 'APPROVED' && !productId) {
        const product = await tx.product.create({
          data: {
            slug: `creator-${listing.slug}`,
            title: listing.title,
            summary: listing.summary,
            description: listing.description || `${listing.summary}\n\nTác giả: ${listing.creator.displayName}`,
            productType: 'DIGITAL',
            categoryName: listing.categoryName,
            priceVnd: listing.priceVnd,
            fileKey: listing.fileUrl || `marketplace/${listing.slug}.pdf`,
            maxDownloads: 10,
            isFeatured: false,
            isSampleData: false,
          },
        });
        productId = product.id;
      }

      return tx.creatorListing.update({
        where: { id: listing.id },
        data: {
          status: input.decision,
          productId,
          moderatorNote: input.moderatorNote || null,
          moderatedById: user.id,
          moderatedAt: new Date(),
        },
      });
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
