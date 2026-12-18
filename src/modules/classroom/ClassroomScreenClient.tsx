'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import {
  ArrowRight,
  Clock,
  Crown,
  Dices,
  Download,
  Eraser,
  Gift,
  LayoutGrid,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  Music,
  Palette,
  PenTool,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  Undo2,
  Users,
  Volume2,
  VolumeX,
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

const DEFAULT_TEAMS = [
  { id: 't1', name: 'Tổ 1 — Sao Mai', score: 10 },
  { id: 't2', name: 'Tổ 2 — Trí Tuệ', score: 12 },
  { id: 't3', name: 'Tổ 3 — Sáng Tạo', score: 8 },
  { id: 't4', name: 'Tổ 4 — Tiên Phong', score: 11 },
];

const DEFAULT_BOX_REWARDS = [
  '+2 Sao thưởng',
  'Câu hỏi phụ +1 điểm',
  'Chọn 1 bạn hỗ trợ',
  'Miễn bài tập nhỏ',
  '+5 điểm cho Tổ',
  'Vỗ tay cả lớp!',
  '+1 điểm cộng',
  'Thử thách 10 giây',
  'Phần quà bí mật',
];

const WHEEL_COLORS = ['#4F46E5', '#06B6D4', '#F59E0B', '#10B981', '#EC4899', '#8B5CF6', '#0EA5E9', '#F97316'];

const STORAGE_ROSTER_KEY = 'eduspace_cs_roster_v2';
const STORAGE_TEAMS_KEY = 'eduspace_cs_teams_v2';

type WidgetKey =
  | 'wheel'
  | 'groups'
  | 'timer'
  | 'scoreboard'
  | 'whiteboard'
  | 'discipline'
  | 'randomizer'
  | 'projector';

const FLAGSHIP_WIDGETS: Array<{
  key: WidgetKey;
  title: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'wheel', title: 'Vòng quay & Gọi tên', shortDesc: 'Quay tên không lặp, lưu danh sách lớp', icon: Sparkles },
  { key: 'groups', title: 'Chia nhóm & Chỗ ngồi', shortDesc: 'Tự chia tổ cân bằng & sơ đồ bàn', icon: Users },
  { key: 'timer', title: 'Đồng hồ & Pomodoro', shortDesc: 'Vòng tiến độ lớn + Bấm giờ', icon: Clock },
  { key: 'scoreboard', title: 'Bảng điểm Đội nhóm', shortDesc: 'Cộng/trừ sao, tự xếp hạng tổ', icon: Trophy },
  { key: 'whiteboard', title: 'Bảng trắng Vẽ nhanh', shortDesc: 'Bút, tẩy, kẻ ô, Undo & xuất PNG', icon: Palette },
  { key: 'discipline', title: 'Đèn lớp & Đo độ ồn', shortDesc: 'Đèn tín hiệu + Micro Web Audio', icon: Mic },
  { key: 'randomizer', title: 'Xúc xắc & Hộp bí mật', shortDesc: 'Tung xúc xắc, xu, số & 9 hộp quà', icon: Dices },
  { key: 'projector', title: 'Trình chiếu & Bình chọn', shortDesc: 'Bảng chữ lớn + Exit Ticket', icon: Monitor },
];

function playTone(freq = 880, durationMs = 220, muted = false, type: OscillatorType = 'sine') {
  if (muted) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
    setTimeout(() => ctx.close().catch(() => {}), durationMs + 100);
  } catch {
    // ignore audio block
  }
}

