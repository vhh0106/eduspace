import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { generateAwardCode } from '@/modules/extensions/helpers';
import { fail, handleApiError, ok } from '@/lib/api-response';

const issueBatchSchema = z.object({
  recipients: z.array(z.string().trim().min(2).max(100)).min(1, 'Cần ít nhất 1 người nhận').max(100),
  title: z.string().trim().min(3).max(160),
  achievement: z.string().trim().min(5).max(300),
  schoolName: z.string().trim().min(2).max(160),
  signatory: z.string().trim().min(2).max(100),
  issuedDate: z.string().trim().min(4).max(40),
});

export async function GET(req: NextRequest) {
  try {
    // Public verification lookup by verifyCode
    const code = req.nextUrl.searchParams.get('code')?.trim().toUpperCase();
    if (code) {
      const cert = await db.issuedCertificate.findUnique({ where: { verifyCode: code } });
      if (!cert) return fail('NOT_FOUND', 'Không tìm thấy chứng nhận với mã xác thực này.', 404);
      return ok({ verified: true, certificate: cert });
    }

    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để xem chứng nhận đã cấp.', 401);

    const list = await db.issuedCertificate.findMany({
      where: { issuerId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
    return ok(list);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để phát hành chứng nhận.', 401);

    const input = issueBatchSchema.parse(await req.json());
    const created = await db.$transaction(
      input.recipients.map((recipientName) =>
        db.issuedCertificate.create({
          data: {
            issuerId: user.id,
            verifyCode: generateAwardCode(),
            recipientName,
            title: input.title,
            achievement: input.achievement,
            schoolName: input.schoolName,
            signatory: input.signatory,
            issuedDate: input.issuedDate,
          },
        })
      )
    );

    return ok({ count: created.length, certificates: created }, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
