import { getCurrentUser } from '@/lib/auth/session';
import { fail, handleApiError, ok } from '@/lib/api-response';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return fail('UNAUTHORIZED', 'Bạn chưa đăng nhập.', 401);
    }
    return ok(user);
  } catch (err) {
    return handleApiError(err);
  }
}
