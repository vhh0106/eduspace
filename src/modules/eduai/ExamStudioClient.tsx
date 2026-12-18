'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { MarkdownView, markdownToWordHtml } from '@/components/ui/MarkdownView';
import {
  AI_EDUCATION_STRANDS_QDD2422,
  ATM_GROUPS_CV6206,
  DIGITAL_COMPETENCE_DOMAINS,
  DURATION_PRESETS,
  EXAM_TYPE_OPTIONS,
  GENERAL_TEXTBOOKS,
  GRADES_BY_LEVEL,
  PEDAGOGICAL_METHODS,
  QPAN_THEMES_BY_GRADE,
  SCHOOL_LEVELS,
  SCORE_SCALE_PRESETS,
  SUBJECTS_BY_LEVEL,
} from './constants';
import type { ExamFormData, ExamResult, ExamType, LessonPlanFormData } from './types';
import {
  computeScoreDistributionStats,
  type BatchReportComment,
  type ScoreRow,
  type SlidePresentationData,
} from './examParser';
type PresentationTheme = 'mint' | 'ocean' | 'purple' | 'amber';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  FileUp,
  GraduationCap,
  Layers,
  Presentation,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Upload,
  Wand2,
  XCircle,
} from 'lucide-react';

type MainTab = 'exam' | 'lesson' | 'slides' | 'analytics' | 'docs';
type ExamOutputTab = 'exam' | 'answerKey' | 'gradingGuide' | 'matrix' | 'specification';
type AnalyticsSubTab = 'comments' | 'grades';
type DocsSubTab = 'upgrade' | 'curriculum' | 'skkn' | 'script';

const THEME_OPTIONS: Array<{ id: PresentationTheme; label: string; swatch: string; accent: string }> = [
  { id: 'mint', label: 'Xanh Ngọc (Sáng tạo)', swatch: 'bg-emerald-600', accent: 'border-emerald-500 bg-emerald-50/70' },
  { id: 'ocean', label: 'Đại Dương (Chuyên nghiệp)', swatch: 'bg-blue-700', accent: 'border-blue-500 bg-blue-50/70' },
  { id: 'purple', label: 'Tím Hiện Đại (Nổi bật)', swatch: 'bg-violet-700', accent: 'border-violet-500 bg-violet-50/70' },
  { id: 'amber', label: 'Hổ Phách (Ấm áp)', swatch: 'bg-amber-600', accent: 'border-amber-500 bg-amber-50/70' },
];

const SAMPLE_STUDENTS_COMMENTS = `1 | Nguyễn Minh An | Tốt | Tiếp thu nhanh, hay giơ tay phát biểu, tính cẩn thận
2 | Trần Gia Bảo | Hoàn thành | Chăm ngoan, chữ viết tiến bộ, cần tăng tốc độ làm bài
3 | Lê Hoàng Châu | Tốt | Tư duy tốt, trình bày sạch đẹp, tích cực hỗ trợ bạn
4 | Phạm Đức Duy | Hoàn thành | Hiểu bài cơ bản, đôi lúc còn mất tập trung cuối giờ
5 | Vũ Ngọc Hà | Tốt | Năng nổ, sáng tạo, làm việc nhóm hiệu quả
6 | Đặng Quốc Huy | Chưa hoàn thành | Cần rèn thêm kỹ năng tính toán và hoàn thành bài về nhà
7 | Bùi Thanh Mai | Hoàn thành | Nghiêm túc, ngoan lễ phép, cần tự tin phát biểu hơn
8 | Hoàng Tuấn Kiệt | Tốt | Hoàn thành xuất sắc nhiệm vụ học tập, có năng khiếu môn học`;

const SAMPLE_SCORES = `Nguyễn Minh An, 9.25
Trần Gia Bảo, 7.5
Lê Hoàng Châu, 8.75
Phạm Đức Duy, 6.0
Vũ Ngọc Hà, 9.5
Đặng Quốc Huy, 4.25
Bùi Thanh Mai, 6.75
Hoàng Tuấn Kiệt, 8.5
Nguyễn Thị Lan, 5.5
Trần Văn Minh, 3.75
Lê Thị Nga, 7.25
Phạm Quang Phú, 4.5
Vũ Thị Quỳnh, 8.0
Đỗ Minh Sơn, 6.25
Ngô Bảo Trâm, 9.0`;

function downloadWordDoc(markdown: string, title: string, fileName: string) {
  const html = markdownToWordHtml(markdown, title);
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.doc') ? fileName : `${fileName}.doc`;
  a.click();
  URL.revokeObjectURL(url);
}

async function extractTextFromFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext === 'docx') {
    const mammoth = await import('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer });
    return res.value || '';
  }
  return await file.text();
}

