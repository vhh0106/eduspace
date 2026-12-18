import { describe, expect, it } from 'vitest';
import {
  computeScoreDistributionStats,
  parseExamIntoSections,
  parseReportCommentsJson,
  parseSlidesJson,
} from '@/modules/eduai/examParser';
import { convertLatexToWordHtml, renderMathForWordExport } from '@/modules/eduai/mathRenderer';
import {
  buildLessonPlanSystemInstruction,
  createLessonPlanPrompt,
  getExamPromptAndInstruction,
} from '@/modules/eduai/promptBuilder';
import { buildTeacherToolPrompt } from '@/modules/eduai/teacherToolsPromptBuilder';
import type { ExamFormData, LessonPlanFormData } from '@/modules/eduai/types';

const SAMPLE_EXAM_FORM: ExamFormData = {
  schoolLevel: 'THCS',
  subject: 'Toán',
  grade: 'Lớp 7',
  textbook: 'Kết nối tri thức với cuộc sống',
  topicName: 'Số hữu tỉ',
  knowledgeContent: 'Cộng, trừ, nhân, chia số hữu tỉ',
  examType: 'midterm',
  duration: 45,
  totalScore: 10,
  questionCounts: { mcq_4: 4, true_false: 1, short_answer: 1, essay_general: 1 },
  totalQuestions: 7,
  multipleChoice: { percentage: 40, score: 4, questionCount: 4 },
  trueFalse: { percentage: 20, score: 2, questionCount: 1 },
  shortAnswer: { percentage: 10, score: 1, questionCount: 1 },
  essay: { percentage: 30, score: 3, questionCount: 1 },
  additionalRequirements: '',
};

