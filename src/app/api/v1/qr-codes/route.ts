import { NextRequest } from 'next/server';
import { z } from 'zod';
import QRCode from 'qrcode';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { generateShortCode } from '@/modules/extensions/helpers';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createQrSchema = z.object({
  title: z.string().trim().min(2, 'Tên mã QR tối thiểu 2 ký tự').max(120),
  targetUrl: z
    .string()
    .trim()
    .url('URL đích phải hợp lệ (bắt đầu bằng https:// hoặc http://)')
    .refine((u) => /^https?:\/\//i.test(u), 'Chỉ cho phép giao thức http:// hoặc https://'),
  category: z.string().trim().max(60).default('Lớp học'),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để quản lý mã QR.', 401);

    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.vhhedu.tech').replace(/\/$/, '');
    const links = await db.qrLink.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });

    const enriched = await Promise.all(
      links.map(async (item) => {
        const shortUrl = `${baseUrl}/q/${item.shortCode}`;
        const qrDataUrl = await QRCode.toDataURL(shortUrl, { width: 260, margin: 1 });
        return { ...item, shortUrl, qrDataUrl };
      })
    );

    return ok(enriched);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để tạo mã QR.', 401);

    const input = createQrSchema.parse(await req.json());
    let shortCode = generateShortCode(6);
    for (let i = 0; i < 5; i++) {
      const exists = await db.qrLink.findUnique({ where: { shortCode } });
      if (!exists) break;
      shortCode = generateShortCode(6);
    }

    const created = await db.qrLink.create({
      data: {
        ownerId: user.id,
        shortCode,
        title: input.title,
        targetUrl: input.targetUrl,
        category: input.category,
      },
    });

    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.vhhedu.tech').replace(/\/$/, '');
    const shortUrl = `${baseUrl}/q/${created.shortCode}`;
    const qrDataUrl = await QRCode.toDataURL(shortUrl, { width: 260, margin: 1 });

    return ok({ ...created, shortUrl, qrDataUrl }, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);

    const id = req.nextUrl.searchParams.get('id');
    if (!id) return fail('BAD_REQUEST', 'Thiếu ID mã QR.', 400);

    const deleted = await db.qrLink.deleteMany({ where: { id, ownerId: user.id } });
    if (deleted.count === 0) return fail('NOT_FOUND', 'Không tìm thấy mã QR của bạn.', 404);
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
