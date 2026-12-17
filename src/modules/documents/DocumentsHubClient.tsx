'use client';

import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import * as XLSX from 'xlsx';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input, Tabs } from '@/components/ui/primitives';
import {
  calculateGradebookRow,
  renderMailMerge,
  type ShuffledExamVariant,
} from '@/modules/documents/exam-shuffler';
import { Award, Download, FileSpreadsheet, FileText, Layers, Shuffle, Sparkles } from 'lucide-react';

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

const ALL_19_DOC_TOOLS = [
  { name: '01. Trộn đề kiểm tra nhiều mã đề', ready: true, tab: 'exam' },
  { name: '02. Tạo đáp án tự động từ ngân hàng câu hỏi', ready: true, tab: 'exam' },
  { name: '03. Gộp nhiều file PDF', ready: true, tab: 'pdf' },
  { name: '04. Tách trang tài liệu PDF', ready: true, tab: 'pdf' },
  { name: '05. Nhập danh sách học sinh từ Excel', ready: true, tab: 'gradebook' },
  { name: '06. Xuất bảng điểm Excel chuẩn TT22', ready: true, tab: 'gradebook' },
  { name: '07. Tạo giấy khen hàng loạt', ready: true, tab: 'certificates' },
  { name: '08. Tạo chứng nhận hàng loạt', ready: true, tab: 'certificates' },
  { name: '09. Trộn thư Mail Merge', ready: true, tab: 'certificates' },
  { name: '10. Chuẩn hóa văn bản & dấu câu tiếng Việt', ready: true, tab: 'normalize' },
  { name: '11. Chuẩn hóa font chữ xuất Word', ready: true, tab: 'normalize' },
  { name: '12. Tạo mục lục tự động', ready: true, tab: 'normalize' },
  { name: '13. Đánh số trang in ấn (CSS Print)', ready: true, tab: 'normalize' },
  { name: '14. Chuyển đổi tài liệu HTML/Markdown sang Word', ready: true, tab: 'normalize' },
  { name: '15–19. Gộp/tách DOCX phức tạp, Trích xuất ảnh/PPTX, PDF→PPTX & OCR', ready: false, tab: 'catalog' },
];

