'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  Award,
  CheckCircle2,
  Copy,
  Download,
  FileSearch,
  FlaskConical,
  Lightbulb,
  Loader2,
  QrCode,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { classifyPh, computeOhmLaw, computePendulumPeriod } from './helpers';

type ExtensionTab = 'virtual-lab' | 'pdf-chat' | 'certificates' | 'qr';

interface ChatSession {
  id: string;
  documentName: string;
  documentText: string;
  messagesJson: Array<{ role: 'user' | 'assistant'; text: string; createdAt: string }>;
}

interface CertItem {
  id: string;
  verifyCode: string;
  recipientName: string;
  title: string;
  achievement: string;
  schoolName: string;
  signatory: string;
  issuedDate: string;
}

interface QrItem {
  id: string;
  shortCode: string;
  title: string;
  targetUrl: string;
  category: string;
  scanCount: number;
  shortUrl: string;
  qrDataUrl: string;
}

function stripDiacriticsForStandardFont(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^\x20-\x7E]/g, ' ');
}

export function ExtensionsSuiteClient({
  isLoggedIn,
  initialTab = 'virtual-lab',
}: {
  isLoggedIn: boolean;
  initialTab?: ExtensionTab;
}) {
  const [tab, setTab] = useState<ExtensionTab>(initialTab);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'virtual-lab', label: 'Phòng Thí nghiệm Ảo (Virtual Lab)', icon: FlaskConical },
          { id: 'pdf-chat', label: 'AI Chat With PDF', icon: FileSearch },
          { id: 'certificates', label: 'Tạo & Xác thực Chứng nhận', icon: Award },
          { id: 'qr', label: 'Trình tạo & Quản lý Mã QR', icon: QrCode },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as ExtensionTab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                tab === item.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'border border-border bg-surface text-muted hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'virtual-lab' && <VirtualLabPanel />}
      {tab === 'pdf-chat' && <PdfChatPanel isLoggedIn={isLoggedIn} />}
      {tab === 'certificates' && <CertificatesPanel isLoggedIn={isLoggedIn} />}
      {tab === 'qr' && <QrManagerPanel isLoggedIn={isLoggedIn} />}
    </div>
  );
}

