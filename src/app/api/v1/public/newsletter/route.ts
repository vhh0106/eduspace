import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { checkRateLimit, fail, handleApiError, ok } from '@/lib/api-response';

const newsletterSchema = z.object({
  email: z.string().trim().email('Vui lòng nhập địa chỉ email hợp lệ').toLowerCase(),
  locale: z.enum(['vi', 'en']).default('vi'),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    if (!checkRateLimit(`newsletter:${ip}`, 10, 60_000)) {
      return fail('RATE_LIMITED', 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.', 429);
    }

    const input = newsletterSchema.parse(await req.json());

    await db.newsletterSubscriber.upsert({
      where: { email: input.email },
      update: { locale: input.locale },
      create: { email: input.email, locale: input.locale },
    });

    return ok(
      { subscribed: true, message: 'Đăng ký nhận bản tin EduSpace thành công!' },
      undefined,
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
