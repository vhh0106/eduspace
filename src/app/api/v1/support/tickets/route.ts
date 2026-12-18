import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

const createTicketSchema = z.object({
  fullName: z.string().trim().min(2, 'Vui lòng nhập họ tên').max(100),
  email: z.string().trim().email('Email không hợp lệ'),
  category: z.string().trim().min(2).max(80).default('Hỗ trợ kỹ thuật'),
  subject: z.string().trim().min(5, 'Tiêu đề tối thiểu 5 ký tự').max(180),
  message: z.string().trim().min(10, 'Nội dung chi tiết tối thiểu 10 ký tự').max(4000),
});

const replyTicketSchema = z.object({
  ticketId: z.string().min(1),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED']),
  adminReply: z.string().trim().min(3).max(4000),
});

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'MODERATOR'];

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập để xem lịch sử yêu cầu hỗ trợ.', 401);

    const isAdmin = user.roles.some((r) => ADMIN_ROLES.includes(r));
    const tickets = await db.supportTicket.findMany({
      where: isAdmin ? {} : { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    return ok({ tickets, isAdmin });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const input = createTicketSchema.parse(await req.json());

    const ticket = await db.supportTicket.create({
      data: {
        userId: user?.id || null,
        fullName: input.fullName,
        email: input.email.toLowerCase(),
        category: input.category,
        subject: input.subject,
        message: input.message,
      },
    });
    return ok(ticket, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('UNAUTHORIZED', 'Vui lòng đăng nhập.', 401);
    if (!user.roles.some((r) => ADMIN_ROLES.includes(r))) {
      return fail('FORBIDDEN', 'Chỉ quản trị viên mới có thể phản hồi yêu cầu hỗ trợ.', 403);
    }

    const input = replyTicketSchema.parse(await req.json());
    const updated = await db.supportTicket.update({
      where: { id: input.ticketId },
      data: {
        status: input.status,
        adminReply: input.adminReply,
        resolvedAt: input.status === 'RESOLVED' ? new Date() : null,
      },
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
