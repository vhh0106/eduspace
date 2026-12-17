export interface ParsedQuestion {
  index: number;
  stem: string;
  options: Array<{ label: string; text: string; isCorrect: boolean }>;
}

export interface ShuffledExamVariant {
  examCode: string;
  questions: Array<{
    number: number;
    stem: string;
    options: Array<{ label: string; text: string }>;
    correctLabel: string;
  }>;
  answerKey: Record<number, string>;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Parse Vietnamese MCQ bank text into structured questions.
 * Format:
 * Câu 1: Nội dung câu hỏi?
 * *A. Đáp án đúng (đánh dấu * trước chữ cái đúng)
 * B. Đáp án sai
 */
export function parseQuestionBank(rawText: string): ParsedQuestion[] {
  const blocks = rawText
    .replace(/\r\n/g, '\n')
    .split(/\n(?=(?:Câu|Bài|Question)\s*\d+\s*[:.)])/i)
    .map((b) => b.trim())
    .filter(Boolean);

  const questions: ParsedQuestion[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const lines = blocks[i].split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;

    const stemLine = lines[0].replace(/^(?:Câu|Bài|Question)\s*\d+\s*[:.)]\s*/i, '').trim();
    const stemParts = [stemLine];
    const options: ParsedQuestion['options'] = [];

    for (let j = 1; j < lines.length; j++) {
      const optMatch = lines[j].match(/^(\*?)([A-F])\s*[.)]\s*(.+)$/i);
      if (optMatch) {
        options.push({
          label: optMatch[2].toUpperCase(),
          text: optMatch[3].trim(),
          isCorrect: optMatch[1] === '*',
        });
      } else if (options.length === 0) {
        stemParts.push(lines[j]);
      }
    }

    if (stemParts.join(' ').trim()) {
      // If no option was marked with *, default first option as correct for safety
      if (options.length > 0 && !options.some((o) => o.isCorrect)) {
        options[0].isCorrect = true;
      }
      questions.push({
        index: i + 1,
        stem: stemParts.join('\n'),
        options,
      });
    }
  }

  return questions;
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function shuffleArray<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateExamVariants(params: {
  questions: ParsedQuestion[];
  variantCount: number;
  startCode?: number;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
}): ShuffledExamVariant[] {
  const {
    questions,
    variantCount,
    startCode = 101,
    shuffleQuestions = true,
    shuffleOptions = true,
  } = params;

  const variants: ShuffledExamVariant[] = [];

  for (let v = 0; v < variantCount; v++) {
    const codeNum = startCode + v;
    const rand = seededRandom(codeNum * 7919 + questions.length * 31);
    const orderedQs = shuffleQuestions ? shuffleArray(questions, rand) : [...questions];
    const answerKey: Record<number, string> = {};

    const formattedQs = orderedQs.map((q, idx) => {
      const orderedOpts = shuffleOptions ? shuffleArray(q.options, rand) : [...q.options];
      let correctLabel = 'A';
      const mappedOpts = orderedOpts.map((opt, oi) => {
        const lbl = OPTION_LABELS[oi] || String(oi + 1);
        if (opt.isCorrect) correctLabel = lbl;
        return { label: lbl, text: opt.text };
      });
      const qNum = idx + 1;
      answerKey[qNum] = correctLabel;
      return {
        number: qNum,
        stem: q.stem,
        options: mappedOpts,
        correctLabel,
      };
    });

    variants.push({
      examCode: String(codeNum),
      questions: formattedQs,
      answerKey,
    });
  }

  return variants;
}

/**
 * Normalize Vietnamese administrative/educational text:
 * - collapse extra spaces
 * - fix spaces before punctuation
 * - normalize line breaks
 */
export function normalizeVietnameseDocument(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) =>
      line
        .replace(/\t+/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .replace(/\s+([,.;:!?])/g, '$1')
        .replace(/([,.;:!?])([^\s\d.,;:!?)\]}])/g, '$1 $2')
        .trim()
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Mail merge template substitution: replaces {{key}} with row values.
 */
export function renderMailMerge(
  template: string,
  records: Array<Record<string, string>>
): string[] {
  return records.map((rec) =>
    template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key: string) => rec[key] ?? '')
  );
}

/**
 * Compute Vietnamese Circular 22 weighted average & academic rating.
 */
export function calculateGradebookRow(row: {
  fullName: string;
  tx1?: number;
  tx2?: number;
  gk?: number;
  ck?: number;
}) {
  const txScores = [row.tx1, row.tx2].filter((n): n is number => typeof n === 'number' && !Number.isNaN(n));
  let totalWeight = txScores.length;
  let weightedSum = txScores.reduce((s, n) => s + n, 0);

  if (typeof row.gk === 'number' && !Number.isNaN(row.gk)) {
    weightedSum += row.gk * 2;
    totalWeight += 2;
  }
  if (typeof row.ck === 'number' && !Number.isNaN(row.ck)) {
    weightedSum += row.ck * 3;
    totalWeight += 3;
  }

  const average = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) / 100 : 0;
  const rating =
    average >= 8.0
      ? 'Tốt'
      : average >= 6.5
      ? 'Khá'
      : average >= 5.0
      ? 'Đạt'
      : 'Chưa đạt';

  return { ...row, average, rating };
}
