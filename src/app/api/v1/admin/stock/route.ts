import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/rbac';
import { fail, handleApiError, ok } from '@/lib/api-response';

const importStockSchema = z.object({
  productId: z.string().min(1),
  lines: z.string().trim().min(3, 'Vui lòng nhập ít nhất 1 dòng tài khoản / key').max(100_000),
});

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) return { error: fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401), user: null };
  if (!hasPermission(user.permissions, 'admin:access')) {
    return { error: fail('FORBIDDEN', 'Bạn không có quyền quản trị kho tài khoản.', 403), user: null };
  }
  return { error: null, user };
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const productId = req.nextUrl.searchParams.get('productId');
    if (productId) {
      const items = await db.accountStock.findMany({
        where: { productId },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        take: 100,
        include: { order: { select: { orderCode: true } }, buyer: { select: { email: true } } },
      });
      return ok(
        items.map((it) => ({
          id: it.id,
          credential: it.credential,
          status: it.status,
          orderCode: it.order?.orderCode ?? null,
          buyerEmail: it.buyer?.email ?? null,
          deliveredAt: it.deliveredAt?.toLocaleString('vi-VN') ?? null,
          createdAt: it.createdAt.toLocaleString('vi-VN'),
        }))
      );
    }

    const counts = await db.accountStock.groupBy({
      by: ['productId', 'status'],
      _count: { _all: true },
    });
    return ok(counts);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const input = importStockSchema.parse(await req.json());
    const product = await db.product.findUnique({ where: { id: input.productId } });
    if (!product) return fail('NOT_FOUND', 'Sản phẩm không tồn tại.', 404);

    const parsedLines = input.lines
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 3)
      .slice(0, 500);

    if (parsedLines.length === 0) {
      return fail('BAD_REQUEST', 'Không có dòng tài khoản hợp lệ nào để nhập kho.', 400);
    }

    const result = await db.$transaction(async (tx) => {
      await tx.accountStock.createMany({
        data: parsedLines.map((credential) => ({
          productId: product.id,
          credential,
          status: 'AVAILABLE',
        })),
      });

      const availableCount = await tx.accountStock.count({
        where: { productId: product.id, status: 'AVAILABLE' },
      });

      await tx.product.update({
        where: { id: product.id },
        data: { stockCount: availableCount, deliveryMode: 'AUTO_STOCK' },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user!.id,
          action: 'ADMIN_STOCK_IMPORTED',
          targetType: 'Product',
          targetId: product.id,
          metadata: { productTitle: product.title, importedCount: parsedLines.length, availableCount },
        },
      });

      return { importedCount: parsedLines.length, availableCount };
    });

    return ok(result, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.error || !auth.user) return auth.error;

    const id = req.nextUrl.searchParams.get('id');
    if (!id) return fail('BAD_REQUEST', 'Thiếu ID dòng kho.', 400);

    const row = await db.accountStock.findUnique({ where: { id } });
    if (!row) return fail('NOT_FOUND', 'Không tìm thấy dòng kho.', 404);
    if (row.status === 'SOLD') {
      return fail('FORBIDDEN', 'Không thể xóa tài khoản đã bàn giao cho khách.', 409);
    }

    await db.$transaction(async (tx) => {
      await tx.accountStock.delete({ where: { id } });
      const availableCount = await tx.accountStock.count({
        where: { productId: row.productId, status: 'AVAILABLE' },
      });
      await tx.product.update({
        where: { id: row.productId },
        data: { stockCount: availableCount },
      });
    });

    return ok({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
