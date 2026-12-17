import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ entitlementId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để tải học liệu.', 401);

    const { entitlementId } = await params;
    const ent = await db.entitlement.findFirst({
      where: { id: entitlementId, userId: user.id },
      include: { product: true },
    });

    if (!ent || ent.revokedAt) {
      return fail('FORBIDDEN', 'Bạn chưa có quyền tải sản phẩm số này.', 403);
    }
    if (ent.expiresAt && ent.expiresAt < new Date()) {
      return fail('EXPIRED', 'Quyền tải xuống sản phẩm đã hết hạn.', 403);
    }
    if (ent.downloadCount >= ent.maxDownloads) {
      return fail('DOWNLOAD_LIMIT_REACHED', 'Bạn đã dùng hết số lượt tải cho phép của giấy phép này.', 403);
    }

    const updated = await db.entitlement.update({
      where: { id: ent.id },
      data: { downloadCount: { increment: 1 } },
    });

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const r2Configured = Boolean(process.env.R2_PUBLIC_URL && ent.product.fileKey);

    return ok({
      productTitle: ent.product.title,
      fileVersion: ent.fileVersion,
      licenseKey: ent.licenseKey,
      watermark: `Licensed to ${user.fullName} (${user.email}) — ${ent.licenseKey}`,
      downloadsRemaining: Math.max(0, ent.maxDownloads - updated.downloadCount),
      signedUrlExpiresAt: expiresAt,
      storageMode: r2Configured ? 'CLOUDFLARE_R2' : 'SANDBOX_ADAPTER',
      downloadUrl: r2Configured
        ? `${process.env.R2_PUBLIC_URL}/${ent.product.fileKey}`
        : null,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
