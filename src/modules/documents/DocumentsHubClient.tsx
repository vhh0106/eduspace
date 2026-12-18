'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import * as XLSX from 'xlsx';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input, Tabs } from '@/components/ui/primitives';
import { type ShuffledExamVariant } from '@/modules/documents/exam-shuffler';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';

const SAMPLE_BANK = `Câu 1: Thủ đô của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam là gì?
*A. Hà Nội
B. TP. Hồ Chí Minh
C. Đà Nẵng
D. Huế

Câu 2: Giá trị của biểu thức 2^3 + 4 x 5 là bao nhiêu?
A. 60
*B. 28
C. 24
D. 32

Câu 3: Trong quy trình Engineering Design Process (STEAM), bước đầu tiên là gì?
*A. Xác định vấn đề
B. Chế tạo mô hình
C. Trình bày sản phẩm
D. Thử nghiệm

Câu 4: Chất khí nào chiếm tỉ lệ lớn nhất trong không khí?
A. Oxy
B. Carbon dioxide
*C. Nitơ
D. Argon`;

export function DocumentsHubClient() {
  const { toast } = useApp();
  const [tab, setTab] = useState('exam');

  // 1. Exam Shuffler Pro State
  const [schoolHeader, setSchoolHeader] = useState('TRƯỜNG THCS CHU VĂN AN');
  const [examTitle, setExamTitle] = useState('KIỂM TRA GIỮA HỌC KỲ I — NĂM HỌC 2026–2027');
  const [examSubject, setExamSubject] = useState('Môn: Tổng hợp · Thời gian: 45 phút');
  const [bankText, setBankText] = useState(SAMPLE_BANK);
  const [variantCount, setVariantCount] = useState(4);
  const [startCode, setStartCode] = useState(101);
  const [shuffling, setShuffling] = useState(false);
  const [variants, setVariants] = useState<ShuffledExamVariant[]>([]);
  const [previewIdx, setPreviewIdx] = useState(0);

  // 2. PDF Pro (Merge + Reorder, Split, Watermark)
  const [pdfFiles, setPdfFiles] = useState<File[]>([]);
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [splitRange, setSplitRange] = useState('1-2');
  const [wmFile, setWmFile] = useState<File | null>(null);
  const [wmText, setWmText] = useState('EDUSPACE - TAI LIEU BAN QUYEN');
  const [pdfWorking, setPdfWorking] = useState(false);

  // 3. Vietnamese Formatter & Auto-TOC
  const [rawDoc, setRawDoc] = useState(
    '## 1. Mục tiêu bài học\nHọc sinh   nắm vững kiến thức cơ bản ,biết vận dụng vào thực tế .\n\n## 2. Hoạt động trên lớp\nGiáo viên  chia nhóm thảo luận   và tổng kết .'
  );
  const [normalizedDoc, setNormalizedDoc] = useState('');
  const [tocItems, setTocItems] = useState<Array<{ id: string; text: string; level: number }>>([]);

  // Auto-receive exam drafted from AI Studio!
  useEffect(() => {
    const imported = sessionStorage.getItem('eduspace_draft_exam');
    if (imported && imported.trim().length > 20) {
      setBankText(imported);
      sessionStorage.removeItem('eduspace_draft_exam');
      toast({
        title: 'Đã nhận bộ đề từ AI Studio!',
        description: 'Kiểm tra lại dấu * ở đáp án đúng rồi nhấn "Trộn đề ngay".',
        variant: 'success',
      });
    }
  }, [toast]);

  const runShuffle = async () => {
    setShuffling(true);
    try {
      const res = await fetch('/api/v1/documents/shuffle-exam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText: bankText,
          variantCount: Number(variantCount),
          startCode: Number(startCode),
          shuffleQuestions: true,
          shuffleOptions: true,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Lỗi trộn đề', description: json.error?.message, variant: 'error' });
        return;
      }
      setVariants(json.data.variants);
      setPreviewIdx(0);
      toast({
        title: `Đã tạo ${json.data.variants.length} mã đề chuẩn in ấn!`,
        description: `Mỗi mã đề gồm ${json.data.questionCount} câu hỏi kèm bảng đáp án Excel.`,
        variant: 'success',
      });
    } finally {
      setShuffling(false);
    }
  };

  const renderExamBodyHtml = (variant: ShuffledExamVariant) => `
    <div style="page-break-after:always">
      <table style="width:100%;border-collapse:collapse;margin-bottom:12pt">
        <tr>
          <td style="width:45%;text-align:center;vertical-align:top"><b>${schoolHeader}</b><br/><i>Đề chính thức</i></td>
          <td style="width:55%;text-align:center;vertical-align:top"><b>${examTitle}</b><br/>${examSubject}<br/><b>MÃ ĐỀ: ${variant.examCode}</b></td>
        </tr>
      </table>
      <p style="border:1px solid #444;padding:6pt;margin-bottom:12pt">Họ và tên học sinh: .................................................... Lớp: .......... SBD: ..........</p>
      ${variant.questions
        .map(
          (q) =>
            `<p style="margin:6pt 0 2pt"><b>Câu ${q.number}:</b> ${q.stem}</p><p style="margin:0 0 6pt 16pt">${q.options
              .map((o) => `<b>${o.label}.</b> ${o.text}`)
              .join(' &nbsp;&nbsp;&nbsp; ')}</p>`
        )
        .join('')}
    </div>`;

  const downloadWordDoc = (htmlSections: string, filename: string) => {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:"Times New Roman",serif;font-size:13pt;line-height:1.45;color:#000}</style></head><body>${htmlSections}</body></html>`;
    const blob = new Blob([html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAnswerKeyExcel = () => {
    if (variants.length === 0) return;
    const maxQ = variants[0].questions.length;
    const rows: Array<Record<string, string | number>> = [];
    for (let q = 1; q <= maxQ; q++) {
      const row: Record<string, string | number> = { 'Câu': q };
      for (const v of variants) {
        row[`Mã ${v.examCode}`] = v.answerKey[q] || '';
      }
      rows.push(row);
    }
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DapAn');
    XLSX.writeFile(wb, `Bang_Dap_An_${variants.length}_Ma_De.xlsx`);
    toast({ title: 'Đã xuất bảng đáp án Excel (.xlsx)!', variant: 'success' });
  };

  const movePdfFile = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pdfFiles.length) return;
    const copy = [...pdfFiles];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setPdfFiles(copy);
  };

  const mergePdfs = async () => {
    if (pdfFiles.length < 2) {
      toast({ title: 'Chọn ít nhất 2 file PDF để gộp', variant: 'warning' });
      return;
    }
    setPdfWorking(true);
    try {
      const merged = await PDFDocument.create();
      for (const file of pdfFiles) {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save();
      const blob = new Blob([out as unknown as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `EduSpace_Merged_${pdfFiles.length}_Files.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: `Đã gộp ${pdfFiles.length} file PDF (${merged.getPageCount()} trang)!`, variant: 'success' });
    } catch {
      toast({ title: 'Không thể đọc 1 trong các file PDF (có thể file có mật khẩu).', variant: 'error' });
    } finally {
      setPdfWorking(false);
    }
  };

  const splitPdf = async () => {
    if (!splitFile) return;
    setPdfWorking(true);
    try {
      const bytes = await splitFile.arrayBuffer();
      const src = await PDFDocument.load(bytes);
      const total = src.getPageCount();
      const indices = new Set<number>();
      for (const part of splitRange.split(',').map((s) => s.trim())) {
        if (part.includes('-')) {
          const [a, b] = part.split('-').map(Number);
          for (let p = Math.max(1, a); p <= Math.min(total, b); p++) indices.add(p - 1);
        } else {
          const p = Number(part);
          if (p >= 1 && p <= total) indices.add(p - 1);
        }
      }
      if (indices.size === 0) {
        toast({ title: `Khoảng trang không hợp lệ (tài liệu có ${total} trang).`, variant: 'error' });
        return;
      }
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, Array.from(indices).sort((a, b) => a - b));
      copied.forEach((p) => outDoc.addPage(p));
      const out = await outDoc.save();
      const blob = new Blob([out as unknown as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `EduSpace_Split_${splitRange.replace(/\s+/g, '')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: `Đã tách ${indices.size} trang PDF thành công!`, variant: 'success' });
    } finally {
      setPdfWorking(false);
    }
  };

  const watermarkPdf = async () => {
    if (!wmFile || !wmText.trim()) return;
    setPdfWorking(true);
    try {
      const bytes = await wmFile.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const cleanText = wmText
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .replace(/[^\x20-\x7E]/g, ' ');

      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        page.drawText(cleanText, {
          x: width * 0.14,
          y: height * 0.42,
          size: 28,
          font,
          color: rgb(0.45, 0.45, 0.55),
          opacity: 0.25,
          rotate: degrees(32),
        });
      }
      const out = await doc.save();
      const blob = new Blob([out as unknown as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `EduSpace_Watermarked_${wmFile.name}`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: `Đã đóng dấu bản quyền lên ${doc.getPageCount()} trang PDF!`, variant: 'success' });
    } catch {
      toast({ title: 'Không thể đóng dấu tệp PDF này.', variant: 'error' });
    } finally {
      setPdfWorking(false);
    }
  };

  const runNormalize = async () => {
    const res = await fetch('/api/v1/documents/normalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: rawDoc }),
    });
    const json = await res.json();
    if (json.success) {
      setNormalizedDoc(json.data.normalized);
      setTocItems(json.data.toc);
      toast({ title: 'Đã chuẩn hóa văn bản & tạo mục lục!', variant: 'success' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="secondary">Trộn đề & PDF Chuyên nghiệp</Badge>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-ink sm:text-3xl">
            Công cụ Đề thi & Xử lý PDF
          </h1>
          <p className="mt-1 text-sm text-muted">
            Trộn nhiều mã đề chuẩn in A4 + Đáp án Excel, Gộp/Tách/Đóng dấu Watermark PDF bảo mật ngay trên trình duyệt, và Chuẩn hóa văn bản xuất Word.
          </p>
        </div>

        {/* Clean cross-links replacing weaker duplicates */}
        <div className="flex flex-wrap gap-2">
          <Link href="/teacher/classes">
            <Button size="sm" variant="outline">
              <FileSpreadsheet className="h-4 w-4" /> Sổ điểm Excel TT22
            </Button>
          </Link>
          <Link href="/tools">
            <Button size="sm" variant="outline">
              <Award className="h-4 w-4" /> Cấp Chứng nhận PDF
            </Button>
          </Link>
        </div>
      </div>

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'exam', label: 'Trộn Đề Kiểm Tra Pro' },
          { key: 'pdf', label: 'Gộp, Tách & Watermark PDF' },
          { key: 'normalize', label: 'Chuẩn hóa Văn bản & Word' },
        ]}
      />

      {/* TAB 1: EXAM SHUFFLER PRO */}
      {tab === 'exam' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
                <Shuffle className="h-5 w-5 text-primary" /> 1. Thiết lập & Ngân hàng câu hỏi
              </h2>
              <Link href="/exam-studio" className="text-xs font-semibold text-primary hover:underline">
                Tạo đề CV 7991 bằng AI →
              </Link>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <Input label="Tên trường" value={schoolHeader} onChange={(e) => setSchoolHeader(e.target.value)} />
              <Input label="Môn & Thời gian" value={examSubject} onChange={(e) => setExamSubject(e.target.value)} />
            </div>
            <Input label="Tiêu đề kỳ kiểm tra" value={examTitle} onChange={(e) => setExamTitle(e.target.value)} />

            <div className="grid grid-cols-2 gap-3">
              <Input label="Số mã đề cần trộn" type="number" min={1} max={12} value={variantCount} onChange={(e) => setVariantCount(Number(e.target.value))} />
              <Input label="Mã đề bắt đầu" type="number" min={100} max={999} value={startCode} onChange={(e) => setStartCode(Number(e.target.value))} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Dán câu hỏi (đặt dấu <code>*</code> trước đáp án đúng, VD: <code>*A. Hà Nội</code>)
              </label>
              <textarea
                rows={11}
                value={bankText}
                onChange={(e) => setBankText(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs text-ink"
              />
            </div>

            <Button onClick={runShuffle} loading={shuffling} size="lg" className="w-full">
              <Shuffle className="h-4 w-4" /> Trộn {variantCount} mã đề & Sinh bảng đáp án
            </Button>
          </Card>

          <Card className="space-y-4 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-ink">2. Xem trước A4 & Xuất Word / Excel</h2>
              {variants.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() =>
                      downloadWordDoc(
                        variants.map(renderExamBodyHtml).join(''),
                        `Tron_Bo_${variants.length}_Ma_De.doc`
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" /> Tải tất cả ({variants.length} mã)
                  </Button>
                  <Button size="sm" variant="secondary" onClick={downloadAnswerKeyExcel}>
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Đáp án Excel
                  </Button>
                </div>
              )}
            </div>

            {variants.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-canvas py-16 text-center text-sm text-muted">
                Nhấn <strong>&ldquo;Trộn mã đề&rdquo;</strong> để xem trước bản in chuẩn A4 và tải trọn bộ Word + Excel đáp án.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {variants.map((v, idx) => (
                    <button
                      key={v.examCode}
                      type="button"
                      onClick={() => setPreviewIdx(idx)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        previewIdx === idx ? 'bg-primary text-white' : 'border border-border bg-canvas text-ink'
                      }`}
                    >
                      Mã {v.examCode}
                    </button>
                  ))}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadWordDoc(
                        renderExamBodyHtml(variants[previewIdx]),
                        `De_Ma_${variants[previewIdx].examCode}.doc`
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" /> Tải riêng Mã {variants[previewIdx].examCode}
                  </Button>
                </div>

                {/* Live A4 Exam Preview */}
                <div className="max-h-[460px] space-y-3 overflow-y-auto rounded-2xl border border-border bg-white p-5 text-xs text-slate-900 shadow-inner">
                  <div className="flex justify-between border-b border-slate-300 pb-2 text-center">
                    <div className="w-5/12">
                      <p className="font-bold">{schoolHeader}</p>
                      <p className="italic text-slate-500">Đề chính thức</p>
                    </div>
                    <div className="w-7/12">
                      <p className="font-bold">{examTitle}</p>
                      <p>{examSubject}</p>
                      <p className="mt-0.5 inline-block rounded border border-slate-800 px-2 py-0.5 font-extrabold">
                        MÃ ĐỀ: {variants[previewIdx].examCode}
                      </p>
                    </div>
                  </div>

                  {variants[previewIdx].questions.map((q) => (
                    <div key={q.number} className="space-y-1">
                      <p>
                        <strong>Câu {q.number}:</strong> {q.stem}
                      </p>
                      <div className="grid grid-cols-2 gap-1 pl-3 text-slate-700">
                        {q.options.map((o) => (
                          <span key={o.label}>
                            <strong>{o.label}.</strong> {o.text}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="border-t border-slate-200 pt-2 text-[11px] text-emerald-700">
                    <strong>Đáp án Mã {variants[previewIdx].examCode}:</strong>{' '}
                    {Object.entries(variants[previewIdx].answerKey)
                      .map(([k, val]) => `${k}-${val}`)
                      .join(' · ')}
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 2: PDF PRO */}
      {tab === 'pdf' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <Layers className="h-5 w-5 text-primary" /> Gộp nhiều file PDF
            </h2>
            <input
              type="file"
              accept="application/pdf"
              multiple
              onChange={(e) => setPdfFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
              className="w-full text-xs text-muted"
            />
            {pdfFiles.length > 0 && (
              <ul className="space-y-1.5">
                {pdfFiles.map((f, idx) => (
                  <li key={`${f.name}-${idx}`} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs">
                    <span className="truncate font-medium text-ink">
                      {idx + 1}. {f.name}
                    </span>
                    <div className="flex shrink-0 gap-1">
                      <button type="button" onClick={() => movePdfFile(idx, -1)} className="rounded p-1 hover:bg-surface">
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button type="button" onClick={() => movePdfFile(idx, 1)} className="rounded p-1 hover:bg-surface">
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button type="button" onClick={() => setPdfFiles((p) => p.filter((_, i) => i !== idx))} className="rounded p-1 text-danger hover:bg-surface">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Button onClick={mergePdfs} loading={pdfWorking} disabled={pdfFiles.length < 2} className="w-full">
              Gộp {pdfFiles.length} PDF & Tải xuống
            </Button>
          </Card>

          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <FileText className="h-5 w-5 text-secondary" /> Tách trang PDF
            </h2>
            <input type="file" accept="application/pdf" onChange={(e) => setSplitFile(e.target.files?.[0] || null)} className="w-full text-xs text-muted" />
            <Input label="Khoảng trang muốn tách" value={splitRange} onChange={(e) => setSplitRange(e.target.value)} placeholder="VD: 1-3, 5" />
            <Button variant="secondary" onClick={splitPdf} loading={pdfWorking} disabled={!splitFile} className="w-full">
              Tách trang & Tải xuống
            </Button>
          </Card>

          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <ShieldCheck className="h-5 w-5 text-emerald-600" /> Đóng dấu Watermark PDF
            </h2>
            <input type="file" accept="application/pdf" onChange={(e) => setWmFile(e.target.files?.[0] || null)} className="w-full text-xs text-muted" />
            <Input label="Nội dung bản quyền đóng dấu mờ" value={wmText} onChange={(e) => setWmText(e.target.value)} />
            <Button variant="primary" onClick={watermarkPdf} loading={pdfWorking} disabled={!wmFile} className="w-full">
              Đóng dấu & Tải PDF bảo vệ
            </Button>
          </Card>
        </div>
      )}

      {/* TAB 3: FORMATTER */}
      {tab === 'normalize' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <Sparkles className="h-5 w-5 text-primary" /> Chuẩn hóa văn bản & dấu câu tiếng Việt
            </h2>
            <textarea rows={10} value={rawDoc} onChange={(e) => setRawDoc(e.target.value)} className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-ink" />
            <Button onClick={runNormalize}>Chuẩn hóa & Tạo mục lục tự động</Button>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-ink">Kết quả chuẩn hóa</h2>
              {normalizedDoc && (
                <Button size="sm" onClick={() => downloadWordDoc(`<pre style="font-family:'Times New Roman';white-space:pre-wrap">${normalizedDoc}</pre>`, 'EduSpace_VanBan_ChuanHoa.doc')}>
                  <Download className="h-3.5 w-3.5" /> Xuất Word (.doc)
                </Button>
              )}
            </div>
            {tocItems.length > 0 && (
              <div className="rounded-xl bg-canvas p-3 text-xs">
                <p className="font-bold text-ink">Mục lục tự động:</p>
                <ul className="mt-1 space-y-1 text-primary">
                  {tocItems.map((t) => (
                    <li key={t.id}>• {t.text}</li>
                  ))}
                </ul>
              </div>
            )}
            <pre className="min-h-[200px] whitespace-pre-wrap rounded-xl border border-border bg-canvas p-4 text-sm text-ink">
              {normalizedDoc || 'Nhấn "Chuẩn hóa" để sửa lỗi thừa khoảng trắng, dấu câu tiếng Việt và sinh mục lục.'}
            </pre>
          </Card>
        </div>
      )}
    </div>
  );
}
