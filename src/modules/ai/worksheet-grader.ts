export interface WorksheetQuestionDef {
  id: string;
  type: string;
  prompt: string;
  points: number;
  options?: string[];
  correctAnswer?: string | string[];
}

export function gradeWorksheetAnswers(
  questions: WorksheetQuestionDef[],
  answers: Record<string, string | string[]>
) {
  let autoScore = 0;
  let maxScore = 0;
  const details: Array<{ questionId: string; correct: boolean | null; earned: number; max: number }> = [];

  for (const q of questions) {
    maxScore += q.points;
    if (q.type === 'ESSAY' || q.correctAnswer === undefined) {
      details.push({ questionId: q.id, correct: null, earned: 0, max: q.points });
      continue;
    }

    const submitted = answers[q.id];
    let isCorrect = false;
    if (Array.isArray(q.correctAnswer)) {
      const expected = [...q.correctAnswer].map((s) => s.trim().toLowerCase()).sort();
      const actual = (Array.isArray(submitted) ? submitted : [submitted || ''])
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .sort();
      isCorrect = expected.length === actual.length && expected.every((v, i) => v === actual[i]);
    } else {
      const expected = String(q.correctAnswer).trim().toLowerCase();
      const actual = String(Array.isArray(submitted) ? submitted[0] ?? '' : submitted ?? '').trim().toLowerCase();
      isCorrect = expected !== '' && actual === expected;
    }

    const earned = isCorrect ? q.points : 0;
    autoScore += earned;
    details.push({ questionId: q.id, correct: isCorrect, earned, max: q.points });
  }

  return {
    autoScore: Math.round(autoScore * 100) / 100,
    maxScore: Math.round(maxScore * 100) / 100,
    details,
  };
}
