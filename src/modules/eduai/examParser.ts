import type { ExamFormData, ExamResult } from './types';
import { extractQuestionsFromExam, runQualityCheck } from './qualityCheckerService';

export interface SlideItem {
  type: 'cover' | 'goals' | 'warmup' | 'knowledge' | 'practice' | 'quiz' | 'application' | 'homework';
  tag?: string;
  title: string;
  subtitle?: string;
  meta?: string;
  bullets?: string[];
  highlightBox?: string;
  question?: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
  speakerNotes?: string;
}

export interface SlidePresentationData {
  lessonTitle: string;
  subject: string;
  grade: string;
  slides: SlideItem[];
}

export interface BatchReportComment {
  id: string;
  name: string;
  level: string;
  comment: string;
}

export function parseSlidesJson(rawText: string): SlidePresentationData {
  let cleaned = rawText.trim();
  const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch?.[1]) cleaned = codeBlockMatch[1].trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }
  cleaned = cleaned.replace(/,\s*([\]}])/g, '$1');
  const parsed = JSON.parse(cleaned) as Partial<SlidePresentationData>;
  if (!parsed.slides || !Array.isArray(parsed.slides) || parsed.slides.length === 0) {
    throw new Error('Dữ liệu slide AI trả về chưa đúng định dạng JSON. Vui lòng thử lại.');
  }
  return {
    lessonTitle: parsed.lessonTitle || 'Bài giảng điện tử',
    subject: parsed.subject || 'Môn học',
    grade: parsed.grade || 'Khối lớp',
    slides: parsed.slides,
  };
}

export function parseReportCommentsJson(rawText: string): BatchReportComment[] {
  let cleaned = rawText.trim();
  const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch?.[1]) cleaned = codeBlockMatch[1].trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }
  cleaned = cleaned.replace(/,\s*([\]}])/g, '$1');
  const parsed = JSON.parse(cleaned) as { comments?: BatchReportComment[] };
  if (!Array.isArray(parsed.comments)) {
    throw new Error('Không thể đọc danh sách nhận xét JSON từ AI. Vui lòng thử lại.');
  }
  return parsed.comments;
}

