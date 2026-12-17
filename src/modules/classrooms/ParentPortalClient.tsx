'use client';

import React, { useEffect, useState } from 'react';
import { Award, BookOpen, CalendarCheck, Loader2, ShieldCheck, Star, UserPlus } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input } from '@/components/ui/primitives';

interface ChildReport {
  linkId: string;
  verifiedAt: string | null;
  student: {
    id: string;
    fullName: string;
    email: string;
    schoolName: string | null;
    gradeLevel: string | null;
  };
  classrooms: Array<{
    classroomId: string;
    classroomName: string;
    subject: string | null;
    rewardPoints: number;
    starsCount: number;
  }>;
  attendanceStats: {
    total: number;
    present: number;
    late: number;
    absent: number;
    ratePercent: number;
  };
  averageScore: number | null;
  recentGrades: Array<{
    id: string;
    assignmentTitle: string;
    score: number | null;
    maxScore: number;
    coefficient: number;
    teacherFeedback: string | null;
  }>;
  recentRewards: Array<{
    id: string;
    badgeTitle: string;
    points: number;
    reason: string | null;
  }>;
}

export function ParentPortalClient() {
  const [children, setChildren] = useState<ChildReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentEmail, setStudentEmail] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/v1/parent/children', { cache: 'no-store' });
        const json = await res.json();
        if (res.ok && Array.isArray(json.data)) {
          setChildren(json.data);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleRequestLink(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setRequesting(true);
    try {
      const res = await fetch('/api/v1/parent/children', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentEmail }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể gửi yêu cầu liên kết.');
        return;
      }
      setMessage(json.data.message);
      setStudentEmail('');
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setRequesting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="flex items-start gap-3 border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
        <div className="text-sm">
          <p className="font-bold text-ink">Bảo vệ quyền riêng tư học sinh (Xác minh phía máy chủ)</p>
          <p className="mt-0.5 text-xs text-muted">
            Phụ huynh chỉ có thể xem điểm danh, bảng điểm và khen thưởng của học sinh có trạng thái liên kết{' '}
            <strong>VERIFIED</strong>. Mọi yêu cầu mới cần giáo viên hoặc quản trị viên phê duyệt.
          </p>
        </div>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" />
          Đang tải báo cáo học tập của con...
        </div>
      ) : children.length === 0 ? (
        <EmptyState
          title="Chưa có học sinh nào được xác minh liên kết"
          description="Gửi yêu cầu liên kết bằng email tài khoản học sinh bên dưới để giáo viên chủ nhiệm xác nhận."
        />
      ) : (
        <div className="space-y-6">
          {children.map((child) => (
            <Card key={child.linkId} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">{child.student.fullName}</h2>
                  <p className="text-xs text-muted">
                    {child.student.schoolName || 'Trường học EduSpace'} · {child.student.gradeLevel || 'Đang theo học'} ·{' '}
                    {child.student.email}
                  </p>
                </div>
                <Badge variant="success">Đã xác minh liên kết</Badge>
              </div>

              {/* Real KPIs */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-canvas p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                    <CalendarCheck className="h-4 w-4 text-emerald-600" />
                    Tỷ lệ chuyên cần
                  </div>
                  <p className="mt-1 font-display text-2xl font-extrabold text-ink">
                    {child.attendanceStats.ratePercent}%
                  </p>
                  <p className="text-[11px] text-muted">
                    Có mặt: {child.attendanceStats.present} · Muộn: {child.attendanceStats.late} · Vắng:{' '}
                    {child.attendanceStats.absent}
                  </p>
                </div>

                <div className="rounded-xl bg-canvas p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                    <BookOpen className="h-4 w-4 text-primary" />
                    Điểm TB (theo hệ số)
                  </div>
                  <p className="mt-1 font-display text-2xl font-extrabold text-primary">
                    {child.averageScore !== null ? child.averageScore.toFixed(2) : 'Chưa có điểm'}
                  </p>
                  <p className="text-[11px] text-muted">{child.recentGrades.length} bài đã được chấm</p>
                </div>

                <div className="rounded-xl bg-canvas p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                    <Star className="h-4 w-4 text-amber-500" />
                    Điểm & Sao khen thưởng
                  </div>
                  <p className="mt-1 font-display text-2xl font-extrabold text-amber-600">
                    {child.classrooms.reduce((s, c) => s + c.rewardPoints, 0)}đ ·{' '}
                    {child.classrooms.reduce((s, c) => s + c.starsCount, 0)} ⭐
                  </p>
                  <p className="text-[11px] text-muted">Đang tham gia {child.classrooms.length} lớp học</p>
                </div>
              </div>

              {/* Recent Grades & Rewards */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-ink">Kết quả bài tập gần đây</h3>
                  {child.recentGrades.length === 0 ? (
                    <p className="text-xs text-muted">Chưa có bài tập nào được chấm điểm.</p>
                  ) : (
                    <ul className="space-y-2">
                      {child.recentGrades.map((g) => (
                        <li key={g.id} className="rounded-xl border border-border bg-canvas p-3 text-xs">
                          <div className="flex items-center justify-between font-bold text-ink">
                            <span>{g.assignmentTitle}</span>
                            <span className="text-primary">
                              {g.score}/{g.maxScore} (HS{g.coefficient})
                            </span>
                          </div>
                          {g.teacherFeedback && <p className="mt-1 text-muted">Nhận xét: {g.teacherFeedback}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
                    <Award className="h-4 w-4 text-amber-500" />
                    Huy hiệu & Khen thưởng
                  </h3>
                  {child.recentRewards.length === 0 ? (
                    <p className="text-xs text-muted">Chưa có huy hiệu khen thưởng mới.</p>
                  ) : (
                    <ul className="space-y-2">
                      {child.recentRewards.map((r) => (
                        <li key={r.id} className="rounded-xl border border-border bg-canvas p-3 text-xs">
                          <div className="flex items-center justify-between font-bold text-ink">
                            <span>{r.badgeTitle}</span>
                            <span className="text-amber-600">+{r.points}đ</span>
                          </div>
                          {r.reason && <p className="mt-1 text-muted">{r.reason}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Request New Link */}
      <Card className="space-y-3">
        <h3 className="flex items-center gap-2 text-base font-bold text-ink">
          <UserPlus className="h-4 w-4 text-primary" />
          Yêu cầu liên kết thêm tài khoản con
        </h3>
        <form onSubmit={handleRequestLink} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Email tài khoản học sinh"
              type="email"
              required
              placeholder="VD: student@eduspace.local"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
            />
          </div>
          <Button type="submit" loading={requesting}>
            Gửi yêu cầu liên kết
          </Button>
        </form>
        {message && <p className="text-xs font-semibold text-emerald-600">{message}</p>}
        {error && <p className="text-xs font-semibold text-danger">{error}</p>}
      </Card>
    </div>
  );
}