/* ==================== 1. INTERACTIVE VIRTUAL LAB ==================== */
function VirtualLabPanel() {
  // Experiment A: Ohm's Law
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(6);
  const ohm = computeOhmLaw(voltage, resistance);
  const glowOpacity = Math.min(1, ohm.powerW / 40);

  // Experiment B: Simple Pendulum
  const [lengthM, setLengthM] = useState(1.0);
  const [gravity, setGravity] = useState(9.81);
  const [angleDeg, setAngleDeg] = useState(0);
  const pendulum = computePendulumPeriod(lengthM, gravity);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const omega = (2 * Math.PI) / pendulum.periodSec;
    function tick(now: number) {
      const t = (now - start) / 1000;
      setAngleDeg(28 * Math.cos(omega * t));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pendulum.periodSec]);

  // Experiment C: pH & Litmus
  const [phValue, setPhValue] = useState(7.0);
  const phInfo = classifyPh(phValue);

  const rad = (angleDeg * Math.PI) / 180;
  const ropePx = 45 + lengthM * 32;
  const bobX = 120 + Math.sin(rad) * ropePx;
  const bobY = 20 + Math.cos(rad) * ropePx;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Ohm's Law */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <Badge variant="primary">Vật lý · Điện học</Badge>
          <span className="font-mono text-xs font-bold text-primary">I = U / R</span>
        </div>
        <h3 className="text-lg font-extrabold text-ink">Thí nghiệm Định luật Ohm</h3>

        <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-900 p-5 text-white">
          <Lightbulb
            className="h-14 w-14 transition-all"
            style={{
              color: `rgba(250, 204, 21, ${0.25 + glowOpacity * 0.75})`,
              filter: `drop-shadow(0 0 ${Math.round(glowOpacity * 18)}px rgba(250,204,21,0.9))`,
            }}
          />
          <p className="mt-2 font-mono text-lg font-extrabold text-amber-300">
            I = {ohm.currentA} A · P = {ohm.powerW} W
          </p>
        </div>

        <div className="space-y-3 text-xs">
          <label className="block">
            <span className="flex justify-between font-semibold text-ink">
              <span>Hiệu điện thế U (Vôn)</span>
              <span className="font-mono text-primary">{voltage} V</span>
            </span>
            <input
              type="range"
              min={1}
              max={24}
              step={1}
              value={voltage}
              onChange={(e) => setVoltage(Number(e.target.value))}
              className="mt-1 w-full accent-primary"
            />
          </label>
          <label className="block">
            <span className="flex justify-between font-semibold text-ink">
              <span>Điện trở R (Ω)</span>
              <span className="font-mono text-primary">{resistance} Ω</span>
            </span>
            <input
              type="range"
              min={1}
              max={30}
              step={1}
              value={resistance}
              onChange={(e) => setResistance(Number(e.target.value))}
              className="mt-1 w-full accent-primary"
            />
          </label>
        </div>
      </Card>

      {/* Simple Pendulum */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <Badge variant="secondary">Vật lý · Cơ học</Badge>
          <span className="font-mono text-xs font-bold text-secondary">T = 2π√(L/g)</span>
        </div>
        <h3 className="text-lg font-extrabold text-ink">Con lắc đơn (Dao động điều hòa)</h3>

        <div className="flex flex-col items-center rounded-2xl bg-slate-50 p-3 dark:bg-slate-900">
          <svg width="240" height="145" viewBox="0 0 240 145" aria-label="Mô phỏng con lắc đơn">
            <line x1="60" y1="20" x2="180" y2="20" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
            <line x1="120" y1="20" x2={bobX} y2={bobY} stroke="#4F46E5" strokeWidth="2.5" />
            <circle cx={bobX} cy={bobY} r="12" fill="#06B6D4" stroke="#0F172A" strokeWidth="2" />
          </svg>
          <p className="font-mono text-sm font-extrabold text-primary">
            Chu kỳ T = {pendulum.periodSec}s · f = {pendulum.frequencyHz} Hz
          </p>
        </div>

        <div className="space-y-3 text-xs">
          <label className="block">
            <span className="flex justify-between font-semibold text-ink">
              <span>Chiều dài dây L (m)</span>
              <span className="font-mono text-primary">{lengthM.toFixed(1)} m</span>
            </span>
            <input
              type="range"
              min={0.2}
              max={2.5}
              step={0.1}
              value={lengthM}
              onChange={(e) => setLengthM(Number(e.target.value))}
              className="mt-1 w-full accent-primary"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Trái Đất (9.81)', g: 9.81 },
              { label: 'Mặt Trăng (1.62)', g: 1.62 },
              { label: 'Sao Hỏa (3.71)', g: 3.71 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setGravity(p.g)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  gravity === p.g ? 'bg-primary text-white' : 'border border-border bg-canvas text-muted'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* pH Scale */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <Badge variant="success">Hóa học · Dung dịch</Badge>
          <span className="font-mono text-xs font-bold text-emerald-600">pH 0 → 14</span>
        </div>
        <h3 className="text-lg font-extrabold text-ink">Mô phỏng Thang pH & Quỳ tím</h3>

        <div
          className="flex flex-col items-center justify-center rounded-2xl p-6 text-center text-white transition-colors"
          style={{ backgroundColor: phInfo.colorHex }}
        >
          <span className="font-mono text-4xl font-black">pH {phValue.toFixed(1)}</span>
          <p className="mt-1 text-xs font-semibold">{phInfo.labelVi}</p>
        </div>

        <div className="space-y-3 text-xs">
          <label className="block">
            <span className="flex justify-between font-semibold text-ink">
              <span>Điều chỉnh độ pH</span>
              <span className="font-mono">{phValue.toFixed(1)}</span>
            </span>
            <input
              type="range"
              min={0}
              max={14}
              step={0.5}
              value={phValue}
              onChange={(e) => setPhValue(Number(e.target.value))}
              className="mt-1 w-full accent-primary"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Chanh (2.0)', v: 2.0 },
              { label: 'Sữa (6.5)', v: 6.5 },
              { label: 'Nước (7.0)', v: 7.0 },
              { label: 'Xà phòng (10.0)', v: 10.0 },
              { label: 'NaOH (13.5)', v: 13.5 },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setPhValue(s.v)}
                className="rounded-lg border border-border bg-canvas px-2 py-1 text-[11px] font-semibold text-ink hover:border-primary"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ==================== 2. AI CHAT WITH PDF ==================== */
function PdfChatPanel({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const [docName, setDocName] = useState('Quy chế đánh giá học sinh Thông tư 22.txt');
  const [docText, setDocText] = useState(
    'Thông tư 22/2021/TT-BGDĐT quy định về đánh giá học sinh THCS và THPT: Đánh giá thường xuyên được thực hiện thông qua hỏi - đáp, viết, thuyết trình, thực hành, thí nghiệm, sản phẩm học tập. Đánh giá định kỳ gồm kiểm tra giữa kỳ (hệ số 2) và cuối kỳ (hệ số 3). Kết quả rèn luyện chia thành 4 mức: Tốt, Khá, Đạt, Chưa đạt.'
  );
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metaInfo, setMetaInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoggedIn) return;
    fetch('/api/v1/ai/chat-pdf', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => {
        if (Array.isArray(j.data)) setSessions(j.data);
      })
      .catch(() => {});
  }, [isLoggedIn]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocName(file.name);
    const text = await file.text();
    // Extract readable text segments for plain text/markdown or fallback note for binary PDF
    const printable = text.replace(/[^\x20-\x7E\u00C0-\u1EF9\n\r\t]/g, ' ').replace(/\s{3,}/g, ' ').trim();
    if (printable.length >= 40) {
      setDocText(printable.slice(0, 20_000));
      setActiveId(undefined);
    } else {
      setError('Tệp PDF dạng ảnh scan — vui lòng dán nội dung văn bản vào khung bên dưới để AI phân tích chính xác nhất.');
    }
  }

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/ai/chat-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: activeId,
          documentName: docName,
          documentText: docText,
          question,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể gửi câu hỏi.');
        return;
      }
      const updatedSession = json.data.session as ChatSession;
      setActiveId(updatedSession.id);
      setSessions((prev) => [updatedSession, ...prev.filter((s) => s.id !== updatedSession.id)]);
      setQuestion('');
      setMetaInfo(`Provider: ${json.data.provider} (${json.data.model}) · AI Credit còn lại: ${json.data.remainingCredits}`);
    } finally {
      setAsking(false);
    }
  }

  const activeSession = sessions.find((s) => s.id === activeId);

  if (!isLoggedIn) {
    return (
      <Card className="py-10 text-center">
        <p className="text-sm text-muted">
          Vui lòng{' '}
          <Link href="/login" className="font-bold text-primary hover:underline">
            đăng nhập
          </Link>{' '}
          để trò chuyện với tài liệu bằng Gemini AI (1 AI Credit/lượt).
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="space-y-4">
        <h3 className="text-base font-bold text-ink">1. Nạp tài liệu (PDF / TXT / Dán nội dung)</h3>
        <input type="file" accept=".txt,.md,.csv,.pdf" onChange={handleFileUpload} className="w-full text-xs text-muted" />
        <Input label="Tên tài liệu" value={docName} onChange={(e) => setDocName(e.target.value)} />
        <div className="space-y-1">
          <label className="block text-xs font-medium text-ink">Nội dung văn bản (tối đa 25.000 ký tự)</label>
          <textarea
            rows={7}
            value={docText}
            onChange={(e) => {
              setDocText(e.target.value);
              setActiveId(undefined);
            }}
            className="w-full rounded-xl border border-border bg-surface p-3 text-xs text-ink"
          />
        </div>
        {sessions.length > 0 && (
          <div className="space-y-1.5 border-t border-border pt-3">
            <p className="text-xs font-bold text-muted">Phiên hỏi đáp gần đây</p>
            {sessions.slice(0, 5).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setActiveId(s.id);
                  setDocName(s.documentName);
                  setDocText(s.documentText);
                }}
                className={`block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold ${
                  activeId === s.id ? 'bg-primary text-white' : 'bg-canvas text-ink hover:bg-primary/10'
                }`}
              >
                {s.documentName}
              </button>
            ))}
          </div>
        )}
      </Card>

      <Card className="flex flex-col justify-between space-y-4 lg:col-span-2">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-ink">2. Hỏi đáp thông minh với tài liệu (1 AI Credit/câu)</h3>
            {metaInfo && <Badge variant="success">{metaInfo}</Badge>}
          </div>

          <div className="max-h-[380px] space-y-3 overflow-y-auto rounded-2xl border border-border bg-canvas p-4">
            {!activeSession || activeSession.messagesJson.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted">
                Hãy đặt câu hỏi về tài liệu bên trái — ví dụ: &ldquo;Tóm tắt 3 ý chính&rdquo; hoặc &ldquo;Tạo 5 câu trắc nghiệm từ tài liệu này&rdquo;.
              </p>
            ) : (
              activeSession.messagesJson.map((m, i) => (
                <div
                  key={i}
                  className={`rounded-xl p-3 text-xs whitespace-pre-line ${
                    m.role === 'user'
                      ? 'ml-8 bg-primary text-white'
                      : 'mr-8 border border-border bg-surface text-ink'
                  }`}
                >
                  <p className="mb-1 text-[10px] font-bold uppercase opacity-75">
                    {m.role === 'user' ? 'Bạn' : 'EduSpace AI'}
                  </p>
                  {m.text}
                </div>
              ))
            )}
          </div>
        </div>

        <form onSubmit={handleAsk} className="space-y-2">
          {error && <p className="text-xs font-semibold text-danger">{error}</p>}
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Hỏi bất cứ điều gì về nội dung tài liệu..."
              className="flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink"
            />
            <Button type="submit" loading={asking}>
              <Sparkles className="h-4 w-4" />
              Hỏi AI
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

