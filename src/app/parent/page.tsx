import React from 'react';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { Badge, Card, EmptyState } from '@/components/ui/primitives';
import { ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ParentPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  // Strict server-side isolation: only return VERIFIED parent_student_links
  const verifiedLinks = await db.parentStudentLink.findMany({
    where: { parentId: user.id, status: 'VERIFIED' },
    include: {
      student: {
        include: { profile: true },
      },
    },
  });

  return (
    <WorkspaceShell
      user={user}
      title="Cổng Phụ huynh"
      subtitle="Theo dõi tiến độ, điểm danh và nhận xét của con"
      groups={[
        {
          label: 'Phụ huynh',
          items: [
            { href: '/parent', label: 'Tiến độ của con' },
            { href: '/dashboard/profile', label: 'Hồ sơ cá nhân' },
          ],
        },
      ]}
    >
      <div className="space-y-6">
        <Card className="flex items-start gap-3 border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
          <div className="text-sm">
            <p className="font-bold text-ink">Bảo vệ quyền riêng tư học sinh</p>
            <p className="mt-0.5 text-xs text-muted">
              Hệ thống xác minh liên kết phụ huynh ở phía máy chủ. Bạn chỉ xem được dữ liệu của học sinh đã được xác nhận liên kết.
            </p>
          </div>
        </Card>

        {verifiedLinks.length === 0 ? (
          <EmptyState
            title="Chưa có học sinh nào được liên kết"
            description="Nhập mã mời liên kết từ giáo viên chủ nhiệm hoặc tài khoản học sinh để bắt đầu theo dõi tiến độ."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {verifiedLinks.map((link) => (
              <Card key={link.id}>
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-ink">{link.student.fullName}</h2>
                  <Badge variant="success">Đã xác minh liên kết</Badge>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {link.student.profile?.schoolName || 'Chưa cập nhật trường'} · {link.student.profile?.gradeLevel || 'Đang học'}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-xs">
                  <div className="rounded-xl bg-canvas p-3">
                    <p className="text-muted">Chuyên cần</p>
                    <p className="mt-1 font-display text-base font-bold text-ink">Đang đồng bộ (GĐ 8)</p>
                  </div>
                  <div className="rounded-xl bg-canvas p-3">
                    <p className="text-muted">Nhận xét giáo viên</p>
                    <p className="mt-1 font-display text-base font-bold text-ink">Tích cực học tập</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
