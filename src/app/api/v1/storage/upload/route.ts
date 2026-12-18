import { NextRequest } from 'next/server';
import { randomBytes } from 'crypto';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { isR2Configured, uploadObjectToR2 } from '@/lib/storage/r2';
import { checkR2UploadQuota, recordR2UploadBytes } from '@/lib/quota-guard';
import { fail, handleApiError, ok } from '@/lib/api-response';

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/x-zip-compressed',
  'text/plain',
]);

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để tải tệp lên.', 401);

    if (!isR2Configured()) {
      return fail(
        'STORAGE_NOT_CONFIGURED',
        'Cloudflare R2 chưa được cấu hình biến môi trường (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME).',
        503
      );
    }

    const form = await req.formData();
    const file = form.get('file');
    const folder = String(form.get('folder') || 'uploads').replace(/[^a-z0-9_-]/gi, '') || 'uploads';

    if (!(file instanceof File)) {
      return fail('BAD_REQUEST', 'Không tìm thấy tệp tải lên.', 400);
    }
    if (file.size === 0) {
      return fail('BAD_REQUEST', 'Tệp tải lên đang rỗng.', 400);
    }
    if (!ALLOWED_MIMES.has(file.type)) {
      return fail('UNSUPPORTED_TYPE', `Định dạng tệp (${file.type}) chưa được hỗ trợ tải lên.`, 400);
    }

    // Zero-Cost Hard Guardrail: blocks before touching R2 if single-file cap, 8 GB storage cap, or monthly Class A cap would be exceeded
    const quota = await checkR2UploadQuota(file.size);
    if (!quota.allowed) {
      return fail('ZERO_COST_STORAGE_CAP', quota.reason || 'Đã đạt trần bảo vệ dung lượng 0đ của Cloudflare R2.', 507);
    }

    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
    const safeKey = `${folder}/${user.id}/${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const uploaded = await uploadObjectToR2({
      key: safeKey,
      body: bytes,
      contentType: file.type,
    });

    await recordR2UploadBytes(file.size);

    const addedMb = Math.max(1, Math.ceil(file.size / (1024 * 1024)));
    await db.profile.updateMany({
      where: { userId: user.id },
      data: { storageUsedMb: { increment: addedMb } },
    });

    return ok(
      {
        key: uploaded.key,
        publicUrl: uploaded.publicUrl,
        sizeBytes: file.size,
        contentType: file.type,
      },
      undefined,
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
