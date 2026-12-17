import { describe, expect, it } from 'vitest';
import {
  BLOG_14_CATEGORIES,
  estimateReadingMinutes,
  extractTocHeadings,
  parseArticleBlocks,
  slugifyVietnamese,
} from '@/modules/blog/content';
import { db } from '@/lib/db';

describe('Blog CMS — Vietnamese slugify, TOC & Safe Block Parser', () => {
  it('generates clean SEO slugs from Vietnamese diacritics', () => {
    expect(slugifyVietnamese('Hướng dẫn soạn giáo án CV 5512 & Đề kiểm tra')).toBe(
      'huong-dan-soan-giao-an-cv-5512-de-kiem-tra'
    );
  });

  it('extracts auto-TOC H2/H3 headings with unique anchor IDs', () => {
    const md = '## 1. Giới thiệu\nNội dung\n### 1.1 Mục tiêu\n## 1. Giới thiệu';
    const toc = extractTocHeadings(md);
    expect(toc).toHaveLength(3);
    expect(toc[0]).toEqual({ id: '1-gioi-thieu', level: 2, text: '1. Giới thiệu' });
    expect(toc[1].level).toBe(3);
    expect(toc[2].id).toBe('1-gioi-thieu-1');
  });

  it('parses math, table, quote, and bullet blocks safely', () => {
    const md = [
      '## Công thức',
      '$$a^2 + b^2 = c^2$$',
      '| Cột A | Cột B |',
      '|---|---|',
      '| 1 | 2 |',
      '> Ghi chú quan trọng',
      '- Ý 1',
      '- Ý 2',
    ].join('\n');
    const blocks = parseArticleBlocks(md);
    expect(blocks.map((b) => b.type)).toEqual(['h2', 'math', 'table', 'quote', 'ul']);
    expect(estimateReadingMinutes(md)).toBeGreaterThanOrEqual(1);
  });
});

describe('Blog CMS — PostgreSQL Integration', () => {
  it('has all 14 Blog categories and published sample posts with version v1', async () => {
    const [catCount, publishedPosts, versionCount] = await Promise.all([
      db.category.count({ where: { scope: 'BLOG' } }),
      db.post.count({ where: { status: 'PUBLISHED' } }),
      db.postVersion.count(),
    ]);
    expect(BLOG_14_CATEGORIES).toHaveLength(14);
    expect(catCount).toBe(14);
    expect(publishedPosts).toBeGreaterThanOrEqual(3);
    expect(versionCount).toBeGreaterThanOrEqual(3);
  });
});