/* ==================== 3. CERTIFICATE BUILDER & VERIFIER ==================== */
function CertificatesPanel({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [certs, setCerts] = useState<CertItem[]>([]);
  const [title, setTitle] = useState('GIẤY CHỨNG NHẬN THÀNH TÍCH HỌC TẬP');
  const [achievement, setAchievement] = useState('Đã hoàn thành xuất sắc Dự án STEAM & Tư duy Sáng tạo năm học 2026');
  const [schoolName, setSchoolName] = useState('Trường THCS Chu Văn An — EduSpace');
  const [signatory, setSignatory] = useState('Hiệu trưởng Nguyễn Văn An');
  const [issuedDate, setIssuedDate] = useState('18/12/2026');
  const [recipientsText, setRecipientsText] = useState('Nguyễn Minh Anh\nTrần Gia Bảo\nLê Thảo Nhi');
  const [issuing, setIssuing] = useState(false);

  // Public verifier
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] = useState<{ found: boolean; cert?: CertItem; msg?: string } | null>(null);

  useEffect(() => {
    if (!isLoggedIn) return;
    fetch('/api/v1/certificates', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => {
        if (Array.isArray(j.data)) setCerts(j.data);
      })
      .catch(() => {});
  }, [isLoggedIn]);

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    const recipients = recipientsText
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    if (recipients.length === 0) return;
    setIssuing(true);
    try {
      const res = await fetch('/api/v1/certificates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipients, title, achievement, schoolName, signatory, issuedDate }),
      });
      const json = await res.json();
      if (res.ok && json.data?.certificates) {
        setCerts((prev) => [...json.data.certificates, ...prev]);
      }
    } finally {
      setIssuing(false);
    }
  }

  async function handleDownloadPdf(cert: CertItem) {
    const doc = await PDFDocument.create();
    const page = doc.addPage([842, 595]); // A4 Landscape
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const regular = await doc.embedFont(StandardFonts.Helvetica);

    page.drawRectangle({ x: 24, y: 24, width: 794, height: 547, borderColor: rgb(0.31, 0.27, 0.9), borderWidth: 4 });
    page.drawRectangle({ x: 34, y: 34, width: 774, height: 527, borderColor: rgb(0.96, 0.62, 0.04), borderWidth: 1.5 });

    page.drawText(stripDiacriticsForStandardFont(cert.schoolName).toUpperCase(), {
      x: 70,
      y: 500,
      size: 14,
      font: bold,
      color: rgb(0.25, 0.25, 0.35),
    });
    page.drawText(stripDiacriticsForStandardFont(cert.title).toUpperCase(), {
      x: 70,
      y: 440,
      size: 26,
      font: bold,
      color: rgb(0.31, 0.27, 0.9),
    });
    page.drawText('CHUNG NHAN TRAO TANG / PRESENTED TO:', {
      x: 70,
      y: 385,
      size: 12,
      font: regular,
      color: rgb(0.4, 0.45, 0.52),
    });
    page.drawText(stripDiacriticsForStandardFont(cert.recipientName), {
      x: 70,
      y: 330,
      size: 34,
      font: bold,
      color: rgb(0.06, 0.09, 0.16),
    });
    page.drawText(stripDiacriticsForStandardFont(cert.achievement).slice(0, 95), {
      x: 70,
      y: 270,
      size: 14,
      font: regular,
      color: rgb(0.15, 0.2, 0.3),
    });
    page.drawText(`Ngay cap / Date: ${cert.issuedDate}`, { x: 70, y: 120, size: 12, font: regular });
    page.drawText(`Nguoi ky / Signatory: ${stripDiacriticsForStandardFont(cert.signatory)}`, {
      x: 470,
      y: 120,
      size: 12,
      font: bold,
    });
    page.drawText(`Ma xac thuc / Verify Code: ${cert.verifyCode} (vhhedu.tech/tools)`, {
      x: 70,
      y: 65,
      size: 10,
      font: regular,
      color: rgb(0.4, 0.45, 0.55),
    });

    const bytes = await doc.save();
    const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ChungNhan_${cert.verifyCode}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    const res = await fetch(`/api/v1/certificates?code=${encodeURIComponent(verifyCode.trim())}`);
    const json = await res.json();
    if (res.ok && json.data?.certificate) {
      setVerifyResult({ found: true, cert: json.data.certificate });
    } else {
      setVerifyResult({ found: false, msg: json?.error?.message || 'Không tìm thấy mã chứng nhận.' });
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <h3 className="text-base font-bold text-ink">Cấp Giấy khen & Chứng nhận hàng loạt (có mã xác thực)</h3>
          {!isLoggedIn ? (
            <p className="text-sm text-muted">
              <Link href="/login" className="font-bold text-primary hover:underline">
                Đăng nhập
              </Link>{' '}
              để phát hành chứng nhận lưu trữ trong PostgreSQL.
            </p>
          ) : (
            <form onSubmit={handleIssue} className="space-y-3">
              <Input label="Tiêu đề chứng nhận" required value={title} onChange={(e) => setTitle(e.target.value)} />
              <Input label="Nội dung thành tích" required value={achievement} onChange={(e) => setAchievement(e.target.value)} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Đơn vị cấp" required value={schoolName} onChange={(e) => setSchoolName(e.target.value)} />
                <Input label="Người ký" required value={signatory} onChange={(e) => setSignatory(e.target.value)} />
              </div>
              <Input label="Ngày cấp" required value={issuedDate} onChange={(e) => setIssuedDate(e.target.value)} />
              <div className="space-y-1">
                <label className="block text-xs font-medium text-ink">Danh sách người nhận (mỗi dòng 1 họ tên)</label>
                <textarea
                  rows={4}
                  required
                  value={recipientsText}
                  onChange={(e) => setRecipientsText(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink"
                />
              </div>
              <Button type="submit" loading={issuing}>
                <Award className="h-4 w-4" />
                Phát hành chứng nhận & Tạo mã xác thực
              </Button>
            </form>
          )}
        </Card>

        <Card className="space-y-4">
          <h3 className="text-base font-bold text-ink">Tra cứu xác thực Chứng nhận công khai</h3>
          <form onSubmit={handleVerify} className="flex gap-2">
            <input
              type="text"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
              placeholder="Nhập mã VD: EDU-AWARD-1A2B3C4D"
              className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-mono text-ink"
            />
            <Button type="submit" variant="secondary">
              <Search className="h-4 w-4" />
              Kiểm tra
            </Button>
          </form>

          {verifyResult && (
            <div
              className={`rounded-xl border p-4 text-xs ${
                verifyResult.found
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : 'border-danger/30 bg-danger/10 text-danger'
              }`}
            >
              {verifyResult.found && verifyResult.cert ? (
                <div className="space-y-1">
                  <p className="flex items-center gap-1.5 text-sm font-extrabold">
                    <CheckCircle2 className="h-4 w-4" /> Chứng nhận hợp lệ!
                  </p>
                  <p>Người nhận: <strong>{verifyResult.cert.recipientName}</strong></p>
                  <p>Danh hiệu: {verifyResult.cert.title}</p>
                  <p>Đơn vị: {verifyResult.cert.schoolName} · Ngày cấp: {verifyResult.cert.issuedDate}</p>
                </div>
              ) : (
                <p className="font-semibold">{verifyResult.msg}</p>
              )}
            </div>
          )}

          {certs.length > 0 && (
            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-xs font-bold text-muted">Chứng nhận đã phát hành ({certs.length})</p>
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {certs.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-canvas p-3 text-xs">
                    <div>
                      <p className="font-bold text-ink">{c.recipientName}</p>
                      <p className="font-mono text-[11px] text-primary">{c.verifyCode}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => handleDownloadPdf(c)}>
                      <Download className="h-3.5 w-3.5" />
                      Tải PDF
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ==================== 4. QR GENERATOR & SCAN TRACKER ==================== */
function QrManagerPanel({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [items, setItems] = useState<QrItem[]>([]);
  const [loading, setLoading] = useState(isLoggedIn);
  const [title, setTitle] = useState('');
  const [targetUrl, setTargetUrl] = useState('https://www.vhhedu.tech/join');
  const [category, setCategory] = useState('Lớp học');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadQr = useCallback(async () => {
    if (!isLoggedIn) return;
    try {
      const res = await fetch('/api/v1/qr-codes', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && Array.isArray(json.data)) setItems(json.data);
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    loadQr();
  }, [loadQr]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/qr-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, targetUrl, category }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Không thể tạo mã QR.');
        return;
      }
      setItems((prev) => [json.data, ...prev]);
      setTitle('');
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/v1/qr-codes?id=${id}`, { method: 'DELETE' });
    if (res.ok) setItems((prev) => prev.filter((x) => x.id !== id));
  }

  if (!isLoggedIn) {
    return (
      <Card className="py-10 text-center">
        <p className="text-sm text-muted">
          <Link href="/login" className="font-bold text-primary hover:underline">
            Đăng nhập
          </Link>{' '}
          để tạo mã QR rút gọn và thống kê lượt quét thực tế.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={handleCreate} className="grid gap-3 md:grid-cols-4 md:items-end">
          <Input label="Tên mã QR" required placeholder="VD: Phòng thi đấu Toán 5A" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input label="Liên kết đích (https://...)" required value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)} />
          <Input label="Nhóm" value={category} onChange={(e) => setCategory(e.target.value)} />
          <Button type="submit" loading={creating}>
            <Send className="h-4 w-4" />
            Tạo mã QR
          </Button>
        </form>
        {error && <p className="mt-2 text-xs font-semibold text-danger">{error}</p>}
      </Card>

      {loading ? (
        <div className="flex justify-center py-8 text-muted">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : items.length === 0 ? (
        <Card className="py-8 text-center text-sm text-muted">Chưa có mã QR nào. Hãy tạo mã QR đầu tiên bên trên!</Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="space-y-3 text-center">
              <div className="flex items-center justify-between text-xs">
                <Badge variant="primary">{item.category}</Badge>
                <span className="font-bold text-emerald-600">{item.scanCount} lượt quét</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.qrDataUrl} alt={item.title} className="mx-auto h-44 w-44 rounded-xl border border-border bg-white p-2" />
              <div className="space-y-0.5">
                <h4 className="font-bold text-ink">{item.title}</h4>
                <p className="truncate font-mono text-[11px] text-primary">{item.shortUrl}</p>
              </div>
              <div className="flex justify-center gap-2">
                <a href={item.qrDataUrl} download={`QR_${item.shortCode}.png`}>
                  <Button size="sm" variant="outline">
                    <Download className="h-3.5 w-3.5" /> PNG
                  </Button>
                </a>
                <Button size="sm" variant="outline" onClick={() => navigator.clipboard?.writeText(item.shortUrl)}>
                  <Copy className="h-3.5 w-3.5" /> Chép link
                </Button>
                <Button size="sm" variant="ghost" onClick={() => handleDelete(item.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-danger" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
