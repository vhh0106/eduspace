import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { getEffectivePrice } from '@/modules/ecommerce/billing';
import { fail, handleApiError, ok } from '@/lib/api-response';

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để xem giỏ hàng.', 401);

    const cart = await db.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          orderBy: { addedAt: 'desc' },
          include: { product: true },
        },
      },
    });

    const items = (cart?.items ?? []).map((it) => {
      const unitPrice = getEffectivePrice(it.product);
      return {
        id: it.id,
        productId: it.productId,
        slug: it.product.slug,
        title: it.product.title,
        productType: it.product.productType,
        unitPriceVnd: unitPrice,
        quantity: it.quantity,
        lineTotalVnd: unitPrice * it.quantity,
      };
    });

    const subtotalVnd = items.reduce((s, i) => s + i.lineTotalVnd, 0);
    return ok({ items, subtotalVnd });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để thêm vào giỏ hàng.', 401);

    const input = addItemSchema.parse(await req.json());
    const product = await db.product.findUnique({ where: { id: input.productId } });
    if (!product) return fail('NOT_FOUND', 'Sản phẩm không tồn tại.', 404);

    const cart = await db.cart.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });

    await db.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId: product.id } },
      update: { quantity: input.quantity },
      create: { cartId: cart.id, productId: product.id, quantity: input.quantity },
    });

    return ok({ added: true }, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const productId = req.nextUrl.searchParams.get('productId');
    const cart = await db.cart.findUnique({ where: { userId: user.id } });
    if (!cart) return ok({ cleared: true });

    if (productId) {
      await db.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
    } else {
      await db.cartItem.deleteMany({ where: { cartId: cart.id } });
    }

    return ok({ removed: true });
  } catch (err) {
    return handleApiError(err);
  }
}