export function parseExamIntoSections(resultText: string, formData: ExamFormData): ExamResult {
  const cleanText = (text: string) =>
    text.replace(/<br\s*\/?>/gi, '\n').replace(/^---+\s*$/gm, '').trim();

  let examPart = '';
  let answerKeyPart = '';
  let gradingGuidePart = '';
  let matrixPart = '';
  let specPart = '';

  const headerPatterns = [
    {
      key: 'exam',
      regex:
        /(?:#{1,3}\s*|\*{0,2}\s*)(?:PHẦN\s*1\s*[:.]\s*ĐỀ\s*KIỂM\s*TRA|PART\s*1\s*[:.]\s*EXAM\s*PAPER|ĐỀ\s*KIỂM\s*TRA|TAB\s*1\s*–\s*ĐỀ\s*KIỂM\s*TRA)/i,
    },
    {
      key: 'answerKey',
      regex:
        /(?:#{1,3}\s*|\*{0,2}\s*)(?:PHẦN\s*2\s*[:.]\s*ĐÁP\s*ÁN|PART\s*2\s*[:.]\s*ANSWER\s*KEY|BẢNG\s*ĐÁP\s*ÁN|ĐÁP\s*ÁN\s*CHI\s*TIẾT|TAB\s*2\s*–\s*ĐÁP\s*ÁN)/i,
    },
    {
      key: 'gradingGuide',
      regex:
        /(?:#{1,3}\s*|\*{0,2}\s*)(?:PHẦN\s*3\s*[:.]\s*HƯỚNG\s*DẪN\s*CHẤM|PART\s*3\s*[:.]\s*GRADING\s*GUIDE|BIỂU\s*ĐIỂM|HƯỚNG\s*DẪN\s*CHẤM\s*CHI\s*TIẾT|TAB\s*3\s*–\s*HƯỚNG\s*DẪN\s*CHẤM)/i,
    },
    {
      key: 'matrix',
      regex:
        /(?:#{1,3}\s*|\*{0,2}\s*)(?:PHẦN\s*4\s*[:.]\s*MA\s*TRẬN\s*ĐỀ|PART\s*4\s*[:.]\s*EXAM\s*MATRIX|MA\s*TRẬN\s*ĐỀ\s*KIỂM\s*TRA|TAB\s*4\s*–\s*MA\s*TRẬN)/i,
    },
    {
      key: 'specification',
      regex:
        /(?:#{1,3}\s*|\*{0,2}\s*)(?:PHẦN\s*5\s*[:.]\s*BẢN\s*ĐẶC\s*TẢ|PART\s*5\s*[:.]\s*TEST\s*SPECIFICATION|BẢN\s*ĐẶC\s*TẢ\s*CHI\s*TIẾT|TAB\s*5\s*–\s*BẢN\s*ĐẶC\s*TẢ)/i,
    },
  ];

  const matches: Array<{ key: string; index: number; matchLength: number }> = [];
  for (const p of headerPatterns) {
    const match = resultText.match(p.regex);
    if (match && match.index !== undefined) {
      matches.push({ key: p.key, index: match.index, matchLength: match[0].length });
    }
  }

  if (matches.length >= 3) {
    matches.sort((a, b) => a.index - b.index);
    const sections: Record<string, string> = {};
    for (let i = 0; i < matches.length; i++) {
      const cur = matches[i];
      const start = cur.index + cur.matchLength;
      const end = i + 1 < matches.length ? matches[i + 1].index : resultText.length;
      sections[cur.key] = cleanText(resultText.slice(start, end));
    }
    examPart = sections.exam || '';
    answerKeyPart = sections.answerKey || '';
    gradingGuidePart = sections.gradingGuide || sections.answerKey || '';
    matrixPart = sections.matrix || '';
    specPart = sections.specification || '';
  } else {
    const oldMatrix = resultText.match(/(?:PHẦN 1|PART 1)[^\n]*?(?:MA TRẬN|MATRIX)([\s\S]*?)(?=(?:PHẦN 2|PART 2)|$)/i);
    const oldSpec = resultText.match(/(?:PHẦN 2|PART 2)[^\n]*?(?:ĐẶC TẢ|SPECIFICATION)([\s\S]*?)(?=(?:PHẦN 3|PART 3)|$)/i);
    const oldExam = resultText.match(/(?:PHẦN 3|PART 3)[^\n]*?(?:ĐỀ KIỂM TRA|EXAM PAPER)([\s\S]*?)(?=(?:PHẦN 4|PART 4)|$)/i);
    const oldKey = resultText.match(/(?:PHẦN 4|PART 4)[^\n]*?(?:HƯỚNG DẪN CHẤM|ANSWER KEY|ĐÁP ÁN)([\s\S]*)$/i);

    if (oldExam || oldKey || oldMatrix) {
      matrixPart = oldMatrix ? cleanText(oldMatrix[1]) : '';
      specPart = oldSpec ? cleanText(oldSpec[1]) : '';
      examPart = oldExam ? cleanText(oldExam[1]) : cleanText(resultText);
      answerKeyPart = oldKey ? cleanText(oldKey[1]) : '';
      gradingGuidePart = answerKeyPart;
    } else {
      examPart = cleanText(resultText);
    }
  }

  const parsedQuestions = extractQuestionsFromExam(examPart || resultText, answerKeyPart, formData);
  const qualityReport = runQualityCheck(formData, parsedQuestions, formData.totalScore || 10);

  return {
    matrix: matrixPart || 'Nội dung Ma trận nằm chung trong văn bản đề kiểm tra.',
    specification: specPart || 'Nội dung Bản đặc tả nằm chung trong văn bản đề kiểm tra.',
    exam: examPart || cleanText(resultText),
    answerKey: answerKeyPart || 'Xem đáp án trong nội dung đề kiểm tra.',
    gradingGuide: gradingGuidePart || answerKeyPart || 'Xem hướng dẫn chấm trong tab Đáp án.',
    questions: parsedQuestions,
    qualityReport,
  };
}

export interface ScoreRow {
  name: string;
  score: number;
}

export function computeScoreDistributionStats(rows: ScoreRow[]) {
  const valid = rows.filter((r) => Number.isFinite(r.score) && r.score >= 0 && r.score <= 10);
  const total = valid.length;
  if (total === 0) {
    return {
      total: 0,
      avg: 0,
      median: 0,
      max: 0,
      min: 0,
      stdDev: 0,
      excellent: 0,
      excellentPct: 0,
      good: 0,
      goodPct: 0,
      average: 0,
      averagePct: 0,
      weak: 0,
      weakPct: 0,
      weakStudents: [] as ScoreRow[],
      strongStudents: [] as ScoreRow[],
      histogram: [0, 0, 0, 0, 0],
    };
  }

  const scores = valid.map((r) => r.score).sort((a, b) => a - b);
  const sum = scores.reduce((a, b) => a + b, 0);
  const avg = Number((sum / total).toFixed(2));
  const mid = Math.floor(total / 2);
  const median = Number((total % 2 === 0 ? (scores[mid - 1] + scores[mid]) / 2 : scores[mid]).toFixed(2));
  const variance = scores.reduce((acc, s) => acc + (s - avg) ** 2, 0) / total;
  const stdDev = Number(Math.sqrt(variance).toFixed(2));

  const excellent = valid.filter((r) => r.score >= 8.0).length;
  const good = valid.filter((r) => r.score >= 6.5 && r.score < 8.0).length;
  const average = valid.filter((r) => r.score >= 5.0 && r.score < 6.5).length;
  const weak = valid.filter((r) => r.score < 5.0).length;

  const pct = (n: number) => Number(((n / total) * 100).toFixed(1));
  const histogram = [
    valid.filter((r) => r.score < 3.5).length,
    valid.filter((r) => r.score >= 3.5 && r.score < 5.0).length,
    valid.filter((r) => r.score >= 5.0 && r.score < 6.5).length,
    valid.filter((r) => r.score >= 6.5 && r.score < 8.0).length,
    valid.filter((r) => r.score >= 8.0).length,
  ];

  return {
    total,
    avg,
    median,
    max: scores[total - 1],
    min: scores[0],
    stdDev,
    excellent,
    excellentPct: pct(excellent),
    good,
    goodPct: pct(good),
    average,
    averagePct: pct(average),
    weak,
    weakPct: pct(weak),
    weakStudents: valid.filter((r) => r.score < 5.0),
    strongStudents: valid.filter((r) => r.score >= 8.5),
    histogram,
  };
}