export function ClassroomScreenClient() {
  const { toast } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [activeWidget, setActiveWidget] = useState<WidgetKey>('wheel');
  const [soundMuted, setSoundMuted] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);

  // Ambient Focus Music (available globally across widgets)
  const [musicOn, setMusicOn] = useState(false);
  const musicCtxRef = useRef<AudioContext | null>(null);

  // Shared Roster (persisted in localStorage)
  const [rosterText, setRosterText] = useState(DEFAULT_STUDENTS.join('\n'));
  useEffect(() => {
    try {
      const savedRoster = localStorage.getItem(STORAGE_ROSTER_KEY);
      if (savedRoster && savedRoster.trim()) setRosterText(savedRoster);
      const savedTeams = localStorage.getItem(STORAGE_TEAMS_KEY);
      if (savedTeams) {
        const parsed = JSON.parse(savedTeams);
        if (Array.isArray(parsed) && parsed.length > 0) setTeams(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const students = useMemo(
    () =>
      rosterText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    [rosterText]
  );

  const handleRosterChange = (val: string) => {
    setRosterText(val);
    setSeatOrder(val.split('\n').map((s) => s.trim()).filter(Boolean));
    try {
      localStorage.setItem(STORAGE_ROSTER_KEY, val);
    } catch {
      // ignore
    }
  };

  // 1. Wheel & No-Repeat Student Picker
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [wheelWinner, setWheelWinner] = useState('');
  const [noRepeat, setNoRepeat] = useState(true);
  const [pickedStudents, setPickedStudents] = useState<string[]>([]);

  const wheelPool = useMemo(() => {
    if (!noRepeat) return students;
    return students.filter((s) => !pickedStudents.includes(s));
  }, [students, noRepeat, pickedStudents]);

  // 2. Groups & Seating Chart
  const [groupSubTab, setGroupSubTab] = useState<'groups' | 'seating'>('groups');
  const [groupCount, setGroupCount] = useState(4);
  const [groups, setGroups] = useState<string[][]>([]);
  const [seatOrder, setSeatOrder] = useState<string[]>(DEFAULT_STUDENTS);

  useEffect(() => {
    setSeatOrder(students);
  }, [students]);

  // 3. Countdown / Pomodoro + Stopwatch
  const [timerMode, setTimerMode] = useState<'countdown' | 'stopwatch'>('countdown');
  const [totalSeconds, setTotalSeconds] = useState(300);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [customMin, setCustomMin] = useState(10);
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<string[]>([]);

  // 4. Team Scoreboard
  const [teams, setTeams] = useState(DEFAULT_TEAMS);
  const [newTeamName, setNewTeamName] = useState('');
  const updateTeams = (updater: (prev: typeof DEFAULT_TEAMS) => typeof DEFAULT_TEAMS) => {
    setTeams((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_TEAMS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };
  const maxTeamScore = Math.max(...teams.map((t) => t.score), 1);

  // 5. Whiteboard with Undo & Grid/Eraser
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const historyRef = useRef<ImageData[]>([]);
  const [penColor, setPenColor] = useState('#4F46E5');
  const [penSize, setPenSize] = useState(4);
  const [toolMode, setToolMode] = useState<'pen' | 'eraser'>('pen');
  const [boardBg, setBoardBg] = useState<'plain' | 'grid' | 'lined'>('plain');

  // 6. Traffic Light + Noise Meter
  const [light, setLight] = useState<'green' | 'yellow' | 'red'>('green');
  const [micActive, setMicActive] = useState(false);
  const [noiseLevel, setNoiseLevel] = useState(0);
  const [noiseLimit, setNoiseLimit] = useState(70);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  // 7. Randomizer (Dice, Coin, Number, Mystery Box)
  const [diceValues, setDiceValues] = useState<number[]>([6, 4]);
  const [coinSide, setCoinSide] = useState<'Sấp' | 'Ngửa'>('Ngửa');
  const [numMin, setNumMin] = useState(1);
  const [numMax, setNumMax] = useState(45);
  const [randNum, setRandNum] = useState<number | null>(null);
  const [openedBoxes, setOpenedBoxes] = useState<number[]>([]);
  const [boxRewards, setBoxRewards] = useState<string[]>(DEFAULT_BOX_REWARDS);

  // 8. Projector Board & Exit Ticket
  const [projectorTab, setProjectorTab] = useState<'board' | 'poll'>('board');
  const [projectorText, setProjectorText] = useState(
    'NHIỆM VỤ THẢO LUẬN NHÓM (10 PHÚT)\n1. Đọc đề bài và phác thảo phương án giải quyết.\n2. Thống nhất kết quả trên bảng nhóm.\n3. Đại diện nhóm trình bày trước lớp (2 phút/nhóm).'
  );
  const [projectorFontSize, setProjectorFontSize] = useState(28);
  const [projectorDark, setProjectorDark] = useState(true);
  const [pollOptions, setPollOptions] = useState([
    { label: 'Hiểu rõ & làm bài tốt', votes: 18 },
    { label: 'Hiểu cơ bản, cần thêm ví dụ', votes: 7 },
    { label: 'Cần giáo viên giảng lại', votes: 2 },
  ]);

  // Countdown tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playTone(880, 350, soundMuted);
          setTimeout(() => playTone(1174, 450, soundMuted), 220);
          toast({ title: 'Hết giờ!', description: 'Thời gian hoạt động đã kết thúc.', variant: 'warning' });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, soundMuted, toast]);

  // Stopwatch tick
  useEffect(() => {
    if (!swRunning) return;
    const id = setInterval(() => setSwMs((m) => m + 100), 100);
    return () => clearInterval(id);
  }, [swRunning]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      micCtxRef.current?.close().catch(() => {});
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

  const toggleAmbientMusic = () => {
    if (musicOn) {
      musicCtxRef.current?.close().catch(() => {});
      musicCtxRef.current = null;
      setMusicOn(false);
      return;
    }
    try {
      const ctx = new AudioContext();
      const freqs = [261.63, 329.63, 392.0]; // Soft C-major pad
      const master = ctx.createGain();
      master.gain.value = 0.025;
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

  const spinWheel = () => {
    if (spinning) return;
    if (wheelPool.length === 0) {
      toast({
        title: 'Đã gọi hết danh sách lớp!',
        description: 'Nhấn "Đặt lại danh sách đã gọi" để bắt đầu vòng mới.',
        variant: 'info',
      });
      return;
    }
    setSpinning(true);
    const chosenIndex = Math.floor(Math.random() * wheelPool.length);
    const chosenName = wheelPool[chosenIndex];
    const slice = 360 / wheelPool.length;
    const targetSliceCenter = chosenIndex * slice + slice / 2;
    const desiredFinalMod = (360 - targetSliceCenter) % 360;
    const currentMod = wheelAngle % 360;
    const deltaToTarget = (desiredFinalMod - currentMod + 360) % 360;
    const nextAngle = wheelAngle + 1440 + deltaToTarget;
    setWheelAngle(nextAngle);

    setTimeout(() => {
      setWheelWinner(chosenName);
      if (noRepeat) {
        setPickedStudents((prev) => (prev.includes(chosenName) ? prev : [...prev, chosenName]));
      }
      setSpinning(false);
      playTone(659.25, 160, soundMuted);
      setTimeout(() => playTone(880, 260, soundMuted), 150);
    }, 2800);
  };

  const makeGroups = () => {
    if (students.length === 0) return;
    const shuffled = [...students].sort(() => Math.random() - 0.5);
    const k = Math.max(2, Math.min(10, groupCount));
    const res: string[][] = Array.from({ length: k }, () => []);
    shuffled.forEach((s, i) => res[i % k].push(s));
    setGroups(res);
    playTone(720, 140, soundMuted);
  };

  const toggleNoiseMeter = async () => {
    if (micActive) {
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      micCtxRef.current?.close().catch(() => {});
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setMicActive(false);
      setNoiseLevel(0);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      micCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setNoiseLevel(Math.min(100, Math.round((avg / 130) * 100)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      toast({
        title: 'Không thể truy cập micro',
        description: 'Hãy cấp quyền micro cho trình duyệt để đo độ ồn lớp học.',
        variant: 'error',
      });
    }
  };

  // Whiteboard helpers (pointer-scaled coordinates + undo stack)
  const getCanvasPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    historyRef.current = [...historyRef.current.slice(-19), ctx.getImageData(0, 0, canvas.width, canvas.height)];
    drawingRef.current = true;
    const { x, y } = getCanvasPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPos(e);
    ctx.globalCompositeOperation = toolMode === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = toolMode === 'eraser' ? penSize * 4 : penSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const undoDraw = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || historyRef.current.length === 0) return;
    const prev = historyRef.current.pop();
    if (prev) ctx.putImageData(prev, 0, 0);
  };

  const clearBoard = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyRef.current = [...historyRef.current.slice(-19), ctx.getImageData(0, 0, canvas.width, canvas.height)];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const timerProgress = totalSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSeconds)) : 0;
  const ringRadius = 92;
  const ringCircumference = 2 * Math.PI * ringRadius;

  const wheelGradient =
    wheelPool.length > 0
      ? `conic-gradient(${wheelPool
          .map((_, i) => {
            const start = (i * 360) / wheelPool.length;
            const end = ((i + 1) * 360) / wheelPool.length;
            return `${WHEEL_COLORS[i % WHEEL_COLORS.length]} ${start}deg ${end}deg`;
          })
          .join(', ')})`
      : '#4F46E5';

  return (
    <div ref={rootRef} className={`space-y-5 bg-canvas ${fullscreen ? 'min-h-screen p-6' : 'p-1'}`}>
      {/* Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">8 Công cụ Trình chiếu Lớp học</Badge>
            <span className="text-xs text-muted">Tối ưu máy chiếu & bảng tương tác • Tự lưu danh sách lớp</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-ink sm:text-3xl">
            Classroom Screen Pro
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={rosterOpen ? 'primary' : 'outline'}
            onClick={() => setRosterOpen((o) => !o)}
          >
            <Users className="h-4 w-4" />
            Danh sách lớp ({students.length} HS)
          </Button>
          <Button
            size="sm"
            variant={musicOn ? 'secondary' : 'outline'}
            onClick={toggleAmbientMusic}
            title="Nhạc nền tập trung nhẹ nhàng"
          >
            <Music className="h-4 w-4" />
            {musicOn ? 'Đang phát nhạc' : 'Nhạc tập trung'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSoundMuted((m) => !m)}
            aria-label={soundMuted ? 'Bật âm thanh hiệu ứng' : 'Tắt âm thanh hiệu ứng'}
          >
            {soundMuted ? <VolumeX className="h-4 w-4 text-muted" /> : <Volume2 className="h-4 w-4 text-primary" />}
          </Button>
          <Button size="sm" variant="primary" onClick={toggleFullscreen}>
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            {fullscreen ? 'Thu gọn' : 'Toàn màn hình'}
          </Button>
        </div>
      </div>

      {/* Collapsible Shared Roster Drawer */}
      {rosterOpen && (
        <Card className="border-primary/30 bg-indigo-50/40 dark:bg-indigo-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                Danh sách học sinh dùng chung cho Vòng quay, Chia nhóm & Sơ đồ chỗ ngồi
              </h2>
              <p className="text-xs text-muted">
                Mỗi học sinh một dòng — tự động lưu ngay trên trình duyệt của bạn.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/teacher/classes" className="text-xs font-semibold text-primary hover:underline">
                Điểm danh & Sổ điểm chính thức <ArrowRight className="inline h-3.5 w-3.5" />
              </Link>
              <Button size="sm" variant="ghost" onClick={() => handleRosterChange(DEFAULT_STUDENTS.join('\n'))}>
                Khôi phục mẫu
              </Button>
            </div>
          </div>
          <textarea
            rows={4}
            value={rosterText}
            onChange={(e) => handleRosterChange(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink"
            placeholder="Dán danh sách học sinh từ Excel (mỗi tên một dòng)..."
          />
        </Card>
      )}

      {/* 8 Flagship Widget Dock */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
        {FLAGSHIP_WIDGETS.map((w) => {
          const Icon = w.icon;
          const active = activeWidget === w.key;
          return (
            <button
              key={w.key}
              type="button"
              onClick={() => setActiveWidget(w.key)}
              className={`flex flex-col items-center rounded-2xl border p-3 text-center transition ${
                active
                  ? 'border-primary bg-primary text-white shadow-md'
                  : 'border-border bg-surface text-ink hover:border-primary/50 hover:bg-canvas'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'text-white' : 'text-primary'}`} />
              <span className="mt-1.5 text-xs font-bold leading-tight">{w.title}</span>
            </button>
          );
        })}
      </div>

      {/* Main Projector Stage */}
      <div>
        {/* 1. WHEEL & NO-REPEAT PICKER */}
        {activeWidget === 'wheel' && (
          <Card className="p-6 sm:p-8">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="flex flex-col items-center space-y-5 lg:col-span-7">
                <div className="relative flex items-center justify-center">
                  <div className="absolute -top-3.5 z-10 h-0 w-0 border-x-[14px] border-t-[24px] border-x-transparent border-t-danger drop-shadow" />
                  <div
                    className="relative h-72 w-72 rounded-full border-4 border-surface shadow-elevated sm:h-80 sm:w-80"
                    style={{
                      background: wheelGradient,
                      transform: `rotate(${wheelAngle}deg)`,
                      transition: 'transform 2.8s cubic-bezier(0.15, 0.72, 0.1, 1)',
                    }}
                  >
                    <div className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full border-4 border-surface bg-white font-display text-xs font-extrabold text-primary shadow">
                      {wheelPool.length}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button size="lg" onClick={spinWheel} loading={spinning}>
                    <Sparkles className="h-4 w-4" /> Quay chọn học sinh!
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => {
                      setPickedStudents([]);
                      setWheelWinner('');
                    }}
                  >
                    <RotateCcw className="h-4 w-4" /> Đặt lại lượt
                  </Button>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-2xl border border-primary/20 bg-indigo-50/70 p-6 text-center dark:bg-indigo-950/40">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Học sinh được chọn</p>
                  <p className="mt-2 font-display text-3xl font-extrabold text-ink">
                    {wheelWinner || 'Sẵn sàng quay...'}
                  </p>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3 text-sm font-medium text-ink">
                  <span>Chế độ không gọi lặp lại</span>
                  <input
                    type="checkbox"
                    checked={noRepeat}
                    onChange={(e) => setNoRepeat(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                </label>

                <div className="rounded-xl border border-border bg-canvas p-4">
                  <div className="flex items-center justify-between text-xs font-bold text-muted">
                    <span>Đã gọi ({pickedStudents.length}/{students.length})</span>
                    <span>Còn lại: {wheelPool.length}</span>
                  </div>
                  {pickedStudents.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {pickedStudents.map((name) => (
                        <Badge key={name} variant="neutral">
                          {name}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted">Chưa có học sinh nào được gọi trong lượt này.</p>
                  )}
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* 2. GROUPS & SEATING CHART */}
        {activeWidget === 'groups' && (
          <Card className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={groupSubTab === 'groups' ? 'primary' : 'outline'}
                  onClick={() => setGroupSubTab('groups')}
                >
                  <Users className="h-4 w-4" /> Chia nhóm ngẫu nhiên
                </Button>
                <Button
                  size="sm"
                  variant={groupSubTab === 'seating' ? 'primary' : 'outline'}
                  onClick={() => setGroupSubTab('seating')}
                >
                  <LayoutGrid className="h-4 w-4" /> Sơ đồ chỗ ngồi
                </Button>
              </div>

              {groupSubTab === 'groups' ? (
                <div className="flex items-end gap-2">
                  <Input
                    label="Số nhóm"
                    type="number"
                    min={2}
                    max={10}
                    value={groupCount}
                    onChange={(e) => setGroupCount(Number(e.target.value))}
                    className="w-24"
                  />
                  <Button onClick={makeGroups}>
                    <Sparkles className="h-4 w-4" /> Chia nhóm ngay
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={() => {
                    setSeatOrder((prev) => [...prev].sort(() => Math.random() - 0.5));
                    playTone(700, 140, soundMuted);
                  }}
                >
                  <RotateCcw className="h-4 w-4" /> Xáo trộn chỗ ngồi
                </Button>
              )}
            </div>

            {groupSubTab === 'groups' ? (
              groups.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-canvas py-12 text-center">
                  <p className="text-sm text-muted">
                    Chọn số nhóm và nhấn <strong>&ldquo;Chia nhóm ngay&rdquo;</strong> để chia đều {students.length} học sinh.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {groups.map((grp, idx) => (
                    <div key={idx} className="rounded-2xl border border-border bg-canvas p-4">
                      <div className="flex items-center justify-between">
                        <Badge variant="primary">Nhóm {idx + 1}</Badge>
                        <span className="text-xs font-semibold text-muted">{grp.length} HS</span>
                      </div>
                      <ul className="mt-3 space-y-1.5 text-sm font-medium text-ink">
                        {grp.map((s) => (
                          <li key={s}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-primary/10 py-2.5 text-center text-xs font-extrabold tracking-widest text-primary">
                  BẢNG VIẾT &amp; BÀN GIÁO VIÊN
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {seatOrder.map((name, idx) => (
                    <div key={`${name}-${idx}`} className="rounded-2xl border border-border bg-canvas p-4 text-center">
                      <span className="text-[11px] font-semibold text-muted">Bàn {idx + 1}</span>
                      <p className="mt-1 font-display text-sm font-bold text-ink">{name}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        )}

        {/* 3. COUNTDOWN / POMODORO + STOPWATCH */}
        {activeWidget === 'timer' && (
          <Card className="p-6 sm:p-8">
            <div className="mb-6 flex justify-center gap-2">
              <Button
                size="sm"
                variant={timerMode === 'countdown' ? 'primary' : 'outline'}
                onClick={() => setTimerMode('countdown')}
              >
                Đếm ngược &amp; Pomodoro
              </Button>
              <Button
                size="sm"
                variant={timerMode === 'stopwatch' ? 'primary' : 'outline'}
                onClick={() => setTimerMode('stopwatch')}
              >
                Bấm giờ (Stopwatch)
              </Button>
            </div>

            {timerMode === 'countdown' ? (
              <div className="flex flex-col items-center space-y-6 text-center">
                <div className="relative flex h-56 w-56 items-center justify-center">
                  <svg className="h-full w-full -rotate-90" viewBox="0 0 210 210">
                    <circle
                      cx="105"
                      cy="105"
                      r={ringRadius}
                      stroke="currentColor"
                      strokeWidth="12"
                      fill="none"
                      className="text-slate-200 dark:text-slate-800"
                    />
                    <circle
                      cx="105"
                      cy="105"
                      r={ringRadius}
                      stroke="currentColor"
                      strokeWidth="12"
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringCircumference * (1 - timerProgress)}
                      className={`transition-all duration-500 ${
                        secondsLeft <= 15 && timerRunning ? 'text-danger' : 'text-primary'
                      }`}
                    />
                  </svg>
                  <span className="absolute font-display text-5xl font-extrabold tabular-nums text-ink">
                    {formatTimer(secondsLeft)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {[
                    { label: '1 phút', s: 60 },
                    { label: '3 phút', s: 180 },
                    { label: '5 phút', s: 300 },
                    { label: '15 phút', s: 900 },
                    { label: 'Pomodoro 25p', s: 1500 },
                  ].map((p) => (
                    <Button
                      key={p.s}
                      size="sm"
                      variant={totalSeconds === p.s ? 'secondary' : 'outline'}
                      onClick={() => {
                        setTimerRunning(false);
                        setTotalSeconds(p.s);
                        setSecondsLeft(p.s);
                      }}
                    >
                      {p.label}
                    </Button>
                  ))}
                  <div className="flex items-center gap-1.5 rounded-xl border border-border bg-canvas px-2 py-1">
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={customMin}
                      onChange={(e) => setCustomMin(Math.max(1, Number(e.target.value)))}
                      className="w-12 bg-transparent text-center text-xs font-bold text-ink focus:outline-none"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setTimerRunning(false);
                        setTotalSeconds(customMin * 60);
                        setSecondsLeft(customMin * 60);
                      }}
                    >
                      Đặt phút
                    </Button>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button size="lg" onClick={() => setTimerRunning((r) => !r)}>
                    <Clock className="h-4 w-4" />
                    {timerRunning ? 'Tạm dừng' : 'Bắt đầu'}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => {
                      setTimerRunning(false);
                      setSecondsLeft(totalSeconds);
                    }}
                  >
                    <RotateCcw className="h-4 w-4" /> Đặt lại
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-5 text-center">
                <p className="font-display text-7xl font-extrabold tabular-nums text-secondary">
                  {(swMs / 1000).toFixed(1)}s
                </p>
                <div className="flex gap-3">
                  <Button size="lg" onClick={() => setSwRunning((r) => !r)}>
                    {swRunning ? 'Tạm dừng' : 'Bắt đầu bấm giờ'}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => setLaps((l) => [`Mốc ${l.length + 1}: ${(swMs / 1000).toFixed(1)}s`, ...l])}
                  >
                    Ghi mốc (Lap)
                  </Button>
                  <Button
                    size="lg"
                    variant="ghost"
                    onClick={() => {
                      setSwRunning(false);
                      setSwMs(0);
                      setLaps([]);
                    }}
                  >
                    Xóa
                  </Button>
                </div>
                {laps.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {laps.map((l) => (
                      <Badge key={l} variant="neutral">
                        {l}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>
        )}

        {/* 4. TEAM SCOREBOARD */}
        {activeWidget === 'scoreboard' && (
          <Card className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-extrabold text-ink">Bảng điểm Đội nhóm &amp; Sao thưởng</h2>
                <p className="text-xs text-muted">Điểm tự lưu trên trình duyệt • Nhấn vào tên tổ để sửa trực tiếp.</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="Tên tổ/đội mới..."
                  className="rounded-xl border border-border bg-canvas px-3 py-1.5 text-xs text-ink"
                />
                <Button
                  size="sm"
                  onClick={() => {
                    if (!newTeamName.trim()) return;
                    updateTeams((prev) => [...prev, { id: `t-${Date.now()}`, name: newTeamName.trim(), score: 0 }]);
                    setNewTeamName('');
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm đội
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateTeams((prev) => prev.map((t) => ({ ...t, score: 0 })))}
                >
                  Đặt 0 điểm
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {teams.map((t) => {
                const isLeader = t.score > 0 && t.score === maxTeamScore;
                return (
                  <div
                    key={t.id}
                    className={`relative rounded-2xl border-2 p-5 text-center transition ${
                      isLeader ? 'border-amber-400 bg-amber-50/50 dark:bg-amber-950/20' : 'border-border bg-canvas'
                    }`}
                  >
                    {isLeader && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <Crown className="h-3 w-3" /> Dẫn đầu
                      </span>
                    )}
                    <div className="flex items-center justify-between gap-1">
                      <input
                        type="text"
                        value={t.name}
                        onChange={(e) =>
                          updateTeams((prev) =>
                            prev.map((x) => (x.id === t.id ? { ...x, name: e.target.value } : x))
                          )
                        }
                        className="w-full bg-transparent text-center font-display text-sm font-bold text-ink focus:outline-none"
                      />
                      {teams.length > 2 && (
                        <button
                          type="button"
                          onClick={() => updateTeams((prev) => prev.filter((x) => x.id !== t.id))}
                          className="text-muted hover:text-danger"
                          aria-label="Xóa đội"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="my-3 font-display text-6xl font-extrabold tabular-nums text-primary">{t.score}</p>
                    <div className="flex justify-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateTeams((prev) =>
                            prev.map((x) => (x.id === t.id ? { ...x, score: Math.max(0, x.score - 1) } : x))
                          )
                        }
                      >
                        -1
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          playTone(780, 120, soundMuted);
                          updateTeams((prev) =>
                            prev.map((x) => (x.id === t.id ? { ...x, score: x.score + 1 } : x))
                          );
                        }}
                      >
                        +1 ⭐
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          playTone(980, 180, soundMuted);
                          updateTeams((prev) =>
                            prev.map((x) => (x.id === t.id ? { ...x, score: x.score + 5 } : x))
                          );
                        }}
                      >
                        +5
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* 5. WHITEBOARD */}
        {activeWidget === 'whiteboard' && (
          <Card className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant={toolMode === 'pen' ? 'primary' : 'outline'}
                  onClick={() => setToolMode('pen')}
                >
                  <PenTool className="h-3.5 w-3.5" /> Bút
                </Button>
                <Button
                  size="sm"
                  variant={toolMode === 'eraser' ? 'primary' : 'outline'}
                  onClick={() => setToolMode('eraser')}
                >
                  <Eraser className="h-3.5 w-3.5" /> Tẩy
                </Button>
                <div className="flex items-center gap-1.5 px-1">
                  {['#0F172A', '#4F46E5', '#EF4444', '#10B981', '#F59E0B', '#06B6D4'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setPenColor(c);
                        setToolMode('pen');
                      }}
                      className={`h-6 w-6 rounded-full border-2 transition ${
                        penColor === c && toolMode === 'pen' ? 'scale-110 border-primary ring-2 ring-primary/40' : 'border-white shadow'
                      }`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={2}
                  max={16}
                  value={penSize}
                  onChange={(e) => setPenSize(Number(e.target.value))}
                  className="w-20 accent-primary"
                  aria-label="Độ dày nét bút"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={boardBg}
                  onChange={(e) => setBoardBg(e.target.value as 'plain' | 'grid' | 'lined')}
                  className="rounded-xl border border-border bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink"
                >
                  <option value="plain">Nền trơn</option>
                  <option value="grid">Kẻ ô ly</option>
                  <option value="lined">Kẻ ngang</option>
                </select>
                <Button size="sm" variant="outline" onClick={undoDraw}>
                  <Undo2 className="h-3.5 w-3.5" /> Hoàn tác
                </Button>
                <Button size="sm" variant="outline" onClick={clearBoard}>
                  Xóa bảng
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    const url = canvasRef.current?.toDataURL('image/png');
                    if (!url) return;
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'eduspace-whiteboard.png';
                    a.click();
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> Tải PNG
                </Button>
              </div>
            </div>
            <div
              className="overflow-hidden rounded-2xl border border-border bg-white"
              style={{
                backgroundImage:
                  boardBg === 'grid'
                    ? 'linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)'
                    : boardBg === 'lined'
                    ? 'linear-gradient(to bottom, transparent 31px, #e2e8f0 32px)'
                    : undefined,
                backgroundSize: boardBg === 'grid' ? '28px 28px' : boardBg === 'lined' ? '100% 32px' : undefined,
              }}
            >
              <canvas
                ref={canvasRef}
                width={1080}
                height={520}
                onPointerDown={startDraw}
                onPointerMove={moveDraw}
                onPointerUp={() => {
                  drawingRef.current = false;
                }}
                onPointerLeave={() => {
                  drawingRef.current = false;
                }}
                className="h-[420px] w-full cursor-crosshair touch-none"
              />
            </div>
          </Card>
        )}

        {/* 6. TRAFFIC LIGHT + MICROPHONE NOISE METER */}
        {activeWidget === 'discipline' && (
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="flex flex-col items-center space-y-5 p-8 text-center">
              <h2 className="font-display text-xl font-extrabold text-ink">Đèn Giao thông Lớp học</h2>
              <div className="flex gap-5 rounded-3xl bg-slate-900 p-6 shadow-inner">
                {(['green', 'yellow', 'red'] as const).map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      setLight(color);
                      playTone(color === 'green' ? 660 : color === 'yellow' ? 520 : 380, 160, soundMuted);
                    }}
                    className={`h-20 w-20 rounded-full transition ${
                      color === 'green' ? 'bg-emerald-500' : color === 'yellow' ? 'bg-amber-400' : 'bg-red-500'
                    } ${light === color ? 'scale-110 ring-4 ring-white' : 'opacity-25 hover:opacity-50'}`}
                  />
                ))}
              </div>
              <p className="font-display text-xl font-bold text-ink">
                {light === 'green'
                  ? '🟢 XANH: Thảo luận nhóm sôi nổi'
                  : light === 'yellow'
                  ? '🟡 VÀNG: Nói nhỏ, chuẩn bị kết thúc'
                  : '🔴 ĐỎ: Trật tự tuyệt đối & lắng nghe'}
              </p>
            </Card>

            <Card className="flex flex-col items-center justify-center space-y-5 p-8 text-center">
              <h2 className="font-display text-xl font-extrabold text-ink">Đo độ ồn Lớp học (Micro)</h2>
              <div className="w-full max-w-md space-y-2">
                <div className="h-7 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full transition-all duration-100 ${
                      noiseLevel >= noiseLimit ? 'bg-danger' : noiseLevel >= noiseLimit * 0.65 ? 'bg-accent' : 'bg-success'
                    }`}
                    style={{ width: `${noiseLevel}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Yên tĩnh</span>
                  <span>Ngưỡng cảnh báo: {noiseLimit}%</span>
                  <span>Quá ồn!</span>
                </div>
              </div>
              <p
                className={`font-display text-4xl font-extrabold tabular-nums ${
                  noiseLevel >= noiseLimit ? 'text-danger' : 'text-ink'
                }`}
              >
                {noiseLevel}%
              </p>
              <div className="flex w-full max-w-xs items-center gap-2 text-xs text-muted">
                <span>Ngưỡng:</span>
                <input
                  type="range"
                  min={30}
                  max={95}
                  value={noiseLimit}
                  onChange={(e) => setNoiseLimit(Number(e.target.value))}
                  className="flex-1 accent-primary"
                />
              </div>
              <Button size="lg" variant={micActive ? 'danger' : 'primary'} onClick={toggleNoiseMeter}>
                {micActive ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {micActive ? 'Tắt Micro' : 'Bật đo độ ồn qua Micro'}
              </Button>
            </Card>
          </div>
        )}

        {/* 7. RANDOMIZER & MYSTERY BOXES */}
        {activeWidget === 'randomizer' && (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-3">
              <Card className="space-y-3 text-center">
                <h3 className="font-display text-base font-bold text-ink">Xúc xắc 2 viên</h3>
                <div className="flex justify-center gap-3">
                  {diceValues.map((v, i) => (
                    <span
                      key={i}
                      className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-primary/30 bg-indigo-50 font-display text-3xl font-extrabold text-primary dark:bg-indigo-950/50"
                    >
                      {v}
                    </span>
                  ))}
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    playTone(620, 120, soundMuted);
                    setDiceValues([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]);
                  }}
                >
                  <Dices className="h-4 w-4" /> Tung xúc xắc
                </Button>
              </Card>

              <Card className="space-y-3 text-center">
                <h3 className="font-display text-base font-bold text-ink">Tung đồng xu</h3>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-4 border-amber-400 bg-amber-100 font-display text-lg font-extrabold text-amber-800">
                  {coinSide}
                </div>
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() => {
                    playTone(840, 120, soundMuted);
                    setCoinSide(Math.random() > 0.5 ? 'Ngửa' : 'Sấp');
                  }}
                >
                  Tung đồng xu
                </Button>
              </Card>

              <Card className="space-y-3 text-center">
                <h3 className="font-display text-base font-bold text-ink">Sinh số ngẫu nhiên</h3>
                <p className="font-display text-5xl font-extrabold tabular-nums text-secondary">{randNum ?? '—'}</p>
                <div className="flex items-center justify-center gap-2">
                  <input
                    type="number"
                    value={numMin}
                    onChange={(e) => setNumMin(Number(e.target.value))}
                    className="w-20 rounded-xl border border-border bg-canvas px-2 py-1 text-center text-xs font-bold text-ink"
                  />
                  <span className="text-xs text-muted">đến</span>
                  <input
                    type="number"
                    value={numMax}
                    onChange={(e) => setNumMax(Number(e.target.value))}
                    className="w-20 rounded-xl border border-border bg-canvas px-2 py-1 text-center text-xs font-bold text-ink"
                  />
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    playTone(760, 120, soundMuted);
                    setRandNum(numMin + Math.floor(Math.random() * Math.max(1, numMax - numMin + 1)));
                  }}
                >
                  Chọn số
                </Button>
              </Card>
            </div>

            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-extrabold text-ink">9 Hộp quà Bí mật</h3>
                  <p className="text-xs text-muted">Nhấn vào hộp để mở phần thưởng cho học sinh trả lời đúng.</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setOpenedBoxes([]);
                    setBoxRewards((prev) => [...prev].sort(() => Math.random() - 0.5));
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Đóng &amp; xáo trộn lại
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {boxRewards.map((reward, idx) => {
                  const open = openedBoxes.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (!open) playTone(880, 180, soundMuted);
                        setOpenedBoxes((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
                      }}
                      className={`flex h-24 flex-col items-center justify-center rounded-2xl border-2 p-3 text-center font-display font-bold transition ${
                        open
                          ? 'border-amber-400 bg-amber-50 text-ink dark:bg-amber-950/30'
                          : 'border-primary bg-gradient-to-br from-indigo-500 to-primary text-white shadow hover:scale-[1.02]'
                      }`}
                    >
                      {open ? (
                        <span className="text-sm">{reward}</span>
                      ) : (
                        <>
                          <Gift className="mb-1 h-6 w-6" />
                          <span>Hộp #{idx + 1}</span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* 8. PROJECTOR BOARD & EXIT TICKET POLL */}
        {activeWidget === 'projector' && (
          <Card className="space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={projectorTab === 'board' ? 'primary' : 'outline'}
                  onClick={() => setProjectorTab('board')}
                >
                  Bảng Trình chiếu cỡ lớn
                </Button>
                <Button
                  size="sm"
                  variant={projectorTab === 'poll' ? 'primary' : 'outline'}
                  onClick={() => setProjectorTab('poll')}
                >
                  Bình chọn cuối giờ (Exit Ticket)
                </Button>
              </div>
              {projectorTab === 'board' && (
                <div className="flex items-center gap-3 text-xs text-muted">
                  <span>Cỡ chữ: {projectorFontSize}px</span>
                  <input
                    type="range"
                    min={18}
                    max={48}
                    value={projectorFontSize}
                    onChange={(e) => setProjectorFontSize(Number(e.target.value))}
                    className="w-24 accent-primary"
                  />
                  <Button size="sm" variant="outline" onClick={() => setProjectorDark((d) => !d)}>
                    {projectorDark ? 'Nền sáng' : 'Nền tối'}
                  </Button>
                </div>
              )}
            </div>

            {projectorTab === 'board' ? (
              <div className="space-y-4">
                <div
                  className={`min-h-[220px] whitespace-pre-line rounded-2xl p-8 font-display font-bold leading-relaxed shadow-inner ${
                    projectorDark ? 'bg-slate-900 text-white' : 'border border-border bg-white text-slate-900'
                  }`}
                  style={{ fontSize: `${projectorFontSize}px` }}
                >
                  {projectorText}
                </div>
                <textarea
                  rows={3}
                  value={projectorText}
                  onChange={(e) => setProjectorText(e.target.value)}
                  className="w-full rounded-xl border border-border bg-canvas p-3 text-sm text-ink"
                  placeholder="Nhập hướng dẫn, nội quy hoặc nhiệm vụ chiếu lên bảng..."
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink">Hôm nay cả lớp hiểu bài ở mức nào?</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPollOptions((p) => p.map((o) => ({ ...o, votes: 0 })))}
                  >
                    Đặt lại phiếu
                  </Button>
                </div>
                {pollOptions.map((opt, idx) => {
                  const total = pollOptions.reduce((s, o) => s + o.votes, 0) || 1;
                  const pct = Math.round((opt.votes / total) * 100);
                  return (
                    <div key={opt.label} className="space-y-1.5 rounded-xl border border-border bg-canvas p-3.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-bold text-ink">{opt.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-primary">
                            {opt.votes} HS ({pct}%)
                          </span>
                          <Button
                            size="sm"
                            onClick={() => {
                              playTone(760, 100, soundMuted);
                              setPollOptions((p) =>
                                p.map((x, i) => (i === idx ? { ...x, votes: x.votes + 1 } : x))
                              );
                            }}
                          >
                            +1
                          </Button>
                        </div>
                      </div>
                      <div className="h-3.5 overflow-hidden rounded-full bg-surface">
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
