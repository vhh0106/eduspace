import React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { ClassroomManagerClient } from '@/modules/classrooms/ClassroomManagerClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Quản lý Lớp học, Điểm danh & Bảng điểm',
  description: 'Hệ thống quản lý lớp học toàn diện cho giáo viên: học sinh, điểm danh, giao bài, bảng điểm Excel và khen thưởng.',
};

export default async function TeacherClassesPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const classrooms = await db.classroom.findMany({
    where: { teacherId: user.id, isArchived: false },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      code: true,
      subject: true,
      gradeLevel: true,
      studentCount: true,
    },
  });

  return (
    <WorkspaceShell
      user={user}
      title="Quản lý Lớp học"
      subtitle="Học sinh, Điểm danh, Giao bài tập, Sổ điểm hệ số & Khen thưởng"
      groups={[
        {
          label: 'Không gian Giáo viên',
          items: [
            { href: '/teacher', label: 'Tổng quan Dashboard' },
            { href: '/teacher/classes', label: 'Quản lý Lớp học' },
            { href: '/exam-studio', label: 'Studio Đề 7991 & AI', badge: `${user.creditBalance} AI` },
            { href: '/documents', label: 'Trộn Đề & PDF Pro' },
            { href: '/classroom-screen', label: 'Classroom Screen Pro' },
          ],
        },
        {
          label: 'Học thuật',
          items: [
            { href: '/resources', label: 'Kho học liệu số' },
            { href: '/ai', label: 'Flashcard & Phiếu Tự Chấm' },
            { href: '/games', label: 'Game Arena & PIN' },
            { href: '/design', label: 'Design Studio' },
          ],
        },
      ]}
    >
      <ClassroomManagerClient initialClassrooms={classrooms} />
    </WorkspaceShell>
  );
}
