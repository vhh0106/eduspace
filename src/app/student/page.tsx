import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { StudentGamificationClient } from '@/modules/gamification/StudentGamificationClient';

export const dynamic = 'force-dynamic';

export default async function StudentPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <WorkspaceShell
      user={user}
      title="Không gian Học sinh"
      subtitle="Học vui mỗi ngày — Ghi nhận tiến bộ cá nhân an toàn"
      isStudentMode
      groups={[
        {
          label: 'Học tập của em',
          items: [
            { href: '/student', label: 'Hành trình & XP' },
            { href: '/games', label: 'Trò chơi học tập' },
            { href: '/join', label: 'Vào phòng PIN' },
            { href: '/steam', label: 'Dự án STEAM' },
            { href: '/courses', label: 'Khóa học LMS' },
            { href: '/dashboard/profile', label: 'Hồ sơ cá nhân' },
          ],
        },
      ]}
    >
      <StudentGamificationClient fullName={user.fullName} />
    </WorkspaceShell>
  );
}
