'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CLASSROOM_30_TOOLS } from '@/modules/classroom/tools-registry';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import {
  CheckSquare,
  Clock,
  Dices,
  Download,
  Gift,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Music,
  Palette,
  RotateCcw,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';

const DEFAULT_STUDENTS = [
  'Nguyễn Minh Anh',
  'Trần Gia Bảo',
  'Lê Thu Hà',
  'Phạm Quang Huy',
  'Hoàng Ngọc Linh',
  'Đỗ Đức Mạnh',
  'Vũ Thảo Nhi',
  'Bùi Tuấn Kiệt',
  'Đặng Phương Uyên',
  'Ngô Khánh Vy',
  'Phan Anh Dũng',
  'Tạ Hải Yến',
];

const WHEEL_COLORS = ['#4F46E5', '#06B6D4', '#F59E0B', '#10B981', '#EC4899', '#8B5CF6', '#0EA5E9', '#F97316'];

function playBeep(freq = 880, durationMs = 260) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // ignore audio block
  }
}

export function ClassroomScreenClient() {
  const { toast } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [activeTool, setActiveTool] = useState('wheel');

  // Shared Roster
  const [rosterText, setRosterText] = useState(DEFAULT_STUDENTS.join('\n'));
  const students = rosterText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  // 01. Wheel
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [wheelWinner, setWheelWinner] = useState('');

  // 02. Random Student (no repeat)
  const [pickedStudents, setPickedStudents] = useState<string[]>([]);
  const [lastPicked, setLastPicked] = useState('');

  // 03. Group Maker
  const [groupCount, setGroupCount] = useState(4);
  const [groups, setGroups] = useState<string[][]>([]);

  // 04 & 25. Countdown / Pomodoro
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);

  // 05. Stopwatch
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<string[]>([]);

  // 06, 07, 18. Scoreboard
  const [teams, setTeams] = useState([
    { name: 'Tổ 1 — Sao Mai', score: 10 },
    { name: 'Tổ 2 — Trí Tuệ', score: 12 },
    { name: 'Tổ 3 — Sáng Tạo', score: 8 },
    { name: 'Tổ 4 — Tiên Phong', score: 11 },
  ]);

  // 08. Whiteboard
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [penColor, setPenColor] = useState('#4F46E5');
  const [penSize, setPenSize] = useState(4);

  // 09, 10, 11. Dice / Coin / Random Number
  const [diceValues, setDiceValues] = useState<number[]>([6, 4]);
  const [coinSide, setCoinSide] = useState<'Sấp' | 'Ngửa'>('Ngửa');
  const [numMin, setNumMin] = useState(1);
  const [numMax, setNumMax] = useState(45);
  const [randNum, setRandNum] = useState<number | null>(null);

  // 12. Traffic Light
  const [light, setLight] = useState<'green' | 'yellow' | 'red'>('green');

  // 13. Noise Meter
  const [micActive, setMicActive] = useState(false);
  const [noiseLevel, setNoiseLevel] = useState(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  // 14 & 26. Live Poll / Exit Ticket
  const [pollOptions, setPollOptions] = useState([
    { label: 'Hiểu rõ & làm được ngay', votes: 18 },
    { label: 'Hiểu cơ bản, cần thêm ví dụ', votes: 7 },
    { label: 'Cần giáo viên giảng lại', votes: 2 },
  ]);

  // 15. Word Cloud
  const [wordInput, setWordInput] = useState('');
  const [words, setWords] = useState<Record<string, number>>({
    'Sáng tạo': 5,
    'Hợp tác': 4,
    'Toán học': 3,
    STEAM: 6,
    'Vui vẻ': 3,
  });

  // 16 & 27. Attendance
  const [attendance, setAttendance] = useState<Record<string, 'present' | 'absent' | 'late'>>({});

  // 17. Seating Chart
  const [seatOrder, setSeatOrder] = useState<string[]>(DEFAULT_STUDENTS);

  // 19. Mystery Box
  const [openedBoxes, setOpenedBoxes] = useState<number[]>([]);
  const boxRewards = ['+2 Sao thưởng', 'Câu hỏi phụ +1 điểm', 'Chọn 1 bạn hỗ trợ', 'Miễn bài tập nhỏ', '+5 điểm cho Tổ', 'Vỗ tay cả lớp!', '+1 điểm cộng', 'Thử thách 10 giây', 'Phần quà bí mật'];

  // 20. Question Draw
  const [qBank, setQBank] = useState('Nêu định lý Pytago?\nKể tên 5 lĩnh vực của STEAM?\nThế nào là năng lượng tái tạo?\nVì sao nước sôi ở 100°C?');
  const [drawnQ, setDrawnQ] = useState('');

  // 21. Ambient Music
  const [musicOn, setMusicOn] = useState(false);
  const musicCtxRef = useRef<AudioContext | null>(null);

  // 22 & 28. Projector / Rules
  const [projectorText, setProjectorText] = useState(
    'NHIỆM VỤ NHÓM (10 PHÚT)\n1. Thảo luận và phác thảo mô hình cầu giấy.\n2. Phân công thư ký ghi lại số liệu thử nghiệm.\n3. Trình bày sản phẩm trước lớp (2 phút/nhóm).'
  );

  // 23 & 24. Timetable
  const [timetable] = useState([
    { day: 'Thứ 2', morning: 'Chào cờ · Toán 7A1 · Toán 7A2', afternoon: 'CLB STEAM Khối 6' },
    { day: 'Thứ 3', morning: 'Toán 7A1 · KHTN 6B', afternoon: 'Bồi dưỡng HSG' },
    { day: 'Thứ 4', morning: 'Toán 7A2 · Dự án STEAM', afternoon: 'Sinh hoạt tổ chuyên môn' },
    { day: 'Thứ 5', morning: 'Toán 7A1 · Ôn tập trắc nghiệm', afternoon: 'Họp phụ huynh trực tuyến' },
    { day: 'Thứ 6', morning: 'Kiểm tra 15p · Sinh hoạt lớp', afternoon: 'Soạn học liệu tuần mới' },
  ]);

  // 29. Task Board
  const [tasks, setTasks] = useState([
    { id: '1', text: 'Khởi động bằng Vòng quay may mắn (5 phút)', done: true },
    { id: '2', text: 'Chia nhóm thảo luận phiếu bài tập', done: false },
    { id: '3', text: 'Thu phiếu đánh giá cuối giờ (Exit Ticket)', done: false },
  ]);
  const [newTask, setNewTask] = useState('');

  // Countdown effect
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playBeep(880, 500);
          toast({ title: 'Hết giờ!', variant: 'warning' });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, toast]);

  // Stopwatch effect
  useEffect(() => {
    if (!swRunning) return;
    const id = setInterval(() => setSwMs((m) => m + 100), 100);
    return () => clearInterval(id);
  }, [swRunning]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      musicCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement && rootRef.current) {
      await rootRef.current.requestFullscreen().catch(() => {});
      setFullscreen(true);
    } else if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setFullscreen(false);
    }
  };

  const spinWheel = () => {
    if (spinning || students.length === 0) return;
    setSpinning(true);
    const extra = 1440 + Math.floor(Math.random() * 360);
    const nextAngle = wheelAngle + extra;
    setWheelAngle(nextAngle);
    setTimeout(() => {
      const normalized = (360 - (nextAngle % 360)) % 360;
      const slice = 360 / students.length;
      const idx = Math.floor(normalized / slice) % students.length;
      setWheelWinner(students[idx]);
      setSpinning(false);
      playBeep(660, 220);
    }, 3000);
  };

  const pickRandomStudent = () => {
    const remaining = students.filter((s) => !pickedStudents.includes(s));
    if (remaining.length === 0) {
      toast({ title: 'Đã gọi hết danh sách lớp!', description: 'Nhấn Đặt lại để bắt đầu lượt mới.', variant: 'info' });
      return;
    }
    const chosen = remaining[Math.floor(Math.random() * remaining.length)];
    setLastPicked(chosen);
    setPickedStudents((prev) => [...prev, chosen]);
    playBeep(740, 180);
  };

  const makeGroups = () => {
    const shuffled = [...students].sort(() => Math.random() - 0.5);
    const k = Math.max(2, Math.min(10, groupCount));
    const res: string[][] = Array.from({ length: k }, () => []);
    shuffled.forEach((s, i) => res[i % k].push(s));
    setGroups(res);
  };

  const toggleNoiseMeter = async () => {
    if (micActive) {
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setMicActive(false);
      setNoiseLevel(0);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setNoiseLevel(Math.min(100, Math.round((avg / 140) * 100)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      toast({ title: 'Không thể truy cập micro', description: 'Hãy cấp quyền micro cho trình duyệt để đo độ ồn.', variant: 'error' });
    }
  };

  const toggleAmbientMusic = () => {
    if (musicOn) {
      musicCtxRef.current?.close().catch(() => {});
      musicCtxRef.current = null;
      setMusicOn(false);
      return;
    }
    try {
      const ctx = new AudioContext();
      const freqs = [261.63, 329.63, 392.0]; // C major warm pad
      const master = ctx.createGain();
      master.gain.value = 0.03;
      master.connect(ctx.destination);
      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        osc.connect(master);
        osc.start();
      });
      musicCtxRef.current = ctx;
      setMusicOn(true);
    } catch {
      toast({ title: 'Trình duyệt chặn phát âm thanh', variant: 'warning' });
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect();
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
    ctx.lineCap = 'round';
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const wheelGradient =
    students.length > 0
      ? `conic-gradient(${students
          .map((_, i) => {
            const start = (i * 360) / students.length;
            const end = ((i + 1) * 360) / students.length;
            return `${WHEEL_COLORS[i % WHEEL_COLORS.length]} ${start}deg ${end}deg`;
          })
          .join(', ')})`
      : '#4F46E5';

  return (
    <div ref={rootRef} className="space-y-6 bg-canvas p-1">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="primary">Giai đoạn 4 • 30 Tiện ích Giảng dạy & Màn hình Lớp học</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Classroom Screen — Điều khiển Lớp học Thông minh
          </h1>
        </div>
        <Button variant="outline" onClick={toggleFullscreen}>
          {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          {fullscreen ? 'Thoát toàn màn hình' : 'Trình chiếu toàn màn hình'}
        </Button>
      </div>

      {/* Main Split: 30 Tools Navigator + Active Interactive Workbench */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: All 30 Tools Quick Switcher + Roster */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="max-h-[420px] overflow-y-auto p-4">
            <h2 className="mb-3 font-display text-sm font-bold text-ink">Danh mục 30 Tiện ích Lớp học</h2>
            <div className="grid grid-cols-1 gap-1.5">
              {CLASSROOM_30_TOOLS.map((tool) => {
                const active = activeTool === tool.interactiveKey;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveTool(tool.interactiveKey)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? 'bg-primary text-white'
                        : 'bg-canvas text-ink hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>
                      <span className="mr-1.5 opacity-70">{tool.number}.</span>
                      {tool.nameVi}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-4">
            <label className="mb-1.5 block text-xs font-bold text-ink">
              Danh sách học sinh dùng chung ({students.length} HS)
            </label>
            <textarea
              rows={5}
              value={rosterText}
              onChange={(e) => {
                setRosterText(e.target.value);
                setSeatOrder(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean));
              }}
              className="w-full rounded-xl border border-border bg-canvas p-2.5 text-xs text-ink"
            />
          </Card>
        </div>

        {/* Right: Active Tool Stage */}
        <div className="lg:col-span-8">
          {activeTool === 'wheel' && (
            <Card className="flex flex-col items-center space-y-5 p-8 text-center">
              <h2 className="font-display text-2xl font-extrabold text-ink">01. Vòng quay May mắn</h2>
              <div className="relative flex items-center justify-center">
                <div className="absolute -top-3 z-10 h-0 w-0 border-x-[12px] border-t-[20px] border-x-transparent border-t-danger" />
                <div
                  className="h-72 w-72 rounded-full border-4 border-surface shadow-elevated"
                  style={{
                    background: wheelGradient,
                    transform: `rotate(${wheelAngle}deg)`,
                    transition: 'transform 3s cubic-bezier(0.17, 0.67, 0.12, 0.99)',
                  }}
                />
              </div>
              {wheelWinner && (
                <div className="rounded-2xl bg-indigo-50 px-6 py-3 dark:bg-indigo-950/50">
                  <p className="text-xs font-semibold text-primary">Chúc mừng học sinh được chọn:</p>
                  <p className="font-display text-2xl font-extrabold text-ink">{wheelWinner}</p>
                </div>
              )}
              <Button size="lg" onClick={spinWheel} loading={spinning}>
                <Sparkles className="h-4 w-4" /> Quay ngay!
              </Button>
            </Card>
          )}

          {activeTool === 'random-student' && (
            <Card className="space-y-5 p-8 text-center">
              <h2 className="font-display text-2xl font-extrabold text-ink">02. Chọn học sinh ngẫu nhiên (Không lặp)</h2>
              <div className="rounded-2xl border border-border bg-canvas py-10">
                <p className="font-display text-3xl font-extrabold text-primary">{lastPicked || 'Nhấn nút để gọi tên'}</p>
                <p className="mt-2 text-xs text-muted">
                  Đã gọi: {pickedStudents.length} / {students.length} học sinh
                </p>
              </div>
              <div className="flex justify-center gap-3">
                <Button size="lg" onClick={pickRandomStudent}>Gọi tên tiếp theo</Button>
                <Button variant="outline" size="lg" onClick={() => { setPickedStudents([]); setLastPicked(''); }}>
                  <RotateCcw className="h-4 w-4" /> Đặt lại
                </Button>
              </div>
            </Card>
          )}

          {activeTool === 'group-maker' && (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="font-display text-xl font-extrabold text-ink">03. Chia nhóm ngẫu nhiên</h2>
                <div className="flex items-end gap-2">
                  <Input label="Số nhóm" type="number" min={2} max={10} value={groupCount} onChange={(e) => setGroupCount(Number(e.target.value))} className="w-24" />
                  <Button onClick={makeGroups}><Users className="h-4 w-4" /> Chia nhóm</Button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {groups.map((grp, idx) => (
                  <div key={idx} className="rounded-xl border border-border bg-canvas p-4">
                    <Badge variant="primary">Nhóm {idx + 1} ({grp.length} HS)</Badge>
                    <ul className="mt-2 space-y-1 text-sm text-ink">
                      {grp.map((s) => <li key={s}>• {s}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTool === 'countdown' && (
            <Card className="space-y-5 p-8 text-center">
              <h2 className="font-display text-2xl font-extrabold text-ink">04 & 25. Đồng hồ Đếm ngược & Pomodoro</h2>
              <p className="font-display text-7xl font-extrabold tabular-nums text-primary">{formatTimer(secondsLeft)}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {[60, 180, 300, 600, 1500].map((s) => (
                  <Button key={s} variant="outline" size="sm" onClick={() => { setTimerRunning(false); setSecondsLeft(s); }}>
                    {s / 60} phút
                  </Button>
                ))}
              </div>
              <div className="flex justify-center gap-3">
                <Button size="lg" onClick={() => setTimerRunning((r) => !r)}>
                  <Clock className="h-4 w-4" /> {timerRunning ? 'Tạm dừng' : 'Bắt đầu'}
                </Button>
                <Button variant="outline" size="lg" onClick={() => { setTimerRunning(false); setSecondsLeft(300); }}>
                  Đặt lại
                </Button>
              </div>
            </Card>
          )}

          {activeTool === 'stopwatch' && (
            <Card className="space-y-5 p-8 text-center">
              <h2 className="font-display text-2xl font-extrabold text-ink">05. Đồng hồ Bấm giờ</h2>
              <p className="font-display text-6xl font-extrabold tabular-nums text-secondary">
                {(swMs / 1000).toFixed(1)}s
              </p>
              <div className="flex justify-center gap-2">
                <Button onClick={() => setSwRunning((r) => !r)}>{swRunning ? 'Dừng' : 'Chạy'}</Button>
                <Button variant="outline" onClick={() => setLaps((l) => [`Mốc ${l.length + 1}: ${(swMs / 1000).toFixed(1)}s`, ...l])}>Ghi mốc (Lap)</Button>
                <Button variant="ghost" onClick={() => { setSwRunning(false); setSwMs(0); setLaps([]); }}>Xóa</Button>
              </div>
              {laps.length > 0 && <div className="text-xs text-muted">{laps.join(' · ')}</div>}
            </Card>
          )}

          {activeTool === 'scoreboard' && (
            <Card className="space-y-4">
              <h2 className="font-display text-xl font-extrabold text-ink">06, 07 & 18. Bảng điểm Đội nhóm & Sao Khen thưởng</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {teams.map((t, idx) => (
                  <div key={t.name} className="rounded-2xl border border-border bg-canvas p-5 text-center">
                    <p className="font-display text-base font-bold text-ink">{t.name}</p>
                    <p className="my-2 font-display text-5xl font-extrabold tabular-nums text-primary">{t.score}</p>
                    <div className="flex justify-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => setTeams((prev) => prev.map((x, i) => i === idx ? { ...x, score: Math.max(0, x.score - 1) } : x))}>-1</Button>
                      <Button size="sm" onClick={() => setTeams((prev) => prev.map((x, i) => i === idx ? { ...x, score: x.score + 1 } : x))}>+1 ⭐</Button>
                      <Button size="sm" variant="secondary" onClick={() => setTeams((prev) => prev.map((x, i) => i === idx ? { ...x, score: x.score + 5 } : x))}>+5</Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTool === 'whiteboard' && (
            <Card className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-ink"><Palette className="mr-1 inline h-5 w-5 text-primary" />08. Bảng trắng Tương tác</h2>
                <div className="flex items-center gap-2">
                  {['#4F46E5', '#0F172A', '#EF4444', '#10B981', '#F59E0B'].map((c) => (
                    <button key={c} type="button" onClick={() => setPenColor(c)} className="h-6 w-6 rounded-full border-2 border-white shadow" style={{ background: c }} />
                  ))}
                  <input type="range" min={2} max={14} value={penSize} onChange={(e) => setPenSize(Number(e.target.value))} className="w-20" />
                  <Button size="sm" variant="outline" onClick={() => { const c = canvasRef.current; c?.getContext('2d')?.clearRect(0, 0, c.width, c.height); }}>Xóa bảng</Button>
                  <Button size="sm" onClick={() => {
                    const url = canvasRef.current?.toDataURL('image/png');
                    if (!url) return;
                    const a = document.createElement('a'); a.href = url; a.download = 'eduspace-whiteboard.png'; a.click();
                  }}><Download className="h-3.5 w-3.5" /> PNG</Button>
                </div>
              </div>
              <canvas
                ref={canvasRef}
                width={720}
                height={380}
                onPointerDown={startDraw}
                onPointerMove={moveDraw}
                onPointerUp={() => { drawingRef.current = false; }}
                onPointerLeave={() => { drawingRef.current = false; }}
                className="w-full touch-none rounded-xl border border-border bg-white"
              />
            </Card>
          )}

          {activeTool === 'dice-coin-num' && (
            <div className="grid gap-4 md:grid-cols-3">
              <Card className="space-y-3 text-center">
                <h3 className="font-display text-base font-bold">09. Xúc xắc</h3>
                <p className="font-display text-4xl font-extrabold text-primary">{diceValues.join(' · ')}</p>
                <Button size="sm" onClick={() => setDiceValues([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)])}><Dices className="h-4 w-4" /> Tung 2 viên</Button>
              </Card>
              <Card className="space-y-3 text-center">
                <h3 className="font-display text-base font-bold">10. Tung đồng xu</h3>
                <p className="font-display text-4xl font-extrabold text-accent">{coinSide}</p>
                <Button size="sm" variant="accent" onClick={() => setCoinSide(Math.random() > 0.5 ? 'Ngửa' : 'Sấp')}>Tung xu</Button>
              </Card>
              <Card className="space-y-3 text-center">
                <h3 className="font-display text-base font-bold">11. Sinh số</h3>
                <p className="font-display text-4xl font-extrabold text-secondary">{randNum ?? '—'}</p>
                <div className="flex gap-1.5">
                  <Input type="number" value={numMin} onChange={(e) => setNumMin(Number(e.target.value))} />
                  <Input type="number" value={numMax} onChange={(e) => setNumMax(Number(e.target.value))} />
                </div>
                <Button size="sm" variant="secondary" onClick={() => setRandNum(numMin + Math.floor(Math.random() * Math.max(1, numMax - numMin + 1)))}>Sinh số</Button>
              </Card>
            </div>
          )}

          {activeTool === 'traffic-light' && (
            <Card className="flex flex-col items-center space-y-5 p-8 text-center">
              <h2 className="font-display text-2xl font-extrabold text-ink">12. Đèn Giao thông Lớp học</h2>
              <div className="flex gap-5 rounded-3xl bg-slate-900 p-6">
                {(['green', 'yellow', 'red'] as const).map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setLight(color)}
                    className={`h-20 w-20 rounded-full transition ${
                      color === 'green' ? 'bg-emerald-500' : color === 'yellow' ? 'bg-amber-400' : 'bg-red-500'
                    } ${light === color ? 'scale-110 ring-4 ring-white' : 'opacity-25'}`}
                  />
                ))}
              </div>
              <p className="font-display text-xl font-bold text-ink">
                {light === 'green' ? '🟢 XANH: Thảo luận nhóm sôi nổi' : light === 'yellow' ? '🟡 VÀNG: Nói nhỏ, chuẩn bị kết thúc' : '🔴 ĐỎ: Trật tự lắng nghe'}
              </p>
            </Card>
          )}

          {activeTool === 'noise-meter' && (
            <Card className="space-y-5 p-8 text-center">
              <h2 className="font-display text-2xl font-extrabold text-ink">13. Đo độ ồn Lớp học (Web Audio API)</h2>
              <div className="mx-auto h-6 max-w-lg overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className={`h-full transition-all ${noiseLevel > 75 ? 'bg-danger' : noiseLevel > 45 ? 'bg-accent' : 'bg-success'}`}
                  style={{ width: `${noiseLevel}%` }}
                />
              </div>
              <p className="font-display text-3xl font-extrabold text-ink">{noiseLevel}%</p>
              <Button size="lg" variant={micActive ? 'danger' : 'primary'} onClick={toggleNoiseMeter}>
                {micActive ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {micActive ? 'Tắt Micro' : 'Bật đo độ ồn qua Micro'}
              </Button>
            </Card>
          )}

          {activeTool === 'live-poll' && (
            <Card className="space-y-4">
              <h2 className="font-display text-xl font-extrabold text-ink">14 & 26. Bình chọn trực tiếp & Exit Ticket cuối giờ</h2>
              {pollOptions.map((opt, idx) => {
                const total = pollOptions.reduce((s, o) => s + o.votes, 0) || 1;
                const pct = Math.round((opt.votes / total) * 100);
                return (
                  <div key={opt.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-ink">{opt.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted">{opt.votes} ({pct}%)</span>
                        <Button size="sm" variant="outline" onClick={() => setPollOptions((p) => p.map((x, i) => i === idx ? { ...x, votes: x.votes + 1 } : x))}>+1</Button>
                      </div>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-canvas">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </Card>
          )}

          {activeTool === 'word-cloud' && (
            <Card className="space-y-4">
              <h2 className="font-display text-xl font-extrabold text-ink">15. Đám mây Từ khóa</h2>
              <div className="flex gap-2">
                <Input value={wordInput} onChange={(e) => setWordInput(e.target.value)} placeholder="Nhập từ khóa học sinh đề xuất..." />
                <Button onClick={() => {
                  const w = wordInput.trim();
                  if (!w) return;
                  setWords((prev) => ({ ...prev, [w]: (prev[w] || 0) + 1 }));
                  setWordInput('');
                }}>Thêm từ</Button>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-4 rounded-2xl bg-canvas p-8">
                {Object.entries(words).map(([w, count]) => (
                  <span key={w} className="font-display font-extrabold text-primary" style={{ fontSize: `${Math.min(44, 14 + count * 5)}px` }}>
                    {w}
                  </span>
                ))}
              </div>
            </Card>
          )}

          {activeTool === 'attendance' && (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-extrabold text-ink">16 & 27. Điểm danh QR & Bộ đếm sĩ số</h2>
                <Badge variant="success">
                  Có mặt: {students.filter((s) => (attendance[s] ?? 'present') === 'present').length} / {students.length}
                </Badge>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {students.map((s) => {
                  const st = attendance[s] ?? 'present';
                  return (
                    <div key={s} className="flex items-center justify-between rounded-xl border border-border bg-canvas px-3 py-2 text-xs">
                      <span className="font-semibold text-ink">{s}</span>
                      <div className="flex gap-1">
                        {(['present', 'late', 'absent'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setAttendance((prev) => ({ ...prev, [s]: mode }))}
                            className={`rounded px-2 py-1 font-bold ${
                              st === mode
                                ? mode === 'present'
                                  ? 'bg-success text-white'
                                  : mode === 'late'
                                  ? 'bg-accent text-slate-950'
                                  : 'bg-danger text-white'
                                : 'bg-surface text-muted'
                            }`}
                          >
                            {mode === 'present' ? 'Có' : mode === 'late' ? 'Muộn' : 'Vắng'}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {activeTool === 'seating-chart' && (
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-extrabold text-ink">17. Sơ đồ Chỗ ngồi Lớp học</h2>
                <Button size="sm" onClick={() => setSeatOrder((prev) => [...prev].sort(() => Math.random() - 0.5))}>Xáo trộn chỗ ngồi</Button>
              </div>
              <div className="rounded-xl bg-primary/10 py-2 text-center text-xs font-bold text-primary">BẢNG VIẾT & BÀN GIÁO VIÊN</div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {seatOrder.map((name, idx) => (
                  <div key={`${name}-${idx}`} className="rounded-xl border border-border bg-canvas p-3 text-center text-xs font-bold text-ink">
                    Bàn {idx + 1}<br />
                    <span className="text-primary">{name}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTool === 'mystery-box' && (
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-extrabold text-ink">19. Hộp quà Bí mật</h2>
                <Button size="sm" variant="outline" onClick={() => setOpenedBoxes([])}>Đóng tất cả</Button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {boxRewards.map((reward, idx) => {
                  const open = openedBoxes.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setOpenedBoxes((prev) => (prev.includes(idx) ? prev : [...prev, idx]))}
                      className={`flex h-24 flex-col items-center justify-center rounded-2xl border p-3 text-center font-display font-bold transition ${
                        open ? 'border-accent bg-amber-50 text-ink dark:bg-amber-950/30' : 'border-primary bg-primary text-white hover:opacity-90'
                      }`}
                    >
                      {open ? <span className="text-xs">{reward}</span> : <><Gift className="mb-1 h-6 w-6" /> Hộp {idx + 1}</>}
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          {activeTool === 'question-draw' && (
            <Card className="space-y-4">
              <h2 className="font-display text-xl font-extrabold text-ink">20. Bốc thăm Câu hỏi</h2>
              <textarea rows={4} value={qBank} onChange={(e) => setQBank(e.target.value)} className="w-full rounded-xl border border-border bg-canvas p-3 text-sm text-ink" />
              <Button onClick={() => {
                const list = qBank.split('\n').map((s) => s.trim()).filter(Boolean);
                if (list.length) setDrawnQ(list[Math.floor(Math.random() * list.length)]);
              }}>Rút câu hỏi ngẫu nhiên</Button>
              {drawnQ && <div className="rounded-2xl bg-indigo-50 p-6 text-center font-display text-xl font-extrabold text-primary dark:bg-indigo-950/40">{drawnQ}</div>}
            </Card>
          )}

          {activeTool === 'ambient-music' && (
            <Card className="space-y-4 p-8 text-center">
              <h2 className="font-display text-2xl font-extrabold text-ink">21. Nhạc nền Lớp học (Ambient Focus)</h2>
              <p className="text-sm text-muted">Âm thanh hòa âm dịu nhẹ tạo bằng Web Audio API giúp học sinh tập trung làm bài.</p>
              <Button size="lg" variant={musicOn ? 'danger' : 'primary'} onClick={toggleAmbientMusic}>
                {musicOn ? <Volume2 className="h-4 w-4" /> : <Music className="h-4 w-4" />}
                {musicOn ? 'Tắt nhạc nền' : 'Bật nhạc nền êm dịu'}
              </Button>
            </Card>
          )}

          {activeTool === 'projector-board' && (
            <Card className="space-y-4">
              <h2 className="font-display text-xl font-extrabold text-ink">22 & 28. Trình chiếu Văn bản & Bảng Nội quy cỡ lớn</h2>
              <textarea rows={4} value={projectorText} onChange={(e) => setProjectorText(e.target.value)} className="w-full rounded-xl border border-border bg-canvas p-3 text-sm text-ink" />
              <div className="whitespace-pre-line rounded-2xl bg-slate-900 p-8 font-display text-2xl font-bold leading-relaxed text-white">
                {projectorText}
              </div>
            </Card>
          )}

          {activeTool === 'timetable' && (
            <Card className="space-y-4">
              <h2 className="font-display text-xl font-extrabold text-ink">23 & 24. Lịch giảng dạy & Thời khóa biểu</h2>
              <div className="divide-y divide-border rounded-xl border border-border">
                {timetable.map((row) => (
                  <div key={row.day} className="grid gap-2 p-3 text-sm sm:grid-cols-3">
                    <strong className="text-primary">{row.day}</strong>
                    <span>Sáng: {row.morning}</span>
                    <span className="text-muted">Chiều: {row.afternoon}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTool === 'task-board' && (
            <Card className="space-y-4">
              <h2 className="font-display text-xl font-extrabold text-ink">29. Bảng theo dõi Nhiệm vụ Tiết học</h2>
              <div className="flex gap-2">
                <Input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="Thêm nhiệm vụ mới..." />
                <Button onClick={() => {
                  if (!newTask.trim()) return;
                  setTasks((prev) => [...prev, { id: String(Date.now()), text: newTask.trim(), done: false }]);
                  setNewTask('');
                }}>Thêm</Button>
              </div>
              <div className="space-y-2">
                {tasks.map((tk) => (
                  <button
                    key={tk.id}
                    type="button"
                    onClick={() => setTasks((prev) => prev.map((x) => x.id === tk.id ? { ...x, done: !x.done } : x))}
                    className="flex w-full items-center gap-3 rounded-xl border border-border bg-canvas p-3 text-left text-sm"
                  >
                    <CheckSquare className={`h-4 w-4 ${tk.done ? 'text-success' : 'text-muted'}`} />
                    <span className={tk.done ? 'text-muted line-through' : 'font-semibold text-ink'}>{tk.text}</span>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
