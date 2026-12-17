export interface TocHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

export const BLOG_14_CATEGORIES = [
  { slug: 'phuong-phap-giang-day', nameVi: 'Phương pháp giảng dạy', nameEn: 'Teaching Methods', sortOrder: 1 },
  { slug: 'ung-dung-ai-trong-giao-duc', nameVi: 'Ứng dụng AI trong giáo dục', nameEn: 'AI in Education', sortOrder: 2 },
  { slug: 'cong-nghe-giao-duc', nameVi: 'Công nghệ giáo dục', nameEn: 'EdTech', sortOrder: 3 },
  { slug: 'kinh-nghiem-giao-vien', nameVi: 'Kinh nghiệm giáo viên', nameEn: 'Teacher Stories', sortOrder: 4 },
  { slug: 'tieng-anh', nameVi: 'Tiếng Anh', nameEn: 'English', sortOrder: 5 },
  { slug: 'toan-hoc', nameVi: 'Toán học', nameEn: 'Mathematics', sortOrder: 6 },
  { slug: 'khoa-hoc', nameVi: 'Khoa học', nameEn: 'Science', sortOrder: 7 },
  { slug: 'giao-duc-mam-non', nameVi: 'Giáo dục mầm non', nameEn: 'Early Childhood', sortOrder: 8 },
  { slug: 'giao-duc-tieu-hoc', nameVi: 'Giáo dục tiểu học', nameEn: 'Primary Education', sortOrder: 9 },
  { slug: 'steam', nameVi: 'STEAM', nameEn: 'STEAM', sortOrder: 10 },
  { slug: 'ky-nang-song', nameVi: 'Kỹ năng sống', nameEn: 'Life Skills', sortOrder: 11 },
  { slug: 'tai-lieu-mien-phi', nameVi: 'Tài liệu miễn phí', nameEn: 'Free Resources', sortOrder: 12 },
  { slug: 'huong-dan-su-dung-cong-cu', nameVi: 'Hướng dẫn sử dụng công cụ', nameEn: 'Tool Guides', sortOrder: 13 },
  { slug: 'tin-tuc-giao-duc', nameVi: 'Tin tức giáo dục', nameEn: 'Education News', sortOrder: 14 },
] as const;

export function slugifyVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function estimateReadingMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export function extractTocHeadings(markdown: string): TocHeading[] {
  const lines = markdown.split(/\r?\n/);
  const headings: TocHeading[] = [];
  const used = new Map<string, number>();

  for (const raw of lines) {
    const match = raw.match(/^(#{2,3})\s+(.+)$/);
    if (!match) continue;
    const level = match[1].length as 2 | 3;
    const text = match[2].trim();
    const base = slugifyVietnamese(text) || 'muc';
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    const id = count === 0 ? base : `${base}-${count}`;
    headings.push({ id, level, text });
  }
  return headings;
}

export type ContentBlock =
  | { type: 'h2' | 'h3'; id: string; text: string }
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'quote'; text: string }
  | { type: 'math'; formula: string }
  | { type: 'image'; alt: string; url: string }
  | { type: 'video'; url: string }
  | { type: 'audio'; url: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

export function parseArticleBlocks(markdown: string): ContentBlock[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: ContentBlock[] = [];
  const used = new Map<string, number>();
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }

    // Heading H2 / H3
    const hMatch = line.match(/^(#{2,3})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length as 2 | 3;
      const text = hMatch[2].trim();
      const base = slugifyVietnamese(text) || 'muc';
      const count = used.get(base) ?? 0;
      used.set(base, count + 1);
      const id = count === 0 ? base : `${base}-${count}`;
      blocks.push({ type: level === 2 ? 'h2' : 'h3', id, text });
      i += 1;
      continue;
    }

    // Display Math block $$...$$
    const mathMatch = line.match(/^\$\$(.+)\$\$$/);
    if (mathMatch) {
      blocks.push({ type: 'math', formula: mathMatch[1].trim() });
      i += 1;
      continue;
    }

    // Image ![alt](url)
    const imgMatch = line.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)$/);
    if (imgMatch) {
      blocks.push({ type: 'image', alt: imgMatch[1] || 'Minh họa bài viết', url: imgMatch[2] });
      i += 1;
      continue;
    }

    // Video embed [video](url)
    const vidMatch = line.match(/^\[video\]\((https?:\/\/[^\s)]+)\)$/i);
    if (vidMatch) {
      blocks.push({ type: 'video', url: vidMatch[1] });
      i += 1;
      continue;
    }

    // Audio embed [audio](url)
    const audMatch = line.match(/^\[audio\]\((https?:\/\/[^\s)]+)\)$/i);
    if (audMatch) {
      blocks.push({ type: 'audio', url: audMatch[1] });
      i += 1;
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      blocks.push({ type: 'quote', text: line.slice(2).trim() });
      i += 1;
      continue;
    }

    // Markdown table
    if (line.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|---')) {
      const headers = line
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cols = lines[i]
          .trim()
          .split('|')
          .map((c) => c.trim())
          .filter(Boolean);
        if (cols.length > 0) rows.push(cols);
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Bullet list
    if (line.startsWith('- ') || line.startsWith('* ')) {
      const items: string[] = [];
      while (i < lines.length && (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))) {
        items.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    blocks.push({ type: 'p', text: line });
    i += 1;
  }

  return blocks;
}
