import { NextRequest } from 'next/server';
import { z } from 'zod';
import { PlanTier } from '@prisma/client';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { fail, handleApiError, ok } from '@/lib/api-response';

function slugifyVi(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 72);
}

const productCreateSchema = z.object({
  title: z.string().trim().min(3, 'Tên sản phẩm tối thiểu 3 ký tự').max(160),
  slug: z.string().trim().max(90).optional(),
  summary: z.string().trim().min(5, 'Mô tả ngắn tối thiểu 5 ký tự').max(400),
  description: z.string().trim().max(8000).optional().nullable(),
  productType: z
    .enum(['AI_ACCOUNT', 'DESIGN_TOOL', 'STUDY_ACCOUNT', 'VPN_ENTERTAINMENT', 'DIGITAL', 'BUNDLE', 'CREDIT_PACK', 'PLAN'])
    .default('AI_ACCOUNT'),
  categoryName: z.string().trim().min(2).max(80).default('Tài khoản AI'),
  deliveryMode: z.enum(['AUTO_STOCK', 'UPGRADE_OWNER', 'DIGITAL_FILE']).default('AUTO_STOCK'),
  durationLabel: z.string().trim().max(60).optional().nullable(),
  warrantyLabel: z.string().trim().max(80).optional().nullable(),
  bulkMinQty: z.coerce.number().int().min(2).max(1000).optional().nullable(),
  bulkPriceVnd: z.coerce.number().int().min(0).max(500_000_000).optional().nullable(),
  priceVnd: z.coerce.number().int().min(0).max(500_000_000),
  salePriceVnd: z.coerce.number().int().min(0).max(500_000_000).optional().nullable(),
  creditGrant: z.coerce.number().int().min(0).max(1_000_000).default(0),
  planTierGrant: z.enum(['FREE', 'BASIC', 'PRO', 'SCHOOL']).optional().nullable(),
  fileKey: z.string().trim().max(400).optional().nullable(),
  fileVersion: z.string().trim().max(30).default('1.0'),
  maxDownloads: z.coerce.number().int().min(1).max(1000).default(10),
  isFlashSale: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
});

const productUpdateSchema = productCreateSchema.partial().extend({
  id: z.string().min(1),
});

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) return { error: fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401), user: null };
  if (!hasPermission(user.permissions, 'admin:access')) {
    return { error: fail('FORBIDDEN', 'Bạn không có quyền quản trị sản phẩm.', 403), user: null };
  }
  return { error: null, user };
}

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const products = await db.product.findMany({
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 150,
    });
    return ok(products);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const input = productCreateSchema.parse(await req.json());
    const baseSlug = input.slug?.trim() ? slugifyVi(input.slug) : slugifyVi(input.title);
    const uniqueSlug = `${baseSlug || 'san-pham'}-${Date.now().toString(36).slice(-4)}`;

    const product = await db.product.create({
      data: {
        title: input.title,
        slug: uniqueSlug,
        summary: input.summary,
        description: input.description || null,
        productType: input.productType,
        categoryName: input.categoryName,
        deliveryMode: input.deliveryMode,
        durationLabel: input.durationLabel || null,
        warrantyLabel: input.warrantyLabel || null,
        bulkMinQty: input.bulkMinQty || null,
        bulkPriceVnd: input.bulkPriceVnd && input.bulkPriceVnd > 0 ? input.bulkPriceVnd : null,
        priceVnd: input.priceVnd,
        salePriceVnd: input.salePriceVnd && input.salePriceVnd > 0 ? input.salePriceVnd : null,
        creditGrant: input.creditGrant,
        planTierGrant: (input.planTierGrant as PlanTier | null) || null,
        fileKey: input.fileKey || null,
        fileVersion: input.fileVersion,
        maxDownloads: input.maxDownloads,
        isFlashSale: input.isFlashSale,
        isFeatured: input.isFeatured,
        isSampleData: false,
      },
    });

    await db.auditLog.create({
      data: {
        actorId: auth.user.id,
        action: 'ADMIN_PRODUCT_CREATED',
        targetType: 'Product',
        targetId: product.id,
        metadata: { title: product.title, priceVnd: product.priceVnd, productType: product.productType },
      },
    });

    return ok(product, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const input = productUpdateSchema.parse(await req.json());
    const { id, ...fields } = input;

    const updated = await db.product.update({
      where: { id },
      data: {
        ...(fields.title !== undefined ? { title: fields.title } : {}),
        ...(fields.summary !== undefined ? { summary: fields.summary } : {}),
        ...(fields.description !== undefined ? { description: fields.description } : {}),
        ...(fields.productType !== undefined ? { productType: fields.productType } : {}),
        ...(fields.categoryName !== undefined ? { categoryName: fields.categoryName } : {}),
        ...(fields.deliveryMode !== undefined ? { deliveryMode: fields.deliveryMode } : {}),
        ...(fields.durationLabel !== undefined ? { durationLabel: fields.durationLabel || null } : {}),
        ...(fields.warrantyLabel !== undefined ? { warrantyLabel: fields.warrantyLabel || null } : {}),
        ...(fields.bulkMinQty !== undefined ? { bulkMinQty: fields.bulkMinQty || null } : {}),
        ...(fields.bulkPriceVnd !== undefined
          ? { bulkPriceVnd: fields.bulkPriceVnd && fields.bulkPriceVnd > 0 ? fields.bulkPriceVnd : null }
          : {}),
        ...(fields.priceVnd !== undefined ? { priceVnd: fields.priceVnd } : {}),
        ...(fields.salePriceVnd !== undefined
          ? { salePriceVnd: fields.salePriceVnd && fields.salePriceVnd > 0 ? fields.salePriceVnd : null }
          : {}),
        ...(fields.creditGrant !== undefined ? { creditGrant: fields.creditGrant } : {}),
        ...(fields.planTierGrant !== undefined
          ? { planTierGrant: (fields.planTierGrant as PlanTier | null) || null }
          : {}),
        ...(fields.fileKey !== undefined ? { fileKey: fields.fileKey || null } : {}),
        ...(fields.fileVersion !== undefined ? { fileVersion: fields.fileVersion } : {}),
        ...(fields.maxDownloads !== undefined ? { maxDownloads: fields.maxDownloads } : {}),
        ...(fields.isFlashSale !== undefined ? { isFlashSale: fields.isFlashSale } : {}),
        ...(fields.isFeatured !== undefined ? { isFeatured: fields.isFeatured } : {}),
      },
    });

    await db.auditLog.create({
      data: {
        actorId: auth.user.id,
        action: 'ADMIN_PRODUCT_UPDATED',
        targetType: 'Product',
        targetId: updated.id,
        metadata: { title: updated.title, priceVnd: updated.priceVnd },
      },
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const id = req.nextUrl.searchParams.get('id');
    if (!id) return fail('BAD_REQUEST', 'Thiếu mã sản phẩm cần xóa.', 400);

    const orderCount = await db.orderItem.count({ where: { productId: id } });
    if (orderCount > 0) {
      return fail(
        'PRODUCT_HAS_ORDERS',
        'Sản phẩm đã phát sinh đơn hàng nên không thể xóa vĩnh viễn. Hãy chỉnh sửa trạng thái hoặc mô tả.',
        409
      );
    }

    await db.product.delete({ where: { id } });

    await db.auditLog.create({
      data: {
        actorId: auth.user.id,
        action: 'ADMIN_PRODUCT_DELETED',
        targetType: 'Product',
        targetId: id,
      },
    });

    return ok({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
