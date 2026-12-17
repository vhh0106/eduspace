import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { resolveDefaultDashboard } from '@/lib/auth/rbac';

export const dynamic = 'force-dynamic';

export default async function DashboardIndexPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const target = resolveDefaultDashboard(user.roles);
  if (target !== '/dashboard') {
    redirect(target);
  }
  redirect('/teacher');
}
