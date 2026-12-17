import { describe, expect, it } from 'vitest';
import {
  calculateGradebookRow,
  generateExamVariants,
  normalizeVietnameseDocument,
  parseQuestionBank,
  renderMailMerge,
} from '@/modules/documents/exam-shuffler';
import { CLASSROOM_30_TOOLS } from '@/modules/classroom/tools-registry';

describe('Phase 4 — Exam Shuffler, Mail Merge, Gradebook & Normalizer', () => {
  it('parses Vietnamese MCQ bank and generates distinct shuffled variants with accurate answer keys', () => {
    const raw = `Câu 1: 1 + 1 = ?
*A. 2
B. 3
C. 4
D. 5

Câu 2: Thủ đô Việt Nam?
A. Đà Nẵng
*B. Hà Nội
C. Huế
D. Cần Thơ`;

    const parsed = parseQuestionBank(raw);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].options[0].isCorrect).toBe(true);
    expect(parsed[1].options[1].isCorrect).toBe(true);

    const variants = generateExamVariants({
      questions: parsed,
      variantCount: 4,
      startCode: 101,
      shuffleQuestions: true,
      shuffleOptions: true,
    });
    expect(variants).toHaveLength(4);
    expect(variants.map((v) => v.examCode)).toEqual(['101', '102', '103', '104']);
    for (const v of variants) {
      expect(v.questions).toHaveLength(2);
      expect(Object.keys(v.answerKey)).toHaveLength(2);
    }
  });

  it('normalizes Vietnamese punctuation spacing and renders Mail Merge templates', () => {
    const clean = normalizeVietnameseDocument('Xin chào   các bạn ,hôm nay  trời đẹp .');
    expect(clean).toBe('Xin chào các bạn, hôm nay trời đẹp.');

    const merged = renderMailMerge('Tặng em {{ho_ten}} lớp {{lop}}', [
      { ho_ten: 'An', lop: '7A1' },
      { ho_ten: 'Bình', lop: '7A2' },
    ]);
    expect(merged).toEqual(['Tặng em An lớp 7A1', 'Tặng em Bình lớp 7A2']);
  });

  it('computes Circular 22 weighted average and rating accurately', () => {
    const good = calculateGradebookRow({ fullName: 'HS A', tx1: 8, tx2: 9, gk: 8.5, ck: 9 });
    expect(good.average).toBe(8.71);
    expect(good.rating).toBe('Tốt');

    const pass = calculateGradebookRow({ fullName: 'HS B', tx1: 5, gk: 5, ck: 5.5 });
    expect(pass.rating).toBe('Đạt');
  });

  it('registers all 30 Classroom Tools', () => {
    expect(CLASSROOM_30_TOOLS).toHaveLength(30);
  });
});