describe('EduAI Studio (TaoDeKiemTra Port) Engines', () => {
  it('builds CV 7991 exam prompt and system instruction', () => {
    const { prompt, systemInstruction } = getExamPromptAndInstruction(SAMPLE_EXAM_FORM);
    expect(prompt).toContain('Toán');
    expect(prompt).toContain('Lớp 7');
    expect(systemInstruction.length).toBeGreaterThan(50);
  });

  it('builds 4-Circular lesson plan prompt only for enabled circulars', () => {
    const lpForm: LessonPlanFormData = {
      schoolLevel: 'Tiểu học',
      grade: 'Lớp 5',
      subject: 'Tin học',
      textbook: 'Kết nối tri thức với cuộc sống',
      lessonName: 'Bài 3: Tìm kiếm thông tin',
      durationInPeriods: 2,
      week: 'Tuần 05',
      knowledgeContent: 'Từ khóa tìm kiếm và an toàn mạng',
      integrateDigitalCompetence: true,
      integrateNls: true,
      digitalDomains: ['domain_1'],
      integrateAtm: true,
      atmGroups: ['ATM1', 'ATM2'],
      integrateAi2422: true,
      aiStrands: ['A'],
      integrateQpan08: false,
      qpanThemes: [],
    };
    const prompt = createLessonPlanPrompt(lpForm);
    const sys = buildLessonPlanSystemInstruction(lpForm);
    expect(prompt).toContain('Bài 3: Tìm kiếm thông tin');
    expect(prompt).toContain('ATM1');
    expect(sys.length).toBeGreaterThan(50);
  });

  it('parses 5-part CV 7991 exam output and runs 12-rule quality check', () => {
    const raw = `
## PHẦN 1: ĐỀ KIỂM TRA
Câu 1 (0.5đ): Giá trị của $\\frac{1}{2} + \\frac{1}{2}$ là?
A. 0
B. 1
C. 2
D. 3

## PHẦN 2: ĐÁP ÁN
Câu 1: B

## PHẦN 3: HƯỚNG DẪN CHẤM
Câu 1: Chọn đúng B được 0.5 điểm.

## PHẦN 4: MA TRẬN ĐỀ KIỂM TRA
| TT | Chủ đề | Tổng |
|---|---|---|
| 1 | Số hữu tỉ | 100% |

## PHẦN 5: BẢN ĐẶC TẢ CHI TIẾT
| TT | Nội dung | Mức độ |
|---|---|---|
| 1 | Số hữu tỉ | Nhận biết |
`;
    const parsed = parseExamIntoSections(raw, SAMPLE_EXAM_FORM);
    expect(parsed.exam).toContain('Câu 1');
    expect(parsed.answerKey).toContain('Câu 1: B');
    expect(parsed.matrix).toContain('Số hữu tỉ');
    expect(parsed.specification).toContain('Nhận biết');
    expect(parsed.qualityReport).toBeDefined();
    expect(parsed.qualityReport!.issues.length).toBeGreaterThanOrEqual(8);
  });

  it('parses Slide PowerPoint JSON and Batch Report Comments JSON cleanly', () => {
    const slides = parseSlidesJson(
      '```json\n{"lessonTitle":"Phân số","subject":"Toán","grade":"Lớp 4","slides":[{"type":"cover","title":"Phân số"}]}\n```'
    );
    expect(slides.lessonTitle).toBe('Phân số');
    expect(slides.slides).toHaveLength(1);

    const comments = parseReportCommentsJson(
      '{"comments":[{"id":"1","name":"An","level":"Tốt","comment":"Học tập tích cực."}]}'
    );
    expect(comments).toHaveLength(1);
    expect(comments[0].name).toBe('An');
  });

  it('computes accurate grade distribution statistics and histogram buckets', () => {
    const stats = computeScoreDistributionStats([
      { name: 'A', score: 9.0 },
      { name: 'B', score: 7.0 },
      { name: 'C', score: 5.5 },
      { name: 'D', score: 4.0 },
    ]);
    expect(stats.total).toBe(4);
    expect(stats.avg).toBe(6.38);
    expect(stats.median).toBe(6.25);
    expect(stats.excellent).toBe(1);
    expect(stats.good).toBe(1);
    expect(stats.average).toBe(1);
    expect(stats.weak).toBe(1);
    expect(stats.weakStudents).toHaveLength(1);
    expect(stats.strongStudents).toHaveLength(1);
    expect(stats.histogram).toEqual([0, 1, 1, 1, 1]);
  });

  it('converts LaTeX formulas cleanly for Microsoft Word HTML export', () => {
    const frac = convertLatexToWordHtml('\\frac{a}{b} + x^2');
    expect(frac).toContain('a');
    expect(frac).toContain('<sup>2</sup>');
    const rendered = renderMathForWordExport('Giá trị $x^2 + 1 = 5$');
    expect(rendered).toContain('<sup>2</sup>');
  });

  it('builds specialized teacher tool prompts (upgrade_doc, skkn, report_comments)', () => {
    const up = buildTeacherToolPrompt({
      toolType: 'upgrade_doc',
      payload: { grade: 'Lớp 4', subject: 'Toán', upgradeTargets: ['nls', 'atm'], originalText: 'Giáo án mẫu' },
    });
    expect(up.prompt).toContain('TT 02/2025');
    expect(up.prompt).toContain('CV 6206');

    const rc = buildTeacherToolPrompt({
      toolType: 'report_comments',
      payload: { students: [{ id: '1', name: 'An', level: 'Tốt' }] },
    });
    expect(rc.responseMimeType).toBe('application/json');
  });

  it('builds a valid PowerPoint (.pptx) ZIP buffer server-side', async () => {
    const { buildTeachingSlidesPptxBuffer } = await import('@/modules/eduai/pptExportService');
    const buf = await buildTeachingSlidesPptxBuffer(
      {
        lessonTitle: 'Phân số và phép cộng',
        subject: 'Toán',
        grade: 'Lớp 4',
        slides: [
          { type: 'cover', title: 'Phân số và phép cộng', subtitle: 'Kết nối tri thức' },
          { type: 'knowledge', tag: 'Khám phá', title: 'Quy tắc cộng hai phân số cùng mẫu', bullets: ['Cộng tử số với nhau', 'Giữ nguyên mẫu số'] },
          { type: 'quiz', tag: 'Trắc nghiệm', title: 'Câu hỏi nhanh', question: '1/4 + 2/4 = ?', options: ['A. 3/4', 'B. 3/8', 'C. 1/2', 'D. 1'], correctAnswer: 'A' },
        ],
      },
      'mint'
    );
    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(buf.byteLength).toBeGreaterThan(10_000);
    // Standard ZIP/OOXML magic header PK\x03\x04
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
  });
});
