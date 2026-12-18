import { describe, expect, it } from 'vitest';
import { AI_25_TOOLS, getAiToolBySlug } from '@/modules/ai/tools-registry';
import { executeAiToolWithCredits } from '@/modules/ai/provider';
import { gradeWorksheetAnswers } from '@/modules/ai/worksheet-grader';
import { db } from '@/lib/db';

describe('Phase 5 — 25 AI Tools Registry & Worksheet Auto-Grader', () => {
  it('registers all 25 AI Teacher Tools cleanly', () => {
    expect(AI_25_TOOLS).toHaveLength(25);
    expect(getAiToolBySlug('lesson-plan')?.slug).toBe('lesson-plan');
    expect(getAiToolBySlug('parent-message')?.slug).toBe('parent-message');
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

describe('Phase 5 — 100% Free AI Execution (Credits Disabled)', () => {
  it('executes AI tool with zero credit deduction and saves AiGeneration cleanly', async () => {
    const teacher = await db.user.findUniqueOrThrow({ where: { email: 'teacher@eduspace.local' } });
    const before = await db.creditWallet.findUnique({ where: { userId: teacher.id } });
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

    expect(res.generation.creditsCharged).toBe(0);
    expect(res.generation.toolSlug).toBe('quiz');

    const after = await db.creditWallet.findUnique({ where: { userId: teacher.id } });
    expect(after?.balance).toBe(before?.balance);

    // Clean up test record
    await db.aiGeneration.delete({ where: { id: res.generation.id } });
  });
});
