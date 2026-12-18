import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ shortCode: string }> }) {
  const { shortCode } = await params;
  const link = await db.qrLink.findUnique({ where: { shortCode } });
  if (!link || !/^https?:\/\//i.test(link.targetUrl)) {
    return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'Mã QR không tồn tại.' } }, { status: 404 });
  }

  await db.qrLink.update({
    where: { id: link.id },
    data: { scanCount: { increment: 1 } },
  });

  return NextResponse.redirect(link.targetUrl, 302);
}
