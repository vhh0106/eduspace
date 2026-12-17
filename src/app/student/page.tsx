import React from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth/session';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { Award, Flame, Gamepad2, Sparkles, Target } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function StudentPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <WorkspaceShell
      user={user}
      title="Không gian Học sinh"
      subtitle="Học vui mỗi ngày — Ghi nhận tiến bộ cá nhân"
      isStudentMode
      groups={[
        {
          label: 'Học tập của em',
          items: [
            { href: '/student', label: 'Trang chính' },
            { href: '/games', label: 'Trò chơi học tập' },
            { href: '/steam', label: 'Dự án STEAM' },
            { href: '/courses', label: 'Khóa học' },
            { href: '/dashboard/profile', label: 'Hồ sơ & Avatar' },
          ],
        },
      ]}
    >
      <div className="space-y-6">
        <Card className="border-amber-200 bg-gradient-to-r from-amber-50 via-surface to-indigo-50 dark:border-amber-900/50 dark:from-amber-950/20 dark:to-indigo-950/20">
          <Badge variant="accent">Học tập tích cực & An toàn</Badge>
          <h2 className="mt-2 text-2xl font-extrabold text-ink">Chào {user.fullName}!</h2>
          <p className="mt-1 text-sm text-muted">
            Mỗi bước nhỏ hôm nay đều giúp em tiến bộ hơn hôm qua. Hệ thống chỉ ghi nhận nỗ lực và thành tích cá nhân.
          </p>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <div className="flex items-center gap-2 text-accent">
              <Flame className="h-5 w-5" />
              <span className="text-xs font-bold uppercase">Chuỗi ngày học</span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-ink">1 ngày</p>
            <p className="mt-1 text-xs text-muted">Duy trì 5 phút mỗi ngày để giữ chuỗi!</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2 text-primary">
              <Sparkles className="h-5 w-5" />
              <span className="text-xs font-bold uppercase">Cấp độ & XP</span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-ink">Cấp 1 · 100 XP</p>
            <p className="mt-1 text-xs text-muted">Hoàn thành bài tập & trò chơi để lên cấp.</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2 text-success">
              <Award className="h-5 w-5" />
              <span className="text-xs font-bold uppercase">Huy hiệu</span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-ink">Người khởi hành</p>
            <p className="mt-1 text-xs text-muted">Không công khai điểm thấp hay xếp hạng tiêu cực.</p>
          </Card>
        </div>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Gamepad2 className="h-8 w-8 text-primary" />
              <div>
                <h3 className="text-base font-extrabold text-ink">Khám phá Trò chơi & Nhiệm vụ học tập</h3>
                <p className="text-xs text-muted">Tham gia phòng thi đấu bằng mã PIN hoặc tự luyện tập theo môn học.</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href="/games"><Button size="sm">Vào Kho Trò chơi</Button></Link>
              <Link href="/steam"><Button variant="outline" size="sm"><Target className="h-4 w-4" /> Dự án STEAM</Button></Link>
            </div>
          </div>
        </Card>
      </div>
    </WorkspaceShell>
  );
}
