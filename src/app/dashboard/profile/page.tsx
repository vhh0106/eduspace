import React from 'react';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { ProfileForm } from '@/modules/dashboard/ProfileForm';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const profile = await db.profile.findUnique({ where: { userId: user.id } });

  return (
    <WorkspaceShell
      user={user}
      title="Hồ sơ cá nhân"
      subtitle="Quản lý thông tin tài khoản, ngôn ngữ và bảo mật"
      groups={[
        {
          label: 'Tài khoản',
          items: [
            { href: '/dashboard', label: 'Quay lại Dashboard' },
            { href: '/dashboard/profile', label: 'Hồ sơ cá nhân' },
          ],
        },
      ]}
    >
      <ProfileForm
        initial={{
          fullName: user.fullName,
          email: user.email,
          phone: profile?.phone || '',
          bio: profile?.bio || '',
          schoolName: profile?.schoolName || '',
          subjectArea: profile?.subjectArea || '',
          gradeLevel: profile?.gradeLevel || '',
          province: profile?.province || '',
          preferredLocale: user.preferredLocale || 'vi',
        }}
      />
    </WorkspaceShell>
  );
}
