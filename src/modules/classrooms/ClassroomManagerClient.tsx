'use client';

import React, { useCallback, useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Loader2,
  Plus,
  Star,
  UserPlus,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal, Select } from '@/components/ui/primitives';
import { computeWeightedAverage, POSITIVE_BADGES } from './helpers';

export interface ClassroomSummary {
  id: string;
  name: string;
  code: string;
  subject: string | null;
  gradeLevel: string | null;
  studentCount: number;
}

interface MemberItem {
  id: string;
  studentName: string;
  studentCode: string | null;
  groupName: string | null;
  rewardPoints: number;
  starsCount: number;
  user?: { email: string } | null;
}

interface AttendanceItem {
  id: string;
  memberId: string;
  dateKey: string;
  status: string;
  note: string | null;
}

interface SubmissionItem {
  id: string;
  assignmentId: string;
  memberId: string;
  score: number | null;
  teacherFeedback: string | null;
  status: string;
}

interface AssignmentItem {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  maxScore: number;
  coefficient: number;
  submissions: SubmissionItem[];
}

interface RewardItem {
  id: string;
  memberId: string;
  points: number;
  badgeTitle: string;
  reason: string | null;
  createdAt: string;
  member: { studentName: string };
}

type TabKey = 'students' | 'attendance' | 'assignments' | 'gradebook' | 'rewards';

