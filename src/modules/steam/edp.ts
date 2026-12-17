export const EDP_STEPS = [
  { key: 'ask', label: 'Hỏi', hint: 'Vấn đề cần giải quyết là gì? Ai gặp vấn đề này?' },
  { key: 'research', label: 'Tìm hiểu', hint: 'Kiến thức khoa học nào liên quan? Đã có giải pháp nào?' },
  { key: 'imagine', label: 'Tưởng tượng', hint: 'Liệt kê nhiều ý tưởng giải pháp khác nhau.' },
  { key: 'plan', label: 'Lập kế hoạch', hint: 'Vẽ bản thiết kế, chọn vật liệu và phân công.' },
  { key: 'create', label: 'Chế tạo', hint: 'Mô tả quá trình chế tạo mẫu thử.' },
  { key: 'test', label: 'Thử nghiệm', hint: 'Cách thử nghiệm và kết quả đo được.' },
  { key: 'improve', label: 'Cải tiến', hint: 'Em đã cải tiến điều gì sau khi thử nghiệm?' },
  { key: 'share', label: 'Chia sẻ', hint: 'Em muốn giới thiệu sản phẩm với mọi người thế nào?' },
] as const;

export type EdpKey = (typeof EDP_STEPS)[number]['key'];
export type EdpJournal = Partial<Record<EdpKey, string>>;

export function countCompletedEdpSteps(journal: EdpJournal): number {
  return EDP_STEPS.filter((s) => (journal[s.key] || '').trim().length >= 10).length;
}

export const STEAM_PILLARS: Record<string, { label: string; color: string }> = {
  S: { label: 'Science', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' },
  T: { label: 'Technology', color: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300' },
  E: { label: 'Engineering', color: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' },
  A: { label: 'Arts', color: 'bg-pink-100 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300' },
  M: { label: 'Mathematics', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300' },
};

/** Basic child-safety content filter for public gallery text (server-side). */
const BLOCKED_PATTERNS = [/\b\d{9,11}\b/, /@[a-z0-9.-]+\.[a-z]{2,}/i, /facebook\.com|zalo\.me|tiktok\.com/i];

export function containsPersonalInfo(text: string): boolean {
  return BLOCKED_PATTERNS.some((re) => re.test(text));
}
