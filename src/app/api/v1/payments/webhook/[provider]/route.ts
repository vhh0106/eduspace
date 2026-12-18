import { NextRequest } from 'next/server';
import { z } from 'zod';
import { PaymentProvider } from '@prisma/client';
import {
  fulfillPaidOrder,
  getWebhookSecret,
  verifyWebhookSignature,
} from '@/modules/ecommerce/billing';
import { fail, handleApiError, ok } from '@/lib/api-response';

const webhookSchema = z.object({
  orderCode: z.string().min(4),
  amountVnd: z.number().int().min(0),
  providerTxId: z.string().min(2),
  idempotencyKey: z.string().min(4),
});

const ALLOWED_PROVIDERS = new Set([
  'VIETQR',
  'SEPAY',
  'VNPAY',
  'MOMO',
  'ZALOPAY',
  'BANK_TRANSFER',
  'STRIPE',
  'SANDBOX',
]);

const sepayWebhookSchema = z.object({
  id: z.union([z.number(), z.string()]),
  transferType: z.string(),
  transferAmount: z.number(),
  content: z.string(),
  referenceCode: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider } = await params;
    const providerKey = provider.toUpperCase();
    if (!ALLOWED_PROVIDERS.has(providerKey)) {
      return fail('INVALID_PROVIDER', 'Cổng thanh toán không được hỗ trợ.', 400);
    }

    const rawBody = await req.text();

    // SePay VietQR auto-webhook mode: Authorization: Apikey <SEPAY_API_KEY>
    if (providerKey === 'SEPAY') {
      const expectedKey = process.env.SEPAY_API_KEY;
      const authHeader = req.headers.get('authorization') || '';
      if (!expectedKey || authHeader !== `Apikey ${expectedKey}`) {
        return fail('INVALID_SIGNATURE', 'SePay API Key không hợp lệ.', 401);
      }

      const sp = sepayWebhookSchema.parse(JSON.parse(rawBody));
      if (sp.transferType.toLowerCase() !== 'in') {
        return ok({ ignored: true, reason: 'outbound_transfer' });
      }
      const match = sp.content.toUpperCase().match(/EDU\d{10}/);
      if (!match) {
        return ok({ ignored: true, reason: 'no_order_code_in_transfer_content' });
      }

      const result = await fulfillPaidOrder({
        orderCode: match[0],
        provider: PaymentProvider.VIETQR,
        providerTxId: sp.referenceCode || `SEPAY-${sp.id}`,
        amountVnd: Math.round(sp.transferAmount),
        idempotencyKey: `sepay-${sp.id}`,
        rawPayload: sp as unknown as Record<string, unknown>,
      });
      return ok(result);
    }

    const signature = req.headers.get('x-eduspace-signature') || '';
    const secret = getWebhookSecret(providerKey);

    if (!verifyWebhookSignature(rawBody, signature, secret)) {
      return fail('INVALID_SIGNATURE', 'Chữ ký xác minh webhook không hợp lệ.', 401);
    }

    const parsed = webhookSchema.parse(JSON.parse(rawBody));

    const result = await fulfillPaidOrder({
      orderCode: parsed.orderCode,
      provider: providerKey as PaymentProvider,
      providerTxId: parsed.providerTxId,
      amountVnd: parsed.amountVnd,
      idempotencyKey: parsed.idempotencyKey,
      rawPayload: parsed,
    });

    return ok(result);
  } catch (err) {
    if (err instanceof Error && err.message === 'ORDER_NOT_FOUND') {
      return fail('NOT_FOUND', 'Không tìm thấy đơn hàng.', 404);
    }
    if (err instanceof Error && err.message === 'AMOUNT_MISMATCH') {
      return fail('AMOUNT_MISMATCH', 'Số tiền thanh toán không khớp với giá trị đơn hàng.', 400);
    }
    return handleApiError(err);
  }
}