export function ExamStudioClient({
  isLoggedIn,
  initialCredits,
  defaultTeacherName,
}: {
  isLoggedIn: boolean;
  initialCredits: number;
  defaultTeacherName: string;
}) {
  const { toast } = useApp();
  const router = useRouter();
  const [credits, setCredits] = useState(initialCredits);
  const [activeTab, setActiveTab] = useState<MainTab>('exam');

  // =========================================================================
  // TAB 1: EXAM CV 7991 STATE
  // =========================================================================
  const [examSchoolLevel, setExamSchoolLevel] = useState('THCS');
  const [examGrade, setExamGrade] = useState('Lớp 7');
  const [examSubject, setExamSubject] = useState('Toán');
  const [examTextbook, setExamTextbook] = useState('Kết nối tri thức với cuộc sống');
  const [examType, setExamType] = useState<ExamType>('midterm');
  const [examDuration, setExamDuration] = useState(45);
  const [examTotalScore, setExamTotalScore] = useState(10);
  const [examSchoolName, setExamSchoolName] = useState('Trường THCS EduSpace');
  const [examTopic, setExamTopic] = useState('Số hữu tỉ, số thực và góc ở vị trí đặc biệt');
  const [examKnowledge, setExamKnowledge] = useState(
    'Chương 1: Số hữu tỉ (cộng, trừ, nhân, chia, lũy thừa). Chương 2: Số thực, căn bậc hai số học. Chương 3: Góc ở vị trí đặc biệt, tia phân giác của một góc.'
  );
  const [examRefFileName, setExamRefFileName] = useState('');
  const [examRefText, setExamRefText] = useState('');
  const [examMcqCount, setExamMcqCount] = useState(12);
  const [examTfCount, setExamTfCount] = useState(2);
  const [examSaCount, setExamSaCount] = useState(2);
  const [examEssayCount, setExamEssayCount] = useState(3);
  const [cogRec, setCogRec] = useState(40);
  const [cogComp, setCogComp] = useState(30);
  const [cogApp, setCogApp] = useState(20);
  const [cogHighApp, setCogHighApp] = useState(10);
  const [examNotes, setExamNotes] = useState('');
  const [examLoading, setExamLoading] = useState(false);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [examOutputTab, setExamOutputTab] = useState<ExamOutputTab>('exam');
  const [showQualityDetails, setShowQualityDetails] = useState(false);

  // =========================================================================
  // TAB 2: LESSON PLAN 5512 / 2345 (4 CIRCULARS) STATE
  // =========================================================================
  const [lpLevel, setLpLevel] = useState('Tiểu học');
  const [lpGrade, setLpGrade] = useState('Lớp 5');
  const [lpSubject, setLpSubject] = useState('Tin học');
  const [lpTextbook, setLpTextbook] = useState('Kết nối tri thức với cuộc sống');
  const [lpTheme, setLpTheme] = useState('Chủ đề 2: Mạng máy tính và Internet');
  const [lpLessonName, setLpLessonName] = useState('Bài 3: Tìm kiếm thông tin trên Website và ứng xử an toàn trên mạng');
  const [lpPeriods, setLpPeriods] = useState(2);
  const [lpWeek, setLpWeek] = useState('Tuần 05');
  const [lpSchoolName, setLpSchoolName] = useState('Trường Tiểu học EduSpace');
  const [lpTeacherName, setLpTeacherName] = useState(defaultTeacherName || 'Giáo viên bộ môn');
  const [lpKnowledge, setLpKnowledge] = useState(
    'Học sinh biết cách sử dụng từ khóa tìm kiếm thông tin học tập trên Website, phân biệt nguồn tin đáng tin cậy và bảo vệ thông tin cá nhân trên mạng.'
  );
  const [lpMethod, setLpMethod] = useState(PEDAGOGICAL_METHODS[0] || 'Dạy học giải quyết vấn đề');
  const [lpIntegrateNls, setLpIntegrateNls] = useState(true);
  const [lpDigitalDomains, setLpDigitalDomains] = useState<string[]>([
    DIGITAL_COMPETENCE_DOMAINS[0]?.name || 'Khai thác dữ liệu và thông tin',
    DIGITAL_COMPETENCE_DOMAINS[3]?.name || 'An toàn',
  ]);
  const [lpIntegrateAtm, setLpIntegrateAtm] = useState(true);
  const [lpAtmGroups, setLpAtmGroups] = useState<string[]>(['ATM1', 'ATM2']);
  const [lpIntegrateAi, setLpIntegrateAi] = useState(true);
  const [lpAiStrands, setLpAiStrands] = useState<string[]>([
    AI_EDUCATION_STRANDS_QDD2422[0]?.name || 'Tư duy lấy con người làm trung tâm',
    AI_EDUCATION_STRANDS_QDD2422[1]?.name || 'Đạo đức AI',
  ]);
  const [lpIntegrateQpan, setLpIntegrateQpan] = useState(false);
  const [lpQpanThemes, setLpQpanThemes] = useState<string[]>([]);
  const [lpExtra, setLpExtra] = useState('');
  const [lpLoading, setLpLoading] = useState(false);
  const [lpContent, setLpContent] = useState('');

  // =========================================================================
  // TAB 3: SLIDES POWERPOINT (.PPTX) STATE
  // =========================================================================
  const [slideTitle, setSlideTitle] = useState('Tìm kiếm thông tin trên Website và ứng xử an toàn');
  const [slideSubject, setSlideSubject] = useState('Tin học');
  const [slideGrade, setSlideGrade] = useState('Lớp 5');
  const [slideLevel, setSlideLevel] = useState('Tiểu học');
  const [slideSourceText, setSlideSourceText] = useState(
    'Mục tiêu: Học sinh nắm được quy tắc chọn từ khóa tìm kiếm chính xác, kiểm chứng thông tin và bảo vệ dữ liệu cá nhân.\nHoạt động 1 (Khởi động): Đố vui về Internet.\nHoạt động 2 (Khám phá): 3 bước tìm kiếm bằng từ khóa.\nHoạt động 3 (Luyện tập): Thực hành tìm thông tin về di tích lịch sử.\nHoạt động 4 (Vận dụng): Quy tắc 3 KHÔNG khi dùng mạng.'
  );
  const [slideTheme, setSlideTheme] = useState<PresentationTheme>('mint');
  const [slideLoading, setSlideLoading] = useState(false);
  const [slideExporting, setSlideExporting] = useState(false);
  const [slideData, setSlideData] = useState<SlidePresentationData | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  // =========================================================================
  // TAB 4: BATCH REPORT COMMENTS (EXCEL) & GRADE DISTRIBUTION ANALYTICS
  // =========================================================================
  const [analyticsSub, setAnalyticsSub] = useState<AnalyticsSubTab>('comments');
  const [rcLevel, setRcLevel] = useState('Tiểu học');
  const [rcGrade, setRcGrade] = useState('Lớp 5');
  const [rcSubject, setRcSubject] = useState('Toán');
  const [rcPeriod, setRcPeriod] = useState('Cuối học kì I');
  const [rcStyle, setRcStyle] = useState('Ấm áp, khích lệ, chuẩn TT27/TT22, không lặp mẫu');
  const [rcRawList, setRcRawList] = useState(SAMPLE_STUDENTS_COMMENTS);
  const [rcLoading, setRcLoading] = useState(false);
  const [rcResults, setRcResults] = useState<BatchReportComment[]>([]);

  const [gaLevel, setGaLevel] = useState('THCS');
  const [gaGrade, setGaGrade] = useState('Lớp 7');
  const [gaSubject, setGaSubject] = useState('Toán');
  const [gaExamTitle, setGaExamTitle] = useState('Kiểm tra giữa học kì I');
  const [gaRawScores, setGaRawScores] = useState(SAMPLE_SCORES);
  const [gaLoading, setGaLoading] = useState(false);
  const [gaReport, setGaReport] = useState('');

  // =========================================================================
  // TAB 5: PROFESSIONAL DOCS & WORD (.DOCX) UPGRADE
  // =========================================================================
  const [docsSub, setDocsSub] = useState<DocsSubTab>('upgrade');
  const [docLevel, setDocLevel] = useState('Tiểu học');
  const [docGrade, setDocGrade] = useState('Lớp 4');
  const [docSubject, setDocSubject] = useState('Toán');
  const [docKind, setDocKind] = useState('Kế hoạch bài dạy (Giáo án)');
  const [docOriginalText, setDocOriginalText] = useState('');
  const [docUploadedName, setDocUploadedName] = useState('');
  const [docUpgradeTargets, setDocUpgradeTargets] = useState<string[]>(['nls', 'atm', 'polish']);
  const [docCustomNote, setDocCustomNote] = useState('');

  const [curAppendix, setCurAppendix] = useState<'pl1' | 'pl3'>('pl3');
  const [curSemester, setCurSemester] = useState('Học kì I (18 tuần)');
  const [curIntegrations, setCurIntegrations] = useState<string[]>(['NLS (TT 02/2025)', 'ATM (CV 6206)']);
  const [curLessons, setCurLessons] = useState('');

  const [skknMode, setSkknMode] = useState<'suggest_topics' | 'full_outline' | 'survey_and_data'>('full_outline');
  const [skknFocus, setSkknFocus] = useState('Ứng dụng AI và Năng lực số nâng cao hiệu quả dạy học');
  const [skknTitle, setSkknTitle] = useState('');

  const [scriptCategory, setScriptCategory] = useState('Sinh hoạt lớp theo chủ điểm tháng');
  const [scriptTopic, setScriptTopic] = useState('An toàn mạng & Ứng xử văn minh trên không gian số');
  const [scriptDuration, setScriptDuration] = useState('35 phút');
  const [scriptNotes, setScriptNotes] = useState('');

  const [docsLoading, setDocsLoading] = useState(false);
  const [docsResult, setDocsResult] = useState('');

  // Derived grade distribution stats
  const parsedScoreRows: ScoreRow[] = useMemo(() => {
    return gaRawScores
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const parts = line.split(/[,|\t;]+/).map((p) => p.trim());
        if (parts.length >= 2) {
          const score = Number(parts[parts.length - 1].replace(',', '.'));
          return { name: parts.slice(0, -1).join(' '), score };
        }
        const num = Number(line.replace(',', '.'));
        return { name: `Học sinh ${idx + 1}`, score: num };
      })
      .filter((r) => Number.isFinite(r.score) && r.score >= 0 && r.score <= 10);
  }, [gaRawScores]);

  const scoreStats = useMemo(() => computeScoreDistributionStats(parsedScoreRows), [parsedScoreRows]);

  const callStudioApi = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/v1/ai/studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error?.message || 'Không thể kết nối AI Studio lúc này.');
    }
    if (typeof json.data?.remainingCredits === 'number') {
      setCredits(json.data.remainingCredits);
    }
    return json.data;
  };

  // =========================================================================
  // HANDLERS
  // =========================================================================
  const handleExamRefUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await extractTextFromFile(file);
      setExamRefFileName(file.name);
      setExamRefText(text.slice(0, 15000));
      toast({
        title: `Đã đọc file ${file.name}`,
        description: `Trích xuất ${text.length.toLocaleString('vi-VN')} ký tự làm tài liệu tham chiếu.`,
        variant: 'success',
      });
    } catch {
      toast({ title: 'Không đọc được file', description: 'Vui lòng chọn file .docx hoặc .txt hợp lệ.', variant: 'error' });
    }
  };

  const handleGenerateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      toast({ title: 'Cần đăng nhập', description: 'Vui lòng đăng nhập để sử dụng AI tạo đề CV 7991.', variant: 'info' });
      router.push('/login');
      return;
    }
    setExamLoading(true);
    try {
      const formData: ExamFormData = {
        schoolLevel: examSchoolLevel,
        schoolName: examSchoolName,
        teacherName: defaultTeacherName || 'Giáo viên bộ môn',
        subject: examSubject,
        grade: examGrade,
        textbook: examTextbook,
        topicName: examTopic,
        knowledgeContent: examKnowledge,
        examType,
        duration: examDuration,
        totalScore: examTotalScore,
        questionCounts: {
          mcq_4: examMcqCount,
          true_false: examTfCount,
          short_answer: examSaCount,
          essay_general: examEssayCount,
        },
        totalQuestions: examMcqCount + examTfCount + examSaCount + examEssayCount,
        cognitiveDistribution: {
          mode: 'percentage',
          recognition: cogRec,
          comprehension: cogComp,
          application: cogApp,
          highApplication: cogHighApp,
        },
        referenceDoc: examRefText
          ? { text: examRefText, fileName: examRefFileName, mode: 'document_and_curriculum' }
          : undefined,
        multipleChoice: { percentage: 30, score: Number((examTotalScore * 0.3).toFixed(2)), questionCount: examMcqCount },
        trueFalse: { percentage: 20, score: Number((examTotalScore * 0.2).toFixed(2)), questionCount: examTfCount },
        shortAnswer: { percentage: 20, score: Number((examTotalScore * 0.2).toFixed(2)), questionCount: examSaCount },
        essay: { percentage: 30, score: Number((examTotalScore * 0.3).toFixed(2)), questionCount: examEssayCount },
        additionalRequirements: examNotes,
      };

      const data = await callStudioApi({ mode: 'exam_7991', formData });
      setExamResult(data.examResult);
      setExamOutputTab('exam');
      toast({
        title: 'Đã tạo xong bộ đề chuẩn CV 7991!',
        description: `Gồm 5 phần hoàn chỉnh + Kiểm định 12 tiêu chí. Model: ${data.model}.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Lỗi tạo đề kiểm tra',
        description: err instanceof Error ? err.message : 'Vui lòng thử lại.',
        variant: 'error',
      });
    } finally {
      setExamLoading(false);
    }
  };

  const handleSendExamToShuffler = () => {
    if (!examResult?.exam) return;
    sessionStorage.setItem('eduspace_draft_exam', examResult.exam);
    toast({
      title: 'Đang chuyển sang Trộn Nhiều Mã Đề...',
      description: 'Đề kiểm tra đã được nạp sẵn vào bộ trộn đề EduSpace.',
      variant: 'success',
    });
    router.push('/documents');
  };

  const handleGenerateLessonPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      toast({ title: 'Cần đăng nhập', description: 'Vui lòng đăng nhập để soạn Giáo án 4 Thông tư.', variant: 'info' });
      router.push('/login');
      return;
    }
    setLpLoading(true);
    try {
      const formData: LessonPlanFormData = {
        schoolLevel: lpLevel,
        grade: lpGrade,
        subject: lpSubject,
        textbook: lpTextbook,
        themeName: lpTheme,
        lessonName: lpLessonName,
        durationInPeriods: lpPeriods,
        week: lpWeek,
        schoolName: lpSchoolName,
        teacherName: lpTeacherName,
        knowledgeContent: lpKnowledge,
        integrateDigitalCompetence: lpIntegrateNls,
        integrateNls: lpIntegrateNls,
        digitalDomains: lpDigitalDomains,
        integrateAtm: lpIntegrateAtm,
        atmGroups: lpAtmGroups,
        integrateAi2422: lpIntegrateAi,
        aiStrands: lpAiStrands,
        integrateQpan08: lpIntegrateQpan,
        qpanThemes: lpQpanThemes,
        pedagogicalMethod: lpMethod,
        additionalRequirements: lpExtra,
      };
      const data = await callStudioApi({ mode: 'lesson_plan_pro', formData });
      setLpContent(data.content);
      toast({
        title: 'Đã soạn xong Giáo án chuẩn Bộ GD&ĐT!',
        description: 'Bạn có thể xuất Word (.doc) hoặc bấm 1 click để tạo Slide PowerPoint.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Lỗi soạn giáo án',
        description: err instanceof Error ? err.message : 'Vui lòng thử lại.',
        variant: 'error',
      });
    } finally {
      setLpLoading(false);
    }
  };

  const handleGenerateSlides = async (overrideContent?: string, overrideMeta?: { title: string; subject: string; grade: string; level: string }) => {
    if (!isLoggedIn) {
      toast({ title: 'Cần đăng nhập', description: 'Vui lòng đăng nhập để tạo Slide PowerPoint.', variant: 'info' });
      router.push('/login');
      return;
    }
    const contentToUse = overrideContent ?? slideSourceText;
    const titleToUse = overrideMeta?.title ?? slideTitle;
    const subjectToUse = overrideMeta?.subject ?? slideSubject;
    const gradeToUse = overrideMeta?.grade ?? slideGrade;
    const levelToUse = overrideMeta?.level ?? slideLevel;

    if (contentToUse.trim().length < 15) {
      toast({ title: 'Thiếu nội dung bài học', description: 'Nhập tối thiểu 15 ký tự nội dung bài giảng.', variant: 'error' });
      return;
    }
    setSlideLoading(true);
    try {
      const formData: LessonPlanFormData = {
        schoolLevel: levelToUse,
        grade: gradeToUse,
        subject: subjectToUse,
        textbook: 'Kết nối tri thức với cuộc sống',
        lessonName: titleToUse,
        durationInPeriods: 1,
        week: 'Tuần 01',
        knowledgeContent: contentToUse.slice(0, 2000),
        integrateDigitalCompetence: true,
        digitalDomains: [],
      };
      const data = await callStudioApi({
        mode: 'slides_pptx',
        formData,
        lessonPlanContent: contentToUse.slice(0, 22000),
      });
      setSlideData(data.slideData);
      setActiveSlideIdx(0);
      toast({
        title: `Đã thiết kế xong ${data.slideData.slides.length} Slide giảng dạy!`,
        description: 'Chọn bảng màu yêu thích rồi nhấn "Tải file PowerPoint (.pptx)".',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Lỗi thiết kế Slide',
        description: err instanceof Error ? err.message : 'Vui lòng thử lại.',
        variant: 'error',
      });
    } finally {
      setSlideLoading(false);
    }
  };

  const handleExportPptx = async () => {
    if (!slideData) return;
    setSlideExporting(true);
    try {
      const res = await fetch('/api/v1/ai/export-pptx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slideData,
          theme: slideTheme,
          fileNamePrefix: `${slideData.subject}_${slideData.grade}`,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error?.message || 'Không thể tạo file PowerPoint lúc này.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `EduSpace_${slideData.subject}_${slideData.grade}.pptx`;
      a.click();
      URL.revokeObjectURL(url);
      toast({
        title: 'Đã xuất file PowerPoint (.pptx) thành công!',
        description: 'Mở trực tiếp bằng Microsoft PowerPoint hoặc Google Slides.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Lỗi xuất PowerPoint',
        description: err instanceof Error ? err.message : 'Vui lòng thử lại.',
        variant: 'error',
      });
    } finally {
      setSlideExporting(false);
    }
  };

  const handleGenerateBatchComments = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }
    const students = rcRawList
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const parts = line.split(/[|\t;]+/).map((p) => p.trim());
        if (parts.length >= 3) {
          return { id: parts[0] || String(idx + 1), name: parts[1], level: parts[2], note: parts[3] || '' };
        }
        return { id: String(idx + 1), name: parts[0], level: parts[1] || 'Hoàn thành', note: '' };
      });

    if (students.length === 0) {
      toast({ title: 'Chưa có danh sách học sinh', variant: 'error' });
      return;
    }

    setRcLoading(true);
    try {
      const data = await callStudioApi({
        mode: 'teacher_tool',
        toolType: 'report_comments',
        payload: {
          schoolLevel: rcLevel,
          grade: rcGrade,
          subject: rcSubject,
          period: rcPeriod,
          style: rcStyle,
          students,
        },
      });
      setRcResults(data.comments || []);
      toast({
        title: `Đã tạo ${data.comments?.length || 0} lời nhận xét cá nhân hóa!`,
        description: 'Bạn có thể chỉnh sửa trực tiếp và tải file Excel (.xlsx) nạp VNEDU/SMAS.',
        variant: 'success',
      });
    } catch (err) {
      toast({ title: 'Lỗi tạo nhận xét', description: err instanceof Error ? err.message : 'Vui lòng thử lại.', variant: 'error' });
    } finally {
      setRcLoading(false);
    }
  };

  const handleExportCommentsExcel = async () => {
    if (rcResults.length === 0) return;
    const XLSX = await import('xlsx');
    const rows = rcResults.map((c, idx) => ({
      STT: c.id || idx + 1,
      'Họ và tên': c.name,
      'Mức đạt được': c.level,
      'Nhận xét học bạ / Sổ liên lạc': c.comment,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 6 }, { wch: 24 }, { wch: 16 }, { wch: 65 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'NhanXet_HocBa');
    XLSX.writeFile(wb, `NhanXet_${rcSubject}_${rcGrade}.xlsx`);
    toast({ title: 'Đã xuất file Excel (.xlsx) chuẩn VNEDU/SMAS!', variant: 'success' });
  };

  const handleGenerateGradeAnalysis = async () => {
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }
    if (scoreStats.total === 0) {
      toast({ title: 'Chưa có dữ liệu điểm hợp lệ (0–10)', variant: 'error' });
      return;
    }
    setGaLoading(true);
    try {
      const data = await callStudioApi({
        mode: 'teacher_tool',
        toolType: 'grade_analysis',
        payload: {
          schoolLevel: gaLevel,
          grade: gaGrade,
          subject: gaSubject,
          examTitle: gaExamTitle,
          stats: scoreStats,
          weakStudents: scoreStats.weakStudents,
          strongStudents: scoreStats.strongStudents,
        },
      });
      setGaReport(data.content);
      toast({ title: 'Đã phân tích phổ điểm & lập kế hoạch phụ đạo 4 tuần!', variant: 'success' });
    } catch (err) {
      toast({ title: 'Lỗi phân tích điểm', description: err instanceof Error ? err.message : 'Vui lòng thử lại.', variant: 'error' });
    } finally {
      setGaLoading(false);
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await extractTextFromFile(file);
      setDocUploadedName(file.name);
      setDocOriginalText(text.slice(0, 26000));
      toast({
        title: `Đã đọc thành công ${file.name}`,
        description: `Trích xuất ${text.length.toLocaleString('vi-VN')} ký tự từ tài liệu gốc.`,
        variant: 'success',
      });
    } catch {
      toast({ title: 'Không đọc được tài liệu', description: 'Hỗ trợ file Word (.docx) hoặc văn bản (.txt).', variant: 'error' });
    }
  };

  const handleGenerateProDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }
    setDocsLoading(true);
    try {
      let toolType: 'upgrade_doc' | 'curriculum_plan' | 'skkn' | 'class_script' = 'upgrade_doc';
      let payload: Record<string, unknown> = {};

      if (docsSub === 'upgrade') {
        if (docOriginalText.trim().length < 20) {
          toast({ title: 'Vui lòng tải file .docx hoặc dán nội dung tài liệu gốc', variant: 'error' });
          setDocsLoading(false);
          return;
        }
        toolType = 'upgrade_doc';
        payload = {
          docKind,
          schoolLevel: docLevel,
          grade: docGrade,
          subject: docSubject,
          upgradeTargets: docUpgradeTargets,
          originalText: docOriginalText,
          customNote: docCustomNote,
        };
      } else if (docsSub === 'curriculum') {
        toolType = 'curriculum_plan';
        payload = {
          schoolLevel: docLevel,
          grade: docGrade,
          subject: docSubject,
          textbook: 'Kết nối tri thức với cuộc sống',
          semester: curSemester,
          appendixType: curAppendix,
          integrations: curIntegrations,
          lessonList: curLessons,
        };
      } else if (docsSub === 'skkn') {
        toolType = 'skkn';
        payload = {
          schoolLevel: docLevel,
          grade: docGrade,
          subject: docSubject,
          focusArea: skknFocus,
          topicTitle: skknTitle,
          mode: skknMode,
        };
      } else {
        toolType = 'class_script';
        payload = {
          schoolLevel: docLevel,
          grade: docGrade,
          scriptCategory,
          topic: scriptTopic,
          duration: scriptDuration,
          classNotes: scriptNotes,
        };
      }

      const data = await callStudioApi({ mode: 'teacher_tool', toolType, payload });
      setDocsResult(data.content);
      toast({ title: 'Đã tạo xong hồ sơ chuyên môn!', description: 'Sẵn sàng xuất file Word (.doc) chuẩn hành chính.', variant: 'success' });
    } catch (err) {
      toast({ title: 'Lỗi xử lý hồ sơ', description: err instanceof Error ? err.message : 'Vui lòng thử lại.', variant: 'error' });
    } finally {
      setDocsLoading(false);
    }
  };

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const currentExamText = examResult
    ? examOutputTab === 'exam'
      ? examResult.exam
      : examOutputTab === 'answerKey'
      ? examResult.answerKey
      : examOutputTab === 'gradingGuide'
      ? examResult.gradingGuide || examResult.answerKey
      : examOutputTab === 'matrix'
      ? examResult.matrix
      : examResult.specification
    : '';

  const qpanAvailableThemes = QPAN_THEMES_BY_GRADE[lpGrade] || [];
  const activeSlide = slideData?.slides[activeSlideIdx];

  return (
    <div className="space-y-6">
      {/* HERO HEADER */}
      <div className="rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50 via-white to-cyan-50/70 p-6 shadow-sm dark:border-indigo-900/40 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/30 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge variant="primary">Chuẩn BGD&amp;ĐT 2025–2026</Badge>
              <Badge variant="success">KaTeX Toán học</Badge>
              <Badge variant="secondary">Xuất Word · PowerPoint · Excel</Badge>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Studio Khảo thí CV 7991 &amp; Hồ sơ Chuyên môn Giáo viên
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
              Trọn bộ công cụ chuyên sâu cho giáo viên Việt Nam: Tạo đề 5 phần + kiểm định 12 tiêu chí (CV 7991), Soạn
              giáo án tích hợp 4 Thông tư (TT 02/2025 NLS, CV 6206 ATM, QĐ 2422 AI, TT 08/2024 GDQP&amp;AN), Xuất Slide
              PowerPoint (<code>.pptx</code>), Nhận xét học bạ VNEDU/SMAS (<code>.xlsx</code>) và Nâng cấp giáo án Word.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isLoggedIn ? (
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-white/90 px-4 py-2 text-sm shadow-xs dark:bg-slate-800">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-muted">AI Credit:</span>
                <span className="font-bold text-ink">{credits.toLocaleString('vi-VN')}</span>
              </div>
            ) : (
              <Link href="/login">
                <Button size="sm">Đăng nhập để dùng AI</Button>
              </Link>
            )}
            <Link href="/documents">
              <Button size="sm" variant="outline">
                <Shuffle className="h-4 w-4" /> Trộn Mã Đề
              </Button>
            </Link>
          </div>
        </div>

        {/* 5 MAIN MODULE TABS */}
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { id: 'exam' as MainTab, icon: FileText, label: 'Đề Kiểm Tra 7991', sub: '5 phần + 12 tiêu chí' },
            { id: 'lesson' as MainTab, icon: BookOpen, label: 'Giáo án 4 Thông tư', sub: 'NLS · ATM · AI · GDQP' },
            { id: 'slides' as MainTab, icon: Presentation, label: 'Slide PowerPoint', sub: 'Xuất file .pptx thật' },
            { id: 'analytics' as MainTab, icon: BarChart3, label: 'Học bạ & Phổ điểm', sub: 'TT27 Excel & Phụ đạo' },
            { id: 'docs' as MainTab, icon: GraduationCap, label: 'Hồ sơ & Nâng cấp', sub: 'Word .docx · PL3 · SKKN' },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-primary bg-primary text-white shadow-md shadow-primary/20'
                    : 'border-border bg-white/80 text-ink hover:border-primary/40 hover:bg-white dark:bg-slate-900/70'
                }`}
              >
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${active ? 'text-white' : 'text-primary'}`} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{item.label}</div>
                  <div className={`truncate text-xs ${active ? 'text-indigo-100' : 'text-muted'}`}>{item.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: EXAM CV 7991                                                   */}
      {/* ===================================================================== */}
      {activeTab === 'exam' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-ink">
              <FileText className="h-5 w-5 text-primary" /> Cấu hình Đề Kiểm Tra CV 7991
            </h2>
            <p className="mb-4 text-xs text-muted">
              Tự động sinh đủ 5 phần: Đề kiểm tra, Đáp án, Hướng dẫn chấm, Ma trận &amp; Bản đặc tả chuẩn BGD&amp;ĐT (2 AI Credit).
            </p>
            <form onSubmit={handleGenerateExam} className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Cấp học</label>
                  <select
                    value={examSchoolLevel}
                    onChange={(e) => {
                      const lv = e.target.value;
                      setExamSchoolLevel(lv);
                      setExamGrade(GRADES_BY_LEVEL[lv]?.[0] || 'Lớp 6');
                      setExamSubject(SUBJECTS_BY_LEVEL[lv]?.[0] || 'Toán');
                    }}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {SCHOOL_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Khối lớp</label>
                  <select
                    value={examGrade}
                    onChange={(e) => setExamGrade(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {(GRADES_BY_LEVEL[examSchoolLevel] || []).map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Môn học</label>
                  <select
                    value={examSubject}
                    onChange={(e) => setExamSubject(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {(SUBJECTS_BY_LEVEL[examSchoolLevel] || []).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Bộ sách giáo khoa</label>
                  <select
                    value={examTextbook}
                    onChange={(e) => setExamTextbook(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {GENERAL_TEXTBOOKS.map((tb) => (
                      <option key={tb} value={tb}>
                        {tb}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Loại kỳ kiểm tra</label>
                  <select
                    value={examType}
                    onChange={(e) => {
                      const id = e.target.value as ExamType;
                      setExamType(id);
                      const found = EXAM_TYPE_OPTIONS.find((o) => o.id === id);
                      if (found) setExamDuration(found.recommendedDuration);
                    }}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {EXAM_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Thời gian (phút)</label>
                  <select
                    value={examDuration}
                    onChange={(e) => setExamDuration(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {DURATION_PRESETS.map((d) => (
                      <option key={d} value={d}>
                        {d} phút
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Thang điểm</label>
                  <select
                    value={examTotalScore}
                    onChange={(e) => setExamTotalScore(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {SCORE_SCALE_PRESETS.map((s) => (
                      <option key={s} value={s}>
                        Thang {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Tên trường</label>
                  <Input value={examSchoolName} onChange={(e) => setExamSchoolName(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Chủ đề / Phạm vi bài học</label>
                <Input
                  value={examTopic}
                  onChange={(e) => setExamTopic(e.target.value)}
                  placeholder="VD: Chương 1 & 2 - Số hữu tỉ và hình học phẳng"
                  required
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-ink">Nội dung kiến thức / Yêu cầu cần đạt</label>
                  <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primary hover:underline">
                    <FileUp className="h-3.5 w-3.5" /> Tải .docx/.txt tham chiếu
                    <input type="file" accept=".docx,.txt" className="hidden" onChange={handleExamRefUpload} />
                  </label>
                </div>
                <textarea
                  rows={3}
                  value={examKnowledge}
                  onChange={(e) => setExamKnowledge(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                  placeholder="Dán nội dung bài học, yêu cầu cần đạt hoặc kiến thức trọng tâm..."
                />
                {examRefFileName && (
                  <p className="mt-1 text-xs text-emerald-600">
                    ✓ Đã đính kèm tài liệu tham chiếu: <strong>{examRefFileName}</strong>
                  </p>
                )}
              </div>

              {/* 4 Dạng câu hỏi CV 7991 */}
              <div className="rounded-2xl border border-border bg-slate-50/70 p-3 dark:bg-slate-900/50">
                <div className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">
                  Cấu trúc 4 dạng câu hỏi (CV 7991)
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div>
                    <label className="block text-[11px] font-medium text-muted">TNKQ (A-D)</label>
                    <Input type="number" min={0} max={50} value={examMcqCount} onChange={(e) => setExamMcqCount(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-muted">Đúng / Sai</label>
                    <Input type="number" min={0} max={10} value={examTfCount} onChange={(e) => setExamTfCount(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-muted">Trả lời ngắn</label>
                    <Input type="number" min={0} max={20} value={examSaCount} onChange={(e) => setExamSaCount(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-muted">Tự luận</label>
                    <Input type="number" min={0} max={10} value={examEssayCount} onChange={(e) => setExamEssayCount(Number(e.target.value))} />
                  </div>
                </div>
              </div>

              {/* 4 Mức độ nhận thức */}
              <div className="rounded-2xl border border-border bg-slate-50/70 p-3 dark:bg-slate-900/50">
                <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-muted">
                  <span>Tỉ lệ 4 mức độ nhận thức (%)</span>
                  <span className={cogRec + cogComp + cogApp + cogHighApp === 100 ? 'text-emerald-600' : 'text-amber-600'}>
                    Tổng: {cogRec + cogComp + cogApp + cogHighApp}%
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[11px] text-muted">Nhận biết</label>
                    <Input type="number" min={0} max={100} value={cogRec} onChange={(e) => setCogRec(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted">Thông hiểu</label>
                    <Input type="number" min={0} max={100} value={cogComp} onChange={(e) => setCogComp(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted">Vận dụng</label>
                    <Input type="number" min={0} max={100} value={cogApp} onChange={(e) => setCogApp(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted">VD cao</label>
                    <Input type="number" min={0} max={100} value={cogHighApp} onChange={(e) => setCogHighApp(Number(e.target.value))} />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Ghi chú thêm (tùy chọn)</label>
                <Input
                  value={examNotes}
                  onChange={(e) => setExamNotes(e.target.value)}
                  placeholder="VD: Thêm 1 bài toán thực tế gắn đời sống..."
                />
              </div>

              <Button type="submit" loading={examLoading} className="w-full" size="lg">
                <Sparkles className="h-4 w-4" /> Tạo trọn bộ Đề + Ma trận + Đặc tả CV 7991
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            {!examResult ? (
              <div className="flex min-h-[480px] flex-col items-center justify-center rounded-2xl border border-dashed border-border p-8 text-center">
                <FileText className="mb-3 h-12 w-12 text-primary/40" />
                <h3 className="text-lg font-bold text-ink">Bộ hồ sơ Đề Kiểm Tra CV 7991 sẽ hiển thị tại đây</h3>
                <p className="mt-1 max-w-md text-sm text-muted">
                  Tự động tách 5 tab: <strong>Đề kiểm tra</strong>, <strong>Đáp án</strong>, <strong>Hướng dẫn chấm</strong>,{' '}
                  <strong>Ma trận</strong>, <strong>Bản đặc tả</strong> kèm công thức Toán KaTeX, kiểm định 12 tiêu chí và nút đẩy 1-click sang Trộn Mã Đề.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Quality Check Banner */}
                {examResult.qualityReport && (
                  <div
                    className={`rounded-2xl border p-3.5 ${
                      examResult.qualityReport.passed
                        ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30'
                        : 'border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-ink">
                        <ShieldCheck className="h-5 w-5 text-emerald-600" />
                        Kiểm định chất lượng đề (12 tiêu chí):{' '}
                        {examResult.qualityReport.issues.filter((i) => i.status === 'pass').length}/
                        {examResult.qualityReport.issues.length} đạt chuẩn
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowQualityDetails(!showQualityDetails)}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        {showQualityDetails ? 'Thu gọn chi tiết' : 'Xem 12 tiêu chí'}
                      </button>
                    </div>
                    {showQualityDetails && (
                      <div className="mt-3 grid gap-1.5 border-t border-border/50 pt-3 sm:grid-cols-2">
                        {examResult.qualityReport.issues.map((issue, idx) => (
                          <div key={idx} className="flex items-start gap-1.5 text-xs">
                            {issue.status === 'pass' ? (
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            ) : issue.status === 'warning' ? (
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                            ) : (
                              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                            )}
                            <span>
                              <strong>{issue.rule}:</strong> {issue.message}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 5 Output Sub-tabs + Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['exam', 'Đề kiểm tra'],
                        ['answerKey', 'Đáp án'],
                        ['gradingGuide', 'Hướng dẫn chấm'],
                        ['matrix', 'Ma trận'],
                        ['specification', 'Bản đặc tả'],
                      ] as Array<[ExamOutputTab, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setExamOutputTab(id)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                          examOutputTab === id
                            ? 'bg-primary text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard.writeText(currentExamText);
                        toast({ title: 'Đã sao chép nội dung tab hiện tại!', variant: 'success' });
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" /> Sao chép
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const fullDoc = `# BỘ HỒ SƠ ĐỀ KIỂM TRA CHUẨN CV 7991\n\n## PHẦN 1: ĐỀ KIỂM TRA\n${examResult.exam}\n\n## PHẦN 2: ĐÁP ÁN\n${examResult.answerKey}\n\n## PHẦN 3: HƯỚNG DẪN CHẤM\n${examResult.gradingGuide || ''}\n\n## PHẦN 4: MA TRẬN ĐỀ\n${examResult.matrix}\n\n## PHẦN 5: BẢN ĐẶC TẢ\n${examResult.specification}`;
                        downloadWordDoc(fullDoc, `Đề kiểm tra ${examSubject} ${examGrade}`, `DeKiemTra_CV7991_${examSubject}_${examGrade}.doc`);
                        toast({ title: 'Đã tải file Word (.doc) đủ 5 phần + công thức Toán!', variant: 'success' });
                      }}
                    >
                      <Download className="h-3.5 w-3.5" /> Word 5 phần (.doc)
                    </Button>
                    <Button size="sm" onClick={handleSendExamToShuffler}>
                      <Shuffle className="h-3.5 w-3.5" /> Đẩy sang Trộn Mã Đề
                    </Button>
                  </div>
                </div>

                <div className="max-h-[640px] overflow-y-auto rounded-2xl border border-border bg-white p-5 dark:bg-slate-950/60">
                  <MarkdownView content={currentExamText} />
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: LESSON PLAN 5512 / 2345 (4 CIRCULARS)                          */}
      {/* ===================================================================== */}
      {activeTab === 'lesson' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-ink">
              <BookOpen className="h-5 w-5 text-primary" /> Soạn KHBD CV 5512 / CV 2345
            </h2>
            <p className="mb-4 text-xs text-muted">
              Tích hợp đúng mã chỉ báo của 4 Thông tư Bộ GD&amp;ĐT (2 AI Credit). Bật công tắc nào, AI chỉ chèn chuẩn công tắc đó.
            </p>
            <form onSubmit={handleGenerateLessonPlan} className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Cấp học</label>
                  <select
                    value={lpLevel}
                    onChange={(e) => {
                      const lv = e.target.value;
                      setLpLevel(lv);
                      setLpGrade(GRADES_BY_LEVEL[lv]?.[0] || 'Lớp 5');
                      setLpSubject(SUBJECTS_BY_LEVEL[lv]?.[0] || 'Toán');
                    }}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {SCHOOL_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Khối lớp</label>
                  <select
                    value={lpGrade}
                    onChange={(e) => setLpGrade(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {(GRADES_BY_LEVEL[lpLevel] || []).map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Môn học</label>
                  <select
                    value={lpSubject}
                    onChange={(e) => setLpSubject(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {(SUBJECTS_BY_LEVEL[lpLevel] || []).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Bộ sách</label>
                  <select
                    value={lpTextbook}
                    onChange={(e) => setLpTextbook(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {GENERAL_TEXTBOOKS.map((tb) => (
                      <option key={tb} value={tb}>
                        {tb}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Phương pháp chủ đạo</label>
                  <select
                    value={lpMethod}
                    onChange={(e) => setLpMethod(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                  >
                    {PEDAGOGICAL_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-ink">Tên bài học</label>
                  <Input value={lpLessonName} onChange={(e) => setLpLessonName(e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Số tiết</label>
                  <Input type="number" min={1} max={6} value={lpPeriods} onChange={(e) => setLpPeriods(Number(e.target.value))} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Tuần</label>
                  <Input value={lpWeek} onChange={(e) => setLpWeek(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Trường</label>
                  <Input value={lpSchoolName} onChange={(e) => setLpSchoolName(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Giáo viên</label>
                  <Input value={lpTeacherName} onChange={(e) => setLpTeacherName(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Chủ đề / Chương</label>
                <Input value={lpTheme} onChange={(e) => setLpTheme(e.target.value)} />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Nội dung kiến thức trọng tâm</label>
                <textarea
                  rows={3}
                  value={lpKnowledge}
                  onChange={(e) => setLpKnowledge(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>

              {/* 4 CIRCULARS TOGGLES */}
              <div className="space-y-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/40 p-3.5 dark:border-indigo-900/40 dark:bg-indigo-950/20">
                <div className="text-xs font-bold uppercase tracking-wide text-primary">
                  Tích hợp 4 Thông tư Bộ GD&amp;ĐT mới nhất
                </div>

                {/* 1. NLS TT 02/2025 */}
                <div className="space-y-1.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-ink">
                    <input
                      type="checkbox"
                      checked={lpIntegrateNls}
                      onChange={(e) => setLpIntegrateNls(e.target.checked)}
                      className="h-4 w-4 rounded accent-primary"
                    />
                    1. Khung Năng lực số (TT 02/2025 &amp; CV 3456)
                  </label>
                  {lpIntegrateNls && (
                    <div className="flex flex-wrap gap-1 pl-6">
                      {DIGITAL_COMPETENCE_DOMAINS.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => toggleItem(lpDigitalDomains, d.name, setLpDigitalDomains)}
                          className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                            lpDigitalDomains.includes(d.name)
                              ? 'bg-primary text-white'
                              : 'bg-white text-muted hover:text-ink dark:bg-slate-800'
                          }`}
                        >
                          {d.domainNumber}. {d.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. ATM CV 6206 */}
                <div className="space-y-1.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-ink">
                    <input
                      type="checkbox"
                      checked={lpIntegrateAtm}
                      onChange={(e) => setLpIntegrateAtm(e.target.checked)}
                      className="h-4 w-4 rounded accent-primary"
                    />
                    2. Giáo dục An toàn mạng (CV 6206 · ATM1–ATM8)
                  </label>
                  {lpIntegrateAtm && (
                    <div className="flex flex-wrap gap-1 pl-6">
                      {ATM_GROUPS_CV6206.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          title={g.title}
                          onClick={() => toggleItem(lpAtmGroups, g.id, setLpAtmGroups)}
                          className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                            lpAtmGroups.includes(g.id)
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white text-muted hover:text-ink dark:bg-slate-800'
                          }`}
                        >
                          {g.id}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. AI QĐ 2422 */}
                <div className="space-y-1.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-ink">
                    <input
                      type="checkbox"
                      checked={lpIntegrateAi}
                      onChange={(e) => setLpIntegrateAi(e.target.checked)}
                      className="h-4 w-4 rounded accent-primary"
                    />
                    3. Giáo dục Trí tuệ nhân tạo (QĐ 2422 &amp; CV 5588)
                  </label>
                  {lpIntegrateAi && (
                    <div className="flex flex-wrap gap-1 pl-6">
                      {AI_EDUCATION_STRANDS_QDD2422.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleItem(lpAiStrands, s.name, setLpAiStrands)}
                          className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                            lpAiStrands.includes(s.name)
                              ? 'bg-violet-600 text-white'
                              : 'bg-white text-muted hover:text-ink dark:bg-slate-800'
                          }`}
                        >
                          Mạch {s.codePrefix}: {s.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. GDQP&AN TT 08/2024 */}
                <div className="space-y-1.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-ink">
                    <input
                      type="checkbox"
                      checked={lpIntegrateQpan}
                      onChange={(e) => setLpIntegrateQpan(e.target.checked)}
                      className="h-4 w-4 rounded accent-primary"
                    />
                    4. Lồng ghép GDQP&amp;AN (TT 08/2024/TT-BGDĐT)
                  </label>
                  {lpIntegrateQpan && qpanAvailableThemes.length > 0 && (
                    <div className="flex flex-wrap gap-1 pl-6">
                      {qpanAvailableThemes.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleItem(lpQpanThemes, t.title, setLpQpanThemes)}
                          className={`rounded-lg px-2 py-1 text-left text-[11px] font-medium transition ${
                            lpQpanThemes.includes(t.title)
                              ? 'bg-amber-600 text-white'
                              : 'bg-white text-muted hover:text-ink dark:bg-slate-800'
                          }`}
                        >
                          {t.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Yêu cầu bổ sung (tùy chọn)</label>
                <Input value={lpExtra} onChange={(e) => setLpExtra(e.target.value)} placeholder="VD: Bổ sung trò chơi củng cố 5 phút cuối giờ..." />
              </div>

              <Button type="submit" loading={lpLoading} className="w-full" size="lg">
                <Sparkles className="h-4 w-4" /> Soạn Kế hoạch bài dạy chuẩn BGD&amp;ĐT
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            {!lpContent ? (
              <div className="flex min-h-[520px] flex-col items-center justify-center rounded-2xl border border-dashed border-border p-8 text-center">
                <BookOpen className="mb-3 h-12 w-12 text-primary/40" />
                <h3 className="text-lg font-bold text-ink">Giáo án CV 5512 / CV 2345 sẽ hiển thị tại đây</h3>
                <p className="mt-1 max-w-md text-sm text-muted">
                  Tích hợp chính xác mã chỉ báo Năng lực số, An toàn mạng, Giáo dục AI, GDQP&amp;AN ngay trong từng hoạt
                  động. Sau khi soạn xong, bấm 1 click để xuất <strong>Word (.doc)</strong> hoặc chuyển ngay thành{' '}
                  <strong>Slide PowerPoint (.pptx)</strong>.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="text-sm font-bold text-ink">
                    {lpLessonName} ({lpSubject} · {lpGrade})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard.writeText(lpContent);
                        toast({ title: 'Đã sao chép giáo án!', variant: 'success' });
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" /> Sao chép
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        downloadWordDoc(lpContent, lpLessonName, `KHBD_${lpSubject}_${lpGrade}.doc`);
                        toast({ title: 'Đã tải giáo án Word (.doc)!', variant: 'success' });
                      }}
                    >
                      <Download className="h-3.5 w-3.5" /> Xuất Word (.doc)
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setSlideTitle(lpLessonName);
                        setSlideSubject(lpSubject);
                        setSlideGrade(lpGrade);
                        setSlideLevel(lpLevel);
                        setSlideSourceText(lpContent);
                        setActiveTab('slides');
                        void handleGenerateSlides(lpContent, {
                          title: lpLessonName,
                          subject: lpSubject,
                          grade: lpGrade,
                          level: lpLevel,
                        });
                      }}
                    >
                      <Presentation className="h-3.5 w-3.5" /> Tạo Slide PowerPoint (.pptx)
                    </Button>
                  </div>
                </div>
                <div className="max-h-[680px] overflow-y-auto rounded-2xl border border-border bg-white p-5 dark:bg-slate-950/60">
                  <MarkdownView content={lpContent} />
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: SLIDE POWERPOINT (.PPTX) STUDIO                                */}
      {/* ===================================================================== */}
      {activeTab === 'slides' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-ink">
              <Presentation className="h-5 w-5 text-primary" /> Thiết kế Slide PowerPoint
            </h2>
            <p className="mb-4 text-xs text-muted">
              AI thiết kế bộ slide 16:9 chuyên nghiệp (Bìa, Mục tiêu, Khởi động, Khám phá, Quiz 2×2, Vận dụng + Ghi chú
              diễn giả) và xuất file <code>.pptx</code> thật (2 AI Credit).
            </p>
            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Tên bài giảng</label>
                <Input value={slideTitle} onChange={(e) => setSlideTitle(e.target.value)} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Cấp học</label>
                  <select
                    value={slideLevel}
                    onChange={(e) => setSlideLevel(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-2 text-sm text-ink"
                  >
                    {SCHOOL_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Khối</label>
                  <Input value={slideGrade} onChange={(e) => setSlideGrade(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Môn</label>
                  <Input value={slideSubject} onChange={(e) => setSlideSubject(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Bảng màu Slide (.pptx)</label>
                <div className="grid grid-cols-2 gap-2">
                  {THEME_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSlideTheme(t.id)}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs font-semibold transition ${
                        slideTheme === t.id ? t.accent : 'border-border bg-surface hover:border-primary/40'
                      }`}
                    >
                      <span className={`h-4 w-4 shrink-0 rounded-full ${t.swatch}`} />
                      <span className="truncate">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Nội dung giáo án / Dàn ý bài dạy</label>
                <textarea
                  rows={7}
                  value={slideSourceText}
                  onChange={(e) => setSlideSourceText(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                  placeholder="Dán nội dung giáo án hoặc mô tả các hoạt động cần đưa lên slide..."
                />
              </div>

              <Button type="button" loading={slideLoading} onClick={() => void handleGenerateSlides()} className="w-full" size="lg">
                <Sparkles className="h-4 w-4" /> Thiết kế bộ Slide bằng AI
              </Button>
            </div>
          </Card>

          <Card className="lg:col-span-8">
            {!slideData || !activeSlide ? (
              <div className="flex min-h-[480px] flex-col items-center justify-center rounded-2xl border border-dashed border-border p-8 text-center">
                <Presentation className="mb-3 h-12 w-12 text-primary/40" />
                <h3 className="text-lg font-bold text-ink">Xem trước bộ Slide 16:9 &amp; Xuất PowerPoint (.pptx)</h3>
                <p className="mt-1 max-w-md text-sm text-muted">
                  Tự động bố cục chữ gọn cho học sinh, có câu hỏi trắc nghiệm 4 ô 2×2 và lời dẫn giáo viên (Speaker
                  Notes) ở từng trang chiếu.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h3 className="text-base font-bold text-ink">{slideData.lessonTitle}</h3>
                    <p className="text-xs text-muted">
                      {slideData.subject} · {slideData.grade} · {slideData.slides.length} trang chiếu
                    </p>
                  </div>
                  <Button onClick={() => void handleExportPptx()} loading={slideExporting}>
                    <Download className="h-4 w-4" /> Tải file PowerPoint (.pptx)
                  </Button>
                </div>

                {/* 16:9 Visual Slide Preview */}
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:min-h-[340px] sm:p-8">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cyan-200">
                      {activeSlide.tag || activeSlide.type}
                    </span>
                    <span className="text-xs font-semibold text-slate-300">
                      Slide {activeSlideIdx + 1} / {slideData.slides.length}
                    </span>
                  </div>
                  <h4 className="text-xl font-extrabold leading-snug sm:text-2xl">{activeSlide.title}</h4>
                  {activeSlide.subtitle && <p className="mt-1.5 text-sm text-indigo-200">{activeSlide.subtitle}</p>}

                  {activeSlide.bullets && activeSlide.bullets.length > 0 && (
                    <ul className="mt-4 space-y-2 text-sm text-slate-100">
                      {activeSlide.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {activeSlide.question && (
                    <div className="mt-4 space-y-3">
                      <div className="rounded-xl bg-white/10 p-3 text-sm font-semibold">{activeSlide.question}</div>
                      {activeSlide.options && (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {activeSlide.options.map((opt, idx) => (
                            <div key={idx} className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs">
                              {opt}
                            </div>
                          ))}
                        </div>
                      )}
                      {activeSlide.correctAnswer && (
                        <div className="text-xs font-semibold text-emerald-300">
                          ✓ Đáp án: {activeSlide.correctAnswer} {activeSlide.explanation ? `— ${activeSlide.explanation}` : ''}
                        </div>
                      )}
                    </div>
                  )}

                  {activeSlide.highlightBox && (
                    <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-400/15 p-3 text-xs font-medium text-amber-100">
                      💡 {activeSlide.highlightBox}
                    </div>
                  )}
                </div>

                {/* Slide Controls & Speaker Notes */}
                <div className="flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={activeSlideIdx === 0}
                    onClick={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" /> Slide trước
                  </Button>
                  <div className="flex flex-wrap justify-center gap-1">
                    {slideData.slides.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveSlideIdx(idx)}
                        className={`h-7 w-7 rounded-lg text-xs font-bold transition ${
                          idx === activeSlideIdx
                            ? 'bg-primary text-white'
                            : 'bg-slate-100 text-muted hover:bg-slate-200 dark:bg-slate-800'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={activeSlideIdx === slideData.slides.length - 1}
                    onClick={() => setActiveSlideIdx((i) => Math.min(slideData.slides.length - 1, i + 1))}
                  >
                    Slide tiếp <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                {activeSlide.speakerNotes && (
                  <div className="rounded-2xl border border-border bg-slate-50 p-3.5 text-xs text-muted dark:bg-slate-900/50">
                    <strong className="text-ink">Ghi chú giáo viên (Speaker Notes):</strong> {activeSlide.speakerNotes}
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: BATCH REPORT COMMENTS (EXCEL) & GRADE DISTRIBUTION ANALYTICS   */}
      {/* ===================================================================== */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Button
              variant={analyticsSub === 'comments' ? 'primary' : 'outline'}
              onClick={() => setAnalyticsSub('comments')}
            >
              <FileSpreadsheet className="h-4 w-4" /> Nhận xét Học bạ TT27/TT22 (Xuất Excel VNEDU/SMAS)
            </Button>
            <Button
              variant={analyticsSub === 'grades' ? 'primary' : 'outline'}
              onClick={() => setAnalyticsSub('grades')}
            >
              <BarChart3 className="h-4 w-4" /> Phân tích Phổ điểm &amp; Kế hoạch Phụ đạo 4 tuần
            </Button>
          </div>

          {analyticsSub === 'comments' ? (
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <h2 className="mb-1 text-lg font-bold text-ink">Nhận xét Học bạ Hàng loạt (1 AI Credit)</h2>
                <p className="mb-4 text-xs text-muted">
                  Nhập danh sách học sinh theo dạng <code>STT | Họ tên | Mức đạt | Ghi chú</code>. AI viết từng lời nhận
                  xét tự nhiên, khích lệ, không trùng lặp, xuất thẳng file Excel nạp VNEDU/SMAS.
                </p>
                <form onSubmit={handleGenerateBatchComments} className="space-y-3.5">
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={rcLevel}
                      onChange={(e) => setRcLevel(e.target.value)}
                      className="h-10 rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                    >
                      {SCHOOL_LEVELS.map((lv) => (
                        <option key={lv} value={lv}>
                          {lv}
                        </option>
                      ))}
                    </select>
                    <Input value={rcGrade} onChange={(e) => setRcGrade(e.target.value)} placeholder="Lớp 5" />
                    <Input value={rcSubject} onChange={(e) => setRcSubject(e.target.value)} placeholder="Môn học" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Input value={rcPeriod} onChange={(e) => setRcPeriod(e.target.value)} placeholder="Kỳ đánh giá" />
                    <Input value={rcStyle} onChange={(e) => setRcStyle(e.target.value)} placeholder="Phong cách" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">Danh sách học sinh (tối đa 60 HS/lượt)</label>
                    <textarea
                      rows={9}
                      value={rcRawList}
                      onChange={(e) => setRcRawList(e.target.value)}
                      className="w-full rounded-xl border border-border bg-surface p-2.5 font-mono text-xs text-ink focus:border-primary focus:outline-none"
                    />
                  </div>
                  <Button type="submit" loading={rcLoading} className="w-full" size="lg">
                    <Sparkles className="h-4 w-4" /> Viết nhận xét cá nhân hóa cho cả lớp
                  </Button>
                </form>
              </Card>

              <Card className="lg:col-span-7">
                {rcResults.length === 0 ? (
                  <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-border p-8 text-center">
                    <FileSpreadsheet className="mb-3 h-12 w-12 text-emerald-500/50" />
                    <h3 className="text-lg font-bold text-ink">Bảng nhận xét chuẩn VNEDU / SMAS</h3>
                    <p className="mt-1 max-w-md text-sm text-muted">
                      Mỗi học sinh có câu chữ riêng biệt dài 18–40 từ, vừa khít ô học bạ điện tử và xuất ngay sang file{' '}
                      <code>.xlsx</code>.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-bold text-ink">Đã tạo {rcResults.length} lời nhận xét (chỉnh trực tiếp được)</div>
                      <Button size="sm" onClick={() => void handleExportCommentsExcel()}>
                        <Download className="h-4 w-4" /> Xuất Excel (.xlsx)
                      </Button>
                    </div>
                    <div className="max-h-[540px] overflow-auto rounded-2xl border border-border">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-muted dark:bg-slate-900">
                          <tr>
                            <th className="px-3 py-2.5">STT</th>
                            <th className="px-3 py-2.5">Họ tên</th>
                            <th className="px-3 py-2.5">Mức đạt</th>
                            <th className="px-3 py-2.5">Lời nhận xét</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {rcResults.map((row, idx) => (
                            <tr key={`${row.id}-${idx}`}>
                              <td className="px-3 py-2 font-semibold">{row.id}</td>
                              <td className="px-3 py-2 font-semibold text-ink">{row.name}</td>
                              <td className="px-3 py-2">
                                <Badge variant={row.level.includes('Chưa') ? 'accent' : 'success'}>{row.level}</Badge>
                              </td>
                              <td className="px-3 py-2">
                                <textarea
                                  rows={2}
                                  value={row.comment}
                                  onChange={(e) => {
                                    const copy = [...rcResults];
                                    copy[idx] = { ...copy[idx], comment: e.target.value };
                                    setRcResults(copy);
                                  }}
                                  className="w-full rounded-lg border border-border/60 bg-surface p-1.5 text-xs text-ink"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <h2 className="mb-1 text-lg font-bold text-ink">Nhập Bảng Điểm Lớp (Thang 10)</h2>
                <p className="mb-4 text-xs text-muted">
                  Dán danh sách dạng <code>Họ tên, Điểm</code> hoặc chỉ cột điểm. Thống kê ĐTB, Trung vị, Độ lệch chuẩn
                  và biểu đồ phổ điểm cập nhật tức thì!
                </p>
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={gaLevel}
                      onChange={(e) => setGaLevel(e.target.value)}
                      className="h-10 rounded-xl border border-border bg-surface px-2 text-sm text-ink"
                    >
                      {SCHOOL_LEVELS.map((lv) => (
                        <option key={lv} value={lv}>
                          {lv}
                        </option>
                      ))}
                    </select>
                    <Input value={gaGrade} onChange={(e) => setGaGrade(e.target.value)} />
                    <Input value={gaSubject} onChange={(e) => setGaSubject(e.target.value)} />
                  </div>
                  <Input value={gaExamTitle} onChange={(e) => setGaExamTitle(e.target.value)} placeholder="Tên kỳ kiểm tra" />
                  <textarea
                    rows={10}
                    value={gaRawScores}
                    onChange={(e) => setGaRawScores(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface p-2.5 font-mono text-xs text-ink focus:border-primary focus:outline-none"
                  />
                  <Button onClick={() => void handleGenerateGradeAnalysis()} loading={gaLoading} className="w-full" size="lg">
                    <Sparkles className="h-4 w-4" /> AI Phân tích &amp; Lập Kế hoạch Phụ đạo 4 tuần (1 Credit)
                  </Button>
                </div>
              </Card>

              <Card className="space-y-5 lg:col-span-7">
                {/* Live Statistical KPI Grid */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-border bg-slate-50/70 p-3 dark:bg-slate-900/50">
                    <div className="text-xs text-muted">Sĩ số / ĐTB</div>
                    <div className="mt-1 text-xl font-extrabold text-primary">
                      {scoreStats.total} HS · {scoreStats.avg}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border bg-slate-50/70 p-3 dark:bg-slate-900/50">
                    <div className="text-xs text-muted">Trung vị / Độ lệch</div>
                    <div className="mt-1 text-xl font-extrabold text-ink">
                      {scoreStats.median} · ±{scoreStats.stdDev}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                    <div className="text-xs text-emerald-700 dark:text-emerald-300">Giỏi (≥8.0) / Khá</div>
                    <div className="mt-1 text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                      {scoreStats.excellentPct}% / {scoreStats.goodPct}%
                    </div>
                  </div>
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-900/40 dark:bg-rose-950/20">
                    <div className="text-xs text-rose-700 dark:text-rose-300">Cần phụ đạo (&lt;5.0)</div>
                    <div className="mt-1 text-xl font-extrabold text-rose-700 dark:text-rose-300">
                      {scoreStats.weak} HS ({scoreStats.weakPct}%)
                    </div>
                  </div>
                </div>

                {/* Histogram Bar Chart */}
                <div className="rounded-2xl border border-border p-4">
                  <div className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">Biểu đồ phổ điểm 5 mức</div>
                  <div className="grid grid-cols-5 items-end gap-3 pt-4">
                    {[
                      { label: '< 3.5', count: scoreStats.histogram[0], color: 'bg-rose-500' },
                      { label: '3.5–<5', count: scoreStats.histogram[1], color: 'bg-amber-500' },
                      { label: '5–<6.5', count: scoreStats.histogram[2], color: 'bg-sky-500' },
                      { label: '6.5–<8', count: scoreStats.histogram[3], color: 'bg-indigo-500' },
                      { label: '8–10', count: scoreStats.histogram[4], color: 'bg-emerald-500' },
                    ].map((bar) => {
                      const maxVal = Math.max(...scoreStats.histogram, 1);
                      const hPct = Math.round((bar.count / maxVal) * 100);
                      return (
                        <div key={bar.label} className="flex flex-col items-center gap-1.5">
                          <span className="text-xs font-bold text-ink">{bar.count}</span>
                          <div className="flex h-28 w-full items-end rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                            <div
                              className={`w-full rounded-lg transition-all ${bar.color}`}
                              style={{ height: `${Math.max(hPct, bar.count > 0 ? 12 : 0)}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-muted">{bar.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {gaReport && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-ink">Báo cáo Phân tích &amp; Kế hoạch Phụ đạo (AI)</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadWordDoc(gaReport, `Phân tích phổ điểm ${gaSubject} ${gaGrade}`, `KeHoachPhuDao_${gaSubject}_${gaGrade}.doc`)}
                      >
                        <Download className="h-3.5 w-3.5" /> Xuất Word (.doc)
                      </Button>
                    </div>
                    <div className="max-h-[420px] overflow-y-auto rounded-2xl border border-border bg-white p-4 dark:bg-slate-950/60">
                      <MarkdownView content={gaReport} />
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: PROFESSIONAL DOCS & WORD (.DOCX) UPGRADE                       */}
      {/* ===================================================================== */}
      {activeTab === 'docs' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'upgrade' as DocsSubTab, icon: Wand2, label: 'Nâng cấp Giáo án Word (.docx)' },
              { id: 'curriculum' as DocsSubTab, icon: Layers, label: 'Kế hoạch Dạy học (PL1/PL3)' },
              { id: 'skkn' as DocsSubTab, icon: Award, label: 'Sáng kiến Kinh nghiệm (SKKN)' },
              { id: 'script' as DocsSubTab, icon: GraduationCap, label: 'Kịch bản SHL / Họp Phụ huynh' },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <Button key={s.id} variant={docsSub === s.id ? 'primary' : 'outline'} onClick={() => setDocsSub(s.id)}>
                  <Icon className="h-4 w-4" /> {s.label}
                </Button>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <form onSubmit={handleGenerateProDoc} className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={docLevel}
                    onChange={(e) => {
                      const lv = e.target.value;
                      setDocLevel(lv);
                      setDocGrade(GRADES_BY_LEVEL[lv]?.[0] || 'Lớp 4');
                      setDocSubject(SUBJECTS_BY_LEVEL[lv]?.[0] || 'Toán');
                    }}
                    className="h-10 rounded-xl border border-border bg-surface px-2 text-sm text-ink"
                  >
                    {SCHOOL_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                  <select
                    value={docGrade}
                    onChange={(e) => setDocGrade(e.target.value)}
                    className="h-10 rounded-xl border border-border bg-surface px-2 text-sm text-ink"
                  >
                    {(GRADES_BY_LEVEL[docLevel] || []).map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <select
                    value={docSubject}
                    onChange={(e) => setDocSubject(e.target.value)}
                    className="h-10 rounded-xl border border-border bg-surface px-2 text-sm text-ink"
                  >
                    {(SUBJECTS_BY_LEVEL[docLevel] || []).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {docsSub === 'upgrade' && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">Loại tài liệu cần nâng cấp</label>
                      <select
                        value={docKind}
                        onChange={(e) => setDocKind(e.target.value)}
                        className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                      >
                        <option>Kế hoạch bài dạy (Giáo án)</option>
                        <option>Đề kiểm tra &amp; Ma trận</option>
                        <option>Kế hoạch giáo dục môn học</option>
                      </select>
                    </div>
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-primary/30 bg-indigo-50/40 p-4 text-center transition hover:border-primary dark:bg-indigo-950/20">
                      <Upload className="mb-1.5 h-6 w-6 text-primary" />
                      <span className="text-xs font-bold text-ink">
                        {docUploadedName ? `Đã chọn: ${docUploadedName}` : 'Tải lên file Giáo án / Đề cũ (.docx hoặc .txt)'}
                      </span>
                      <span className="text-[11px] text-muted">Đọc trực tiếp trên trình duyệt — giữ nguyên khung bài dạy gốc</span>
                      <input type="file" accept=".docx,.txt" className="hidden" onChange={handleDocUpload} />
                    </label>
                    <textarea
                      rows={5}
                      value={docOriginalText}
                      onChange={(e) => setDocOriginalText(e.target.value)}
                      placeholder="Hoặc dán trực tiếp nội dung giáo án cũ vào đây..."
                      className="w-full rounded-xl border border-border bg-surface p-2.5 text-xs text-ink"
                    />
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-ink">Chọn hạng mục chèn bổ sung / chuẩn hóa:</div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          ['nls', 'Năng lực số (TT 02/2025)'],
                          ['atm', 'An toàn mạng (CV 6206)'],
                          ['ai', 'Giáo dục AI (QĐ 2422)'],
                          ['qpan', 'GDQP&AN (TT 08/2024)'],
                          ['polish', 'Chuẩn hóa sư phạm & LaTeX'],
                        ].map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => toggleItem(docUpgradeTargets, id, setDocUpgradeTargets)}
                            className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                              docUpgradeTargets.includes(id)
                                ? 'bg-primary text-white'
                                : 'bg-slate-100 text-muted hover:text-ink dark:bg-slate-800'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Input
                      value={docCustomNote}
                      onChange={(e) => setDocCustomNote(e.target.value)}
                      placeholder="Ghi chú riêng cho AI (tùy chọn)..."
                    />
                  </>
                )}

                {docsSub === 'curriculum' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={curAppendix}
                        onChange={(e) => setCurAppendix(e.target.value as 'pl1' | 'pl3')}
                        className="h-10 rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                      >
                        <option value="pl3">Phụ lục 3 — KHGD Giáo viên</option>
                        <option value="pl1">Phụ lục 1 — KHDH Tổ chuyên môn</option>
                      </select>
                      <Input value={curSemester} onChange={(e) => setCurSemester(e.target.value)} placeholder="Học kì I (18 tuần)" />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['NLS (TT 02/2025)', 'ATM (CV 6206)', 'AI (QĐ 2422)', 'GDQP&AN (TT 08/2024)'].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleItem(curIntegrations, tag, setCurIntegrations)}
                          className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                            curIntegrations.includes(tag) ? 'bg-primary text-white' : 'bg-slate-100 text-muted dark:bg-slate-800'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={5}
                      value={curLessons}
                      onChange={(e) => setCurLessons(e.target.value)}
                      placeholder="Dán danh sách bài học / PPCT (để trống nếu muốn AI tự xây dựng bám sát SGK Kết nối tri thức)..."
                      className="w-full rounded-xl border border-border bg-surface p-2.5 text-xs text-ink"
                    />
                  </>
                )}

                {docsSub === 'skkn' && (
                  <>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['suggest_topics', 'Gợi ý 10 đề tài'],
                          ['full_outline', 'Đề cương 4 biện pháp'],
                          ['survey_and_data', 'Phiếu KS & Số liệu'],
                        ] as Array<['suggest_topics' | 'full_outline' | 'survey_and_data', string]>
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setSkknMode(id)}
                          className={`rounded-xl px-2 py-2 text-xs font-bold transition ${
                            skknMode === id ? 'bg-primary text-white' : 'bg-slate-100 text-muted dark:bg-slate-800'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">Hướng trọng tâm</label>
                      <Input value={skknFocus} onChange={(e) => setSkknFocus(e.target.value)} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">Tên đề tài SKKN (nếu đã có)</label>
                      <Input
                        value={skknTitle}
                        onChange={(e) => setSkknTitle(e.target.value)}
                        placeholder="VD: Một số biện pháp ứng dụng AI tạo hứng thú học tập môn..."
                      />
                    </div>
                  </>
                )}

                {docsSub === 'script' && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">Loại hoạt động</label>
                      <select
                        value={scriptCategory}
                        onChange={(e) => setScriptCategory(e.target.value)}
                        className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-ink"
                      >
                        <option>Sinh hoạt lớp theo chủ điểm tháng</option>
                        <option>Họp phụ huynh đầu năm / cuối kì</option>
                        <option>Hoạt động trải nghiệm dưới cờ</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">Chủ đề trọng tâm</label>
                      <Input value={scriptTopic} onChange={(e) => setScriptTopic(e.target.value)} />
                    </div>
                    <Input value={scriptDuration} onChange={(e) => setScriptDuration(e.target.value)} placeholder="Thời lượng (VD: 35 phút)" />
                    <textarea
                      rows={4}
                      value={scriptNotes}
                      onChange={(e) => setScriptNotes(e.target.value)}
                      placeholder="Đặc điểm lớp học / điểm cần lưu ý..."
                      className="w-full rounded-xl border border-border bg-surface p-2.5 text-xs text-ink"
                    />
                  </>
                )}

                <Button type="submit" loading={docsLoading} className="w-full" size="lg">
                  <Sparkles className="h-4 w-4" /> Khởi tạo Hồ sơ Chuyên môn
                </Button>
              </form>
            </Card>

            <Card className="lg:col-span-7">
              {!docsResult ? (
                <div className="flex min-h-[460px] flex-col items-center justify-center rounded-2xl border border-dashed border-border p-8 text-center">
                  <GraduationCap className="mb-3 h-12 w-12 text-primary/40" />
                  <h3 className="text-lg font-bold text-ink">Kết quả Hồ sơ Chuyên môn chuẩn BGD&amp;ĐT</h3>
                  <p className="mt-1 max-w-md text-sm text-muted">
                    Hỗ trợ tải file <code>.docx</code> giáo án cũ để nâng cấp mã Thông tư mới, lập bảng Kế hoạch dạy học
                    PL1/PL3, viết đề cương SKKN 4 biện pháp hoặc soạn kịch bản Sinh hoạt lớp / Họp phụ huynh.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <span className="text-sm font-bold text-ink">Tài liệu hoàn chỉnh</span>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard.writeText(docsResult);
                          toast({ title: 'Đã sao chép tài liệu!', variant: 'success' });
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" /> Sao chép
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          downloadWordDoc(docsResult, `Hồ sơ ${docSubject} ${docGrade}`, `HoSoChuyenMon_${docsSub}_${docGrade}.doc`);
                          toast({ title: 'Đã tải file Word (.doc)!', variant: 'success' });
                        }}
                      >
                        <Download className="h-3.5 w-3.5" /> Xuất Word (.doc)
                      </Button>
                      {docsSub === 'script' && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSlideTitle(scriptTopic);
                            setSlideSubject(scriptCategory);
                            setSlideGrade(docGrade);
                            setSlideLevel(docLevel);
                            setSlideSourceText(docsResult);
                            setActiveTab('slides');
                            void handleGenerateSlides(docsResult, {
                              title: scriptTopic,
                              subject: scriptCategory,
                              grade: docGrade,
                              level: docLevel,
                            });
                          }}
                        >
                          <Presentation className="h-3.5 w-3.5" /> Xuất Slide (.pptx)
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="max-h-[640px] overflow-y-auto rounded-2xl border border-border bg-white p-5 dark:bg-slate-950/60">
                    <MarkdownView content={docsResult} />
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