export function ClassroomManagerClient({
  initialClassrooms,
}: {
  initialClassrooms: ClassroomSummary[];
}) {
  const [classrooms, setClassrooms] = useState<ClassroomSummary[]>(initialClassrooms);
  const [selectedId, setSelectedId] = useState<string | null>(initialClassrooms[0]?.id || null);
  const [activeTab, setActiveTab] = useState<TabKey>('students');

  const [dateKey, setDateKey] = useState(() => new Date().toISOString().slice(0, 10));
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [attendances, setAttendances] = useState<AttendanceItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [copiedCode, setCopiedCode] = useState(false);

  // Create Classroom Modal
  const [createClassOpen, setCreateClassOpen] = useState(false);
  const [className, setClassName] = useState('');
  const [classSubject, setClassSubject] = useState('Toán học');
  const [classGrade, setClassGrade] = useState('Lớp 5');
  const [creatingClass, setCreatingClass] = useState(false);

  // Add Students Modal
  const [addStudentsOpen, setAddStudentsOpen] = useState(false);
  const [bulkStudentsText, setBulkStudentsText] = useState(
    'Nguyễn Minh Anh | HS001 | Nhóm 1 | student@eduspace.local\nTrần Gia Bảo | HS002 | Nhóm 1 |\nLê Thảo Nhi | HS003 | Nhóm 2 |'
  );
  const [addingStudents, setAddingStudents] = useState(false);

  // Create Assignment Modal
  const [createAssignOpen, setCreateAssignOpen] = useState(false);
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDesc, setAssignDesc] = useState('');
  const [assignCoeff, setAssignCoeff] = useState('1');
  const [creatingAssign, setCreatingAssign] = useState(false);

  // Inline grading state
  const [gradingCell, setGradingCell] = useState<string | null>(null);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, string>>({});

  // Reward state
  const [rewardMemberId, setRewardMemberId] = useState('');
  const [rewardBadgeId, setRewardBadgeId] = useState<string>(POSITIVE_BADGES[0].id);
  const [rewardReason, setRewardReason] = useState('');
  const [awarding, setAwarding] = useState(false);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const selectedClass = classrooms.find((c) => c.id === selectedId) || null;

  const loadClassroomDetail = useCallback(async (classId: string, date: string) => {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/v1/classrooms/${classId}?date=${date}`, { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.data) {
        setMembers(json.data.members || []);
        setAttendances(json.data.attendances || []);
        setAssignments(json.data.assignments || []);
        setRewards(json.data.rewards || []);
        if (json.data.members?.length > 0) {
          setRewardMemberId((prev) => prev || json.data.members[0].id);
        }
      }
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadClassroomDetail(selectedId, dateKey);
    }
  }, [selectedId, dateKey, loadClassroomDetail]);

  function flash(msg: string) {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3000);
  }

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    setCreatingClass(true);
    try {
      const res = await fetch('/api/v1/classrooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: className, subject: classSubject, gradeLevel: classGrade }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        const created: ClassroomSummary = {
          id: json.data.id,
          name: json.data.name,
          code: json.data.code,
          subject: json.data.subject,
          gradeLevel: json.data.gradeLevel,
          studentCount: 0,
        };
        setClassrooms((prev) => [created, ...prev]);
        setSelectedId(created.id);
        setClassName('');
        setCreateClassOpen(false);
        flash(`Đã tạo lớp ${created.name} (Mã lớp: ${created.code})`);
      }
    } finally {
      setCreatingClass(false);
    }
  }

  async function handleAddStudents(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    const rows = bulkStudentsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const [studentName, studentCode, groupName, email] = line.split('|').map((s) => s.trim());
        return {
          studentName: studentName || '',
          studentCode: studentCode || undefined,
          groupName: groupName || undefined,
          email: email || '',
        };
      })
      .filter((s) => s.studentName.length >= 2);

    if (rows.length === 0) return;
    setAddingStudents(true);
    try {
      const res = await fetch(`/api/v1/classrooms/${selectedId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_members', students: rows }),
      });
      if (res.ok) {
        setAddStudentsOpen(false);
        await loadClassroomDetail(selectedId, dateKey);
        setClassrooms((prev) =>
          prev.map((c) => (c.id === selectedId ? { ...c, studentCount: c.studentCount + rows.length } : c))
        );
        flash(`Đã thêm ${rows.length} học sinh vào lớp!`);
      }
    } finally {
      setAddingStudents(false);
    }
  }

  async function handleAttendance(memberId: string, status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED') {
    if (!selectedId) return;
    const res = await fetch(`/api/v1/classrooms/${selectedId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'record_attendance', memberId, dateKey, status }),
    });
    if (res.ok) {
      await loadClassroomDetail(selectedId, dateKey);
    }
  }

  async function handleCreateAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    setCreatingAssign(true);
    try {
      const res = await fetch(`/api/v1/classrooms/${selectedId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_assignment',
          title: assignTitle,
          description: assignDesc,
          maxScore: 10,
          coefficient: Number(assignCoeff),
        }),
      });
      if (res.ok) {
        setAssignTitle('');
        setAssignDesc('');
        setCreateAssignOpen(false);
        await loadClassroomDetail(selectedId, dateKey);
        flash('Đã giao bài tập mới cho lớp!');
      }
    } finally {
      setCreatingAssign(false);
    }
  }

  async function handleSaveGrade(assignmentId: string, memberId: string) {
    if (!selectedId) return;
    const key = `${assignmentId}:${memberId}`;
    const raw = gradeDrafts[key];
    const score = Number(raw);
    if (!Number.isFinite(score) || score < 0 || score > 100) return;

    setGradingCell(key);
    try {
      const res = await fetch(`/api/v1/classrooms/${selectedId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'grade_submission',
          assignmentId,
          memberId,
          score,
          teacherFeedback: score >= 8 ? 'Hoàn thành tốt, tiếp tục phát huy!' : 'Cần ôn tập thêm phần kiến thức trọng tâm.',
        }),
      });
      if (res.ok) {
        await loadClassroomDetail(selectedId, dateKey);
        flash('Đã lưu điểm vào sổ điểm lớp học.');
      }
    } finally {
      setGradingCell(null);
    }
  }

  async function handleAwardReward(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !rewardMemberId) return;
    const badge = POSITIVE_BADGES.find((b) => b.id === rewardBadgeId) || POSITIVE_BADGES[0];
    setAwarding(true);
    try {
      const res = await fetch(`/api/v1/classrooms/${selectedId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'award_reward',
          memberId: rewardMemberId,
          points: badge.points,
          badgeTitle: `${badge.emoji} ${badge.title}`,
          reason: rewardReason || 'Khen thưởng tinh thần học tập tích cực',
        }),
      });
      if (res.ok) {
        setRewardReason('');
        await loadClassroomDetail(selectedId, dateKey);
        flash(`Đã tặng huy hiệu "${badge.title}" (+${badge.points} điểm)!`);
      }
    } finally {
      setAwarding(false);
    }
  }

  function handleExportExcel() {
    if (!selectedClass) return;
    const rows = members.map((m, idx) => {
      const row: Record<string, string | number> = {
        STT: idx + 1,
        'Mã HS': m.studentCode || '',
        'Họ và tên': m.studentName,
        Nhóm: m.groupName || '',
      };
      const gradeEntries: Array<{ score: number | null; coefficient: number }> = [];
      for (const a of assignments) {
        const sub = a.submissions.find((s) => s.memberId === m.id);
        row[`${a.title} (HS${a.coefficient})`] = sub?.score ?? '';
        gradeEntries.push({ score: sub?.score ?? null, coefficient: a.coefficient });
      }
      row['Điểm TB (Hệ số)'] = computeWeightedAverage(gradeEntries) ?? '';
      row['Điểm khen thưởng'] = m.rewardPoints;
      row['Sao thưởng'] = m.starsCount;
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'BangDiem');
    XLSX.writeFile(wb, `BangDiem_${selectedClass.code}.xlsx`);
  }

  const attendanceMap = new Map(attendances.map((a) => [a.memberId, a.status]));

  return (
    <div className="space-y-6">
      {/* Top Bar: Class Selector & Create Class */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Chọn lớp học"
            value={selectedId || ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-bold text-ink"
          >
            {classrooms.length === 0 && <option value="">Chưa có lớp học nào</option>}
            {classrooms.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code}) — {c.studentCount} HS
              </option>
            ))}
          </select>

          {selectedClass && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(selectedClass.code);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-bold text-primary"
            >
              <Copy className="h-3.5 w-3.5" />
              Mã lớp: {selectedClass.code} {copiedCode ? '(Đã chép)' : ''}
            </button>
          )}
        </div>

        <Button onClick={() => setCreateClassOpen(true)}>
          <Plus className="h-4 w-4" />
          Tạo lớp học mới
        </Button>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          {statusMsg}
        </div>
      )}

      {!selectedClass ? (
        <Card className="py-12 text-center">
          <Users className="mx-auto mb-3 h-10 w-10 text-muted" />
          <h2 className="text-lg font-bold text-ink">Bắt đầu quản lý lớp học của bạn</h2>
          <p className="mt-1 text-sm text-muted">
            Nhấn &ldquo;Tạo lớp học mới&rdquo; để quản lý học sinh, điểm danh, giao bài, bảng điểm và khen thưởng.
          </p>
        </Card>
      ) : (
        <>
          {/* 5 Module Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-border pb-3">
            {[
              { id: 'students', label: `Học sinh (${members.length})`, icon: Users },
              { id: 'attendance', label: 'Điểm danh', icon: CalendarCheck },
              { id: 'assignments', label: `Bài tập & Chấm điểm (${assignments.length})`, icon: ClipboardList },
              { id: 'gradebook', label: 'Bảng điểm & Excel', icon: BookOpen },
              { id: 'rewards', label: 'Khen thưởng', icon: Award },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as TabKey)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    activeTab === t.id
                      ? 'bg-primary text-white shadow-sm'
                      : 'bg-surface text-muted hover:text-ink'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {loadingDetail ? (
            <div className="flex items-center justify-center py-12 text-muted">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" />
              Đang tải dữ liệu lớp {selectedClass.name}...
            </div>
          ) : (
            <>
              {/* TAB 1: STUDENTS */}
              {activeTab === 'students' && (
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-ink">Danh sách học sinh — {selectedClass.name}</h2>
                      <p className="text-xs text-muted">
                        Liên kết email tài khoản học sinh (VD: <code>student@eduspace.local</code>) để phụ huynh đã xác minh tự động nhận báo cáo.
                      </p>
                    </div>
                    <Button size="sm" onClick={() => setAddStudentsOpen(true)}>
                      <UserPlus className="h-4 w-4" />
                      Thêm / Nhập danh sách HS
                    </Button>
                  </div>

                  {members.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted">
                      Chưa có học sinh nào trong lớp. Hãy nhấn &ldquo;Thêm / Nhập danh sách HS&rdquo;.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-border text-xs uppercase text-muted">
                          <tr>
                            <th className="py-2.5 pr-4">Học sinh</th>
                            <th className="py-2.5 pr-4">Mã HS</th>
                            <th className="py-2.5 pr-4">Nhóm</th>
                            <th className="py-2.5 pr-4">Tài khoản liên kết</th>
                            <th className="py-2.5 text-right">Điểm thưởng / Sao</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {members.map((m) => (
                            <tr key={m.id}>
                              <td className="py-3 pr-4 font-semibold text-ink">{m.studentName}</td>
                              <td className="py-3 pr-4 font-mono text-xs text-muted">{m.studentCode || '—'}</td>
                              <td className="py-3 pr-4">{m.groupName ? <Badge>{m.groupName}</Badge> : '—'}</td>
                              <td className="py-3 pr-4 text-xs text-muted">
                                {m.user?.email ? (
                                  <Badge variant="success">{m.user.email}</Badge>
                                ) : (
                                  'Chưa gắn tài khoản'
                                )}
                              </td>
                              <td className="py-3 text-right font-bold text-amber-600">
                                {m.rewardPoints}đ · {m.starsCount} ⭐
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              )}

              {/* TAB 2: ATTENDANCE */}
              {activeTab === 'attendance' && (
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold text-ink">Điểm danh ngày {dateKey}</h2>
                    <input
                      type="date"
                      value={dateKey}
                      onChange={(e) => setDateKey(e.target.value)}
                      className="rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink"
                    />
                  </div>
                  <div className="space-y-2">
                    {members.map((m) => {
                      const current = attendanceMap.get(m.id) || '';
                      return (
                        <div
                          key={m.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3"
                        >
                          <span className="font-semibold text-ink">{m.studentName}</span>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              { code: 'PRESENT', label: 'Có mặt', active: 'bg-emerald-600 text-white' },
                              { code: 'LATE', label: 'Đi muộn', active: 'bg-amber-500 text-white' },
                              { code: 'EXCUSED', label: 'Có phép', active: 'bg-sky-600 text-white' },
                              { code: 'ABSENT', label: 'Vắng', active: 'bg-rose-600 text-white' },
                            ].map((st) => (
                              <button
                                key={st.code}
                                type="button"
                                onClick={() =>
                                  handleAttendance(m.id, st.code as 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED')
                                }
                                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                  current === st.code
                                    ? st.active
                                    : 'border border-border bg-canvas text-muted hover:text-ink'
                                }`}
                              >
                                {st.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

              {/* TAB 3: ASSIGNMENTS & GRADING */}
              {activeTab === 'assignments' && (
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <h2 className="text-lg font-bold text-ink">Bài tập & Chấm điểm</h2>
                    <Button size="sm" onClick={() => setCreateAssignOpen(true)}>
                      <Plus className="h-4 w-4" />
                      Giao bài tập mới
                    </Button>
                  </div>

                  {assignments.length === 0 ? (
                    <Card className="py-8 text-center text-sm text-muted">
                      Chưa có bài tập nào. Nhấn &ldquo;Giao bài tập mới&rdquo; để bắt đầu.
                    </Card>
                  ) : (
                    assignments.map((a) => (
                      <Card key={a.id} className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-ink">{a.title}</h3>
                            {a.description && <p className="text-xs text-muted">{a.description}</p>}
                          </div>
                          <Badge variant="primary">
                            Hệ số {a.coefficient} · Thang {a.maxScore}
                          </Badge>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {members.map((m) => {
                            const sub = a.submissions.find((s) => s.memberId === m.id);
                            const key = `${a.id}:${m.id}`;
                            const draftVal =
                              gradeDrafts[key] ?? (sub?.score !== null && sub?.score !== undefined ? String(sub.score) : '');
                            return (
                              <div
                                key={m.id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-canvas p-2.5"
                              >
                                <span className="truncate text-xs font-semibold text-ink">{m.studentName}</span>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min={0}
                                    max={a.maxScore}
                                    step="0.25"
                                    value={draftVal}
                                    onChange={(e) =>
                                      setGradeDrafts((prev) => ({ ...prev, [key]: e.target.value }))
                                    }
                                    placeholder="Điểm"
                                    className="w-16 rounded-lg border border-border bg-surface px-2 py-1 text-center text-xs font-bold text-ink"
                                  />
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    loading={gradingCell === key}
                                    onClick={() => handleSaveGrade(a.id, m.id)}
                                  >
                                    Lưu
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              )}

              {/* TAB 4: GRADEBOOK & EXCEL EXPORT */}
              {activeTab === 'gradebook' && (
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-ink">Bảng điểm tổng hợp (Tính theo hệ số)</h2>
                      <p className="text-xs text-muted">
                        Tự động tính điểm trung bình trọng số theo hệ số 1 / 2 / 3 và xuất tệp Excel (.xlsx).
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={handleExportExcel}>
                      <Download className="h-4 w-4" />
                      Xuất bảng điểm Excel
                    </Button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border text-xs uppercase text-muted">
                        <tr>
                          <th className="py-2.5 pr-4">Học sinh</th>
                          {assignments.map((a) => (
                            <th key={a.id} className="py-2.5 pr-4">
                              {a.title} (HS{a.coefficient})
                            </th>
                          ))}
                          <th className="py-2.5 text-right font-bold text-primary">ĐTB Hệ số</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {members.map((m) => {
                          const entries = assignments.map((a) => ({
                            score: a.submissions.find((s) => s.memberId === m.id)?.score ?? null,
                            coefficient: a.coefficient,
                          }));
                          const avg = computeWeightedAverage(entries);
                          return (
                            <tr key={m.id}>
                              <td className="py-3 pr-4 font-semibold text-ink">{m.studentName}</td>
                              {assignments.map((a) => {
                                const sub = a.submissions.find((s) => s.memberId === m.id);
                                return (
                                  <td key={a.id} className="py-3 pr-4 font-mono text-xs">
                                    {sub?.score !== null && sub?.score !== undefined ? sub.score : '—'}
                                  </td>
                                );
                              })}
                              <td className="py-3 text-right font-mono font-extrabold text-primary">
                                {avg !== null ? avg.toFixed(2) : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}

              {/* TAB 5: POSITIVE REWARDS */}
              {activeTab === 'rewards' && (
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card className="space-y-4">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
                      <Star className="h-5 w-5 text-amber-500" />
                      Tặng sao & Huy hiệu tích cực
                    </h2>
                    <form onSubmit={handleAwardReward} className="space-y-3">
                      <Select
                        label="Chọn học sinh"
                        value={rewardMemberId}
                        onChange={(e) => setRewardMemberId(e.target.value)}
                        options={members.map((m) => ({ value: m.id, label: m.studentName }))}
                      />
                      <Select
                        label="Huy hiệu khen thưởng"
                        value={rewardBadgeId}
                        onChange={(e) => setRewardBadgeId(e.target.value)}
                        options={POSITIVE_BADGES.map((b) => ({
                          value: b.id,
                          label: `${b.emoji} ${b.title} (+${b.points} điểm)`,
                        }))}
                      />
                      <Input
                        label="Lời nhận xét động viên"
                        placeholder="VD: Hôm nay con phát biểu rất hăng hái!"
                        value={rewardReason}
                        onChange={(e) => setRewardReason(e.target.value)}
                      />
                      <Button type="submit" loading={awarding} disabled={members.length === 0}>
                        <Award className="h-4 w-4" />
                        Gửi khen thưởng ngay
                      </Button>
                    </form>
                  </Card>

                  <Card className="space-y-3">
                    <h3 className="text-base font-bold text-ink">Nhật ký khen thưởng gần đây</h3>
                    {rewards.length === 0 ? (
                      <p className="text-xs text-muted">Chưa có lượt khen thưởng nào trong lớp này.</p>
                    ) : (
                      <ul className="space-y-2">
                        {rewards.map((r) => (
                          <li key={r.id} className="rounded-xl border border-border bg-canvas p-3 text-xs">
                            <div className="flex items-center justify-between font-bold text-ink">
                              <span>
                                {r.member.studentName} — {r.badgeTitle}
                              </span>
                              <span className="text-amber-600">+{r.points}đ</span>
                            </div>
                            {r.reason && <p className="mt-1 text-muted">{r.reason}</p>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Modal: Create Classroom */}
      <Modal open={createClassOpen} onClose={() => setCreateClassOpen(false)} title="Tạo lớp học mới">
        <form onSubmit={handleCreateClass} className="space-y-4">
          <Input
            label="Tên lớp học"
            required
            placeholder="VD: Lớp 5A1 - Toán & STEAM"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Môn học" value={classSubject} onChange={(e) => setClassSubject(e.target.value)} />
            <Input label="Khối lớp" value={classGrade} onChange={(e) => setClassGrade(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setCreateClassOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={creatingClass}>
              Tạo lớp học
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Students */}
      <Modal open={addStudentsOpen} onClose={() => setAddStudentsOpen(false)} title="Thêm học sinh vào lớp">
        <form onSubmit={handleAddStudents} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink">
              Mỗi dòng 1 học sinh: <code>Họ tên | Mã HS | Tên nhóm | Email tài khoản (tùy chọn)</code>
            </label>
            <textarea
              rows={5}
              required
              value={bulkStudentsText}
              onChange={(e) => setBulkStudentsText(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs text-ink"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setAddStudentsOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={addingStudents}>
              Lưu danh sách
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create Assignment */}
      <Modal open={createAssignOpen} onClose={() => setCreateAssignOpen(false)} title="Giao bài tập mới">
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <Input
            label="Tên bài tập / bài kiểm tra"
            required
            placeholder="VD: Kiểm tra 15 phút - Phân số"
            value={assignTitle}
            onChange={(e) => setAssignTitle(e.target.value)}
          />
          <Input
            label="Mô tả ngắn"
            placeholder="Hướng dẫn làm bài hoặc phạm vi kiến thức..."
            value={assignDesc}
            onChange={(e) => setAssignDesc(e.target.value)}
          />
          <Select
            label="Hệ số điểm"
            value={assignCoeff}
            onChange={(e) => setAssignCoeff(e.target.value)}
            options={[
              { value: '1', label: 'Hệ số 1 — Đánh giá thường xuyên' },
              { value: '2', label: 'Hệ số 2 — Kiểm tra giữa kỳ' },
              { value: '3', label: 'Hệ số 3 — Kiểm tra cuối kỳ' },
            ]}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setCreateAssignOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={creatingAssign}>
              Giao bài ngay
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
