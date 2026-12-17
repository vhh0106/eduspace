import { describe, expect, it } from 'vitest';
import { AI_25_TOOLS, getAiToolBySlug } from '@/modules/ai/tools-registry';
import { executeAiToolWithCredits } from '@/modules/ai/provider';
import { gradeWorksheetAnswers } from '@/modules/ai/worksheet-grader';
import { db } from '@/lib/db';

describe('Phase 5 — 25 AI Tools Registry & Worksheet Auto-Grader', () => {
  it('registers all 25 AI Teacher Tools with positive credit costs', () => {
    expect(AI_25_TOOLS).toHaveLength(25);
    expect(getAiToolBySlug('lesson-plan')?.creditCost).toBe(2);
    expect(getAiToolBySlug('parent-message')?.creditCost).toBe(1);
  });

  it('auto-grades objective worksheet questions accurately and leaves essays ungraded', () => {
    const questions = [
      { id: 'q1', type: 'SINGLE_CHOICE', prompt: '2^3=?', points: 2, correctAnswer: '8' },
      { id: 'q2', type: 'FILL_BLANK', prompt: 'Capital?', points: 3, correctAnswer: 'Hà Nội' },
      { id: 'q3', type: 'ESSAY', prompt: 'Explain...', points: 5 },
    ];
    const graded = gradeWorksheetAnswers(questions, {
      q1: '8',
      q2: ' hà nội ',
      q3: 'Học sinh tự luận',
    });
    expect(graded.autoScore).toBe(5);
    expect(graded.maxScore).toBe(10);
    expect(graded.details[2].correct).toBeNull();
  });
});

describe('Phase 5 — Atomic AI Credit Deduction (PostgreSQL)', () => {
  it('deducts AI credits atomically, saves AiGeneration, and restores balance cleanly', async () => {
    const teacher = await db.user.findUniqueOrThrow({ where: { email: 'teacher@eduspace.local' } });
    const before = await db.creditWallet.findUniqueOrThrow({ where: { userId: teacher.id } });
    const tool = getAiToolBySlug('quiz')!;
    const key = `test-ai-${Date.now()}`;

    const res = await executeAiToolWithCredits({
      userId: teacher.id,
      tool,
      prompt: 'Tạo 3 câu trắc nghiệm Toán 7 về lũy thừa',
      subject: 'Toán học',
      gradeLevel: 'Lớp 7',
      idempotencyKey: key,
    });

    expect(res.remainingCredits).toBe(before.balance - tool.creditCost);
    expect(res.generation.toolSlug).toBe('quiz');

    // Clean up test record & restore credits
    await db.$transaction(async (tx) => {
      await tx.aiGeneration.delete({ where: { id: res.generation.id } });
      await tx.creditTransaction.deleteMany({ where: { idempotencyKey: key } });
      await tx.creditWallet.update({ where: { userId: teacher.id }, data: { balance: before.balance } });
    });
  });
});