export function DocumentsHubClient() {
  const { toast } = useApp();
  const [tab, setTab] = useState('exam');

  // 1. Exam Shuffler State
  const [bankText, setBankText] = useState(SAMPLE_BANK);
  const [variantCount, setVariantCount] = useState(4);
  const [startCode, setStartCode] = useState(101);
  const [shuffling, setShuffling] = useState(false);
  const [variants, setVariants] = useState<ShuffledExamVariant[]>([]);

  // 2. PDF Merge & Split State
  const [pdfFiles, setPdfFiles] = useState<File[]>([]);
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [splitRange, setSplitRange] = useState('1-2');
  const [pdfWorking, setPdfWorking] = useState(false);

  // 3. Excel Gradebook State
  const [grades, setGrades] = useState([
    calculateGradebookRow({ fullName: 'Nguyễn Minh Khôi', tx1: 8.5, tx2: 9.0, gk: 8.5, ck: 9.0 }),
    calculateGradebookRow({ fullName: 'Trần Ngọc Hân', tx1: 7.5, tx2: 8.0, gk: 7.0, ck: 8.0 }),
    calculateGradebookRow({ fullName: 'Lê Hoàng Phúc', tx1: 6.0, tx2: 6.5, gk: 5.5, ck: 6.0 }),
  ]);

  // 4. Batch Certificates & Mail Merge State
  const [mergeCsv, setMergeCsv] = useState(
    'Nguyễn Minh Khôi, 7A1, Học sinh Xuất sắc học kỳ I\nTrần Ngọc Hân, 7A1, Giải Nhất cuộc thi STEAM cấp trường\nLê Hoàng Phúc, 7A1, Học sinh Tiêu biểu tiến bộ vượt bậc'
  );
  const [mergeTemplate, setMergeTemplate] = useState(
    'GIẤY KHEN\nTrường THCS EduSpace trân trọng tuyên dương em {{ho_ten}} — Lớp {{lop}}\nĐã đạt thành tích: {{thanh_tich}}.'
  );
  const [mergedOutputs, setMergedOutputs] = useState<string[]>([]);

  // 5. Text Normalizer State
  const [rawDoc, setRawDoc] = useState(
    '## 1. Mục tiêu bài học\nHọc sinh   nắm vững kiến thức cơ bản ,biết vận dụng vào thực tế .\n\n## 2. Hoạt động trên lớp\nGiáo viên  chia nhóm thảo luận   và tổng kết .'
  );
  const [normalizedDoc, setNormalizedDoc] = useState('');
  const [tocItems, setTocItems] = useState<Array<{ id: string; text: string; level: number }>>([]);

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
      toast({
        title: `Đã tạo ${json.data.variants.length} mã đề thành công!`,
        description: `Mỗi mã đề gồm ${json.data.questionCount} câu hỏi kèm đáp án tự động.`,
        variant: 'success',
      });
    } finally {
      setShuffling(false);
    }
  };

  const downloadExamWord = (variant: ShuffledExamVariant) => {
    const html = `<html><head><meta charset="utf-8"><style>body{font-family:"Times New Roman",serif;font-size:13pt;line-height:1.5}h1{text-align:center;font-size:16pt}p{margin:6px 0}</style></head><body><h1>ĐỀ KIỂM TRA — MÃ ĐỀ ${variant.examCode}</h1>${variant.questions
      .map(
        (q) =>
          `<p><b>Câu ${q.number}:</b> ${q.stem}</p>${q.options
            .map((o) => `<p style="margin-left:18px">${o.label}. ${o.text}</p>`)
            .join('')}`
      )
      .join('')}</body></html>`;
    const blob = new Blob([html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `De_Kiem_Tra_Ma_${variant.examCode}.doc`;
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
    toast({ title: 'Đã xuất bảng đáp án Excel (.xlsx)', variant: 'success' });
  };

  const handleMergePdfs = async () => {
    if (pdfFiles.length < 2) {
      toast({ title: 'Chọn ít nhất 2 file PDF để gộp', variant: 'warning' });
      return;
    }
    setPdfWorking(true);
    try {
      const merged = await PDFDocument.create();
      for (const file of pdfFiles) {
        const bytes = await file.arrayBuffer();
        const src = await PDFDocument.load(bytes);
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const outBytes = await merged.save();
      const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `EduSpace_Merged_${Date.now()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: `Đã gộp ${pdfFiles.length} file PDF thành công!`, variant: 'success' });
    } catch {
      toast({ title: 'Không thể gộp PDF', description: 'Đảm bảo các file PDF hợp lệ và không bị mã hóa mật khẩu.', variant: 'error' });
    } finally {
      setPdfWorking(false);
    }
  };

  const handleSplitPdf = async () => {
    if (!splitFile) {
      toast({ title: 'Vui lòng chọn 1 file PDF cần tách', variant: 'warning' });
      return;
    }
    setPdfWorking(true);
    try {
      const bytes = await splitFile.arrayBuffer();
      const src = await PDFDocument.load(bytes);
      const total = src.getPageCount();
      const [startStr, endStr] = splitRange.split('-').map((s) => s.trim());
      const start = Math.max(1, Number(startStr) || 1);
      const end = Math.min(total, Number(endStr) || start);
      const indices: number[] = [];
      for (let i = start - 1; i <= end - 1; i++) indices.push(i);

      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, indices);
      copied.forEach((p) => outDoc.addPage(p));
      const outBytes = await outDoc.save();
      const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `EduSpace_Split_P${start}-P${end}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: `Đã tách trang ${start}–${end} (tổng ${total} trang)`, variant: 'success' });
    } catch {
      toast({ title: 'Không thể tách PDF', description: 'Kiểm tra lại file PDF và khoảng trang (ví dụ: 1-3).', variant: 'error' });
    } finally {
      setPdfWorking(false);
    }
  };

  const handleImportGradeExcel = async (file: File) => {
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
      const parsed = rows
        .map((r) =>
          calculateGradebookRow({
            fullName: String(r['Họ tên'] || r['HoTen'] || r['fullName'] || 'Học sinh'),
            tx1: Number(r['TX1'] ?? r['tx1']),
            tx2: Number(r['TX2'] ?? r['tx2']),
            gk: Number(r['GK'] ?? r['gk']),
            ck: Number(r['CK'] ?? r['ck']),
          })
        )
        .filter((r) => r.fullName);
      if (parsed.length > 0) {
        setGrades(parsed);
        toast({ title: `Đã nhập ${parsed.length} học sinh từ Excel`, variant: 'success' });
      }
    } catch {
      toast({ title: 'Lỗi đọc file Excel', variant: 'error' });
    }
  };

  const exportGradebookExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      grades.map((g, idx) => ({
        STT: idx + 1,
        'Họ và tên': g.fullName,
        TX1: g.tx1 ?? '',
        TX2: g.tx2 ?? '',
        'Giữa kỳ (x2)': g.gk ?? '',
        'Cuối kỳ (x3)': g.ck ?? '',
        'Điểm TB': g.average,
        'Xếp loại TT22': g.rating,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'BangDiem');
    XLSX.writeFile(wb, 'EduSpace_Bang_Diem_TT22.xlsx');
    toast({ title: 'Đã xuất bảng điểm Excel (.xlsx)', variant: 'success' });
  };

  const runBatchMerge = () => {
    const records = mergeCsv
      .split('\n')
      .map((line) => line.split(',').map((s) => s.trim()))
      .filter((cols) => cols[0])
      .map((cols) => ({
        ho_ten: cols[0] || '',
        lop: cols[1] || '',
        thanh_tich: cols[2] || '',
      }));
    const out = renderMailMerge(mergeTemplate, records);
    setMergedOutputs(out);
    toast({ title: `Đã trộn ${out.length} giấy khen / văn bản hàng loạt`, variant: 'success' });
  };

  const runNormalize = async () => {
    const res = await fetch('/api/v1/documents/normalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rawText: rawDoc }),
    });
    const json = await res.json();
    if (json.success) {
      setNormalizedDoc(json.data.normalized);
      setTocItems(json.data.toc);
      toast({ title: 'Đã chuẩn hóa văn bản & sinh mục lục tự động', variant: 'success' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="secondary">Giai đoạn 4 • 19 Công cụ Xử lý Tài liệu & Hành chính</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Trung tâm Xử lý Tài liệu Giáo dục
        </h1>
        <p className="mt-1 text-sm text-muted">
          Trộn nhiều mã đề kèm đáp án Excel, gộp/tách PDF thật bằng pdf-lib, bảng điểm Excel TT22, giấy khen hàng loạt & chuẩn hóa văn bản.
        </p>
      </div>

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'exam', label: 'Trộn đề & Mã đề' },
          { key: 'pdf', label: 'Gộp / Tách PDF' },
          { key: 'gradebook', label: 'Bảng điểm Excel' },
          { key: 'certificates', label: 'Giấy khen & Mail Merge' },
          { key: 'normalize', label: 'Chuẩn hóa & Mục lục' },
          { key: 'catalog', label: 'Danh mục 19 công cụ' },
        ]}
      />

      {tab === 'exam' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-ink">Ngân hàng câu hỏi (đánh dấu * trước đáp án đúng)</h2>
              <Badge variant="primary">API + Excel</Badge>
            </div>
            <textarea
              rows={12}
              value={bankText}
              onChange={(e) => setBankText(e.target.value)}
              className="w-full rounded-xl border border-border bg-canvas p-3.5 font-mono text-xs text-ink focus:border-primary focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Số mã đề cần tạo (1–24)"
                type="number"
                min={1}
                max={24}
                value={variantCount}
                onChange={(e) => setVariantCount(Number(e.target.value))}
              />
              <Input
                label="Mã đề bắt đầu"
                type="number"
                value={startCode}
                onChange={(e) => setStartCode(Number(e.target.value))}
              />
            </div>
            <Button onClick={runShuffle} loading={shuffling} className="w-full">
              <Shuffle className="h-4 w-4" /> Trộn đề & Sinh bảng đáp án tự động
            </Button>
          </Card>

          <Card className="space-y-4 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-ink">Kết quả ({variants.length} mã đề)</h2>
              {variants.length > 0 && (
                <Button variant="secondary" size="sm" onClick={downloadAnswerKeyExcel}>
                  <FileSpreadsheet className="h-4 w-4" /> Xuất Đáp án Excel (.xlsx)
                </Button>
              )}
            </div>
            {variants.length === 0 ? (
              <p className="text-sm text-muted">Nhấn &ldquo;Trộn đề&rdquo; để sinh các mã đề ngẫu nhiên và tải file Word / Excel.</p>
            ) : (
              <div className="space-y-3">
                {variants.map((v) => (
                  <div key={v.examCode} className="rounded-xl border border-border bg-canvas p-4">
                    <div className="flex items-center justify-between">
                      <Badge variant="primary">Mã đề {v.examCode}</Badge>
                      <Button variant="outline" size="sm" onClick={() => downloadExamWord(v)}>
                        <Download className="h-3.5 w-3.5" /> Tải file Word (.doc)
                      </Button>
                    </div>
                    <p className="mt-2 text-xs text-muted">
                      Đáp án:{' '}
                      <strong className="text-ink">
                        {Object.entries(v.answerKey)
                          .map(([num, ans]) => `${num}-${ans}`)
                          .join(' · ')}
                      </strong>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'pdf' && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="space-y-4">
            <div className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <Layers className="h-5 w-5 text-primary" /> Gộp nhiều file PDF (pdf-lib)
            </div>
            <input
              type="file"
              accept="application/pdf"
              multiple
              onChange={(e) => setPdfFiles(Array.from(e.target.files || []))}
              className="block w-full text-sm text-muted"
            />
            {pdfFiles.length > 0 && (
              <p className="text-xs text-ink">Đã chọn {pdfFiles.length} file: {pdfFiles.map((f) => f.name).join(', ')}</p>
            )}
            <Button onClick={handleMergePdfs} loading={pdfWorking}>
              <Download className="h-4 w-4" /> Gộp & Tải file PDF
            </Button>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <FileText className="h-5 w-5 text-secondary" /> Tách trang PDF
            </div>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setSplitFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-muted"
            />
            <Input
              label="Khoảng trang muốn tách (ví dụ: 1-3)"
              value={splitRange}
              onChange={(e) => setSplitRange(e.target.value)}
            />
            <Button variant="secondary" onClick={handleSplitPdf} loading={pdfWorking}>
              <Download className="h-4 w-4" /> Tách & Tải file PDF
            </Button>
          </Card>
        </div>
      )}

      {tab === 'gradebook' && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Nhập danh sách & Tính Bảng điểm Excel chuẩn Thông tư 22</h2>
              <p className="text-xs text-muted">Công thức: (TX1 + TX2 + GK×2 + CK×3) / tổng hệ số → tự động xếp loại Tốt / Khá / Đạt / Chưa đạt.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:border-primary">
                Nhập file Excel (.xlsx)
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImportGradeExcel(f);
                  }}
                />
              </label>
              <Button size="sm" onClick={exportGradebookExcel}>
                <FileSpreadsheet className="h-4 w-4" /> Xuất Bảng điểm .xlsx
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-canvas text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-2.5">Họ và tên</th>
                  <th className="px-4 py-2.5">TX1</th>
                  <th className="px-4 py-2.5">TX2</th>
                  <th className="px-4 py-2.5">Giữa kỳ (×2)</th>
                  <th className="px-4 py-2.5">Cuối kỳ (×3)</th>
                  <th className="px-4 py-2.5">Điểm TB</th>
                  <th className="px-4 py-2.5">Xếp loại</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {grades.map((g, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2.5 font-semibold text-ink">{g.fullName}</td>
                    <td className="px-4 py-2.5">{g.tx1 ?? '—'}</td>
                    <td className="px-4 py-2.5">{g.tx2 ?? '—'}</td>
                    <td className="px-4 py-2.5">{g.gk ?? '—'}</td>
                    <td className="px-4 py-2.5">{g.ck ?? '—'}</td>
                    <td className="px-4 py-2.5 font-bold text-primary">{g.average}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={g.rating === 'Tốt' ? 'success' : g.rating === 'Khá' ? 'primary' : 'accent'}>
                        {g.rating}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'certificates' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-6">
            <h2 className="font-display text-base font-bold text-ink">Danh sách học sinh (Họ tên, Lớp, Thành tích)</h2>
            <textarea
              rows={5}
              value={mergeCsv}
              onChange={(e) => setMergeCsv(e.target.value)}
              className="w-full rounded-xl border border-border bg-canvas p-3 text-xs text-ink"
            />
            <h3 className="font-display text-sm font-bold text-ink">Mẫu Giấy khen / Mail Merge ({`{{ho_ten}}`}, {`{{lop}}`}, {`{{thanh_tich}}`})</h3>
            <textarea
              rows={4}
              value={mergeTemplate}
              onChange={(e) => setMergeTemplate(e.target.value)}
              className="w-full rounded-xl border border-border bg-canvas p-3 text-xs text-ink"
            />
            <Button onClick={runBatchMerge}>
              <Award className="h-4 w-4" /> Tạo giấy khen / trộn thư hàng loạt
            </Button>
          </Card>

          <Card className="space-y-3 lg:col-span-6">
            <h2 className="font-display text-base font-bold text-ink">Xem trước bản in ({mergedOutputs.length} bản)</h2>
            {mergedOutputs.length === 0 ? (
              <p className="text-sm text-muted">Nhấn nút tạo hàng loạt để xem trước từng giấy khen sẵn sàng in.</p>
            ) : (
              mergedOutputs.map((txt, idx) => (
                <div key={idx} className="whitespace-pre-line rounded-xl border-2 border-amber-300 bg-amber-50/40 p-4 text-center text-sm font-semibold text-ink dark:border-amber-800 dark:bg-amber-950/20">
                  {txt}
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {tab === 'normalize' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="font-display text-base font-bold text-ink">Văn bản gốc cần chuẩn hóa</h2>
            <textarea
              rows={8}
              value={rawDoc}
              onChange={(e) => setRawDoc(e.target.value)}
              className="w-full rounded-xl border border-border bg-canvas p-3 text-sm text-ink"
            />
            <Button onClick={runNormalize}>
              <Sparkles className="h-4 w-4" /> Chuẩn hóa dấu câu & Tạo mục lục
            </Button>
          </Card>

          <Card className="space-y-4">
            <h2 className="font-display text-base font-bold text-ink">Văn bản sau chuẩn hóa</h2>
            {tocItems.length > 0 && (
              <div className="rounded-xl bg-canvas p-3 text-xs">
                <p className="font-bold text-primary">Mục lục tự động:</p>
                {tocItems.map((t) => (
                  <p key={t.id} className="mt-0.5 text-ink">• {t.text}</p>
                ))}
              </div>
            )}
            <pre className="whitespace-pre-wrap rounded-xl border border-border bg-canvas p-3 text-sm text-ink">
              {normalizedDoc || 'Kết quả chuẩn hóa sẽ hiển thị tại đây.'}
            </pre>
          </Card>
        </div>
      )}

      {tab === 'catalog' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ALL_19_DOC_TOOLS.map((tool) => (
            <Card key={tool.name} className="flex items-center justify-between gap-3 p-4">
              <span className="text-sm font-semibold text-ink">{tool.name}</span>
              <Badge variant={tool.ready ? 'success' : 'accent'}>
                {tool.ready ? 'Hoạt động' : 'Cần Worker LibreOffice/OCR'}
              </Badge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
