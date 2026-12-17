import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CERTIFICATE_ELEMENTS,
  DESIGN_18_PRODUCTS,
  DESIGN_8_PAGE_SIZES,
} from '@/modules/design/presets';
import { db } from '@/lib/db';

describe('Phase 6 — Education Design Studio & Digital Resource Library', () => {
  it('supports all 18 educational design product kinds and 8 page sizes', () => {
    expect(DESIGN_18_PRODUCTS).toHaveLength(18);
    expect(Object.keys(DESIGN_8_PAGE_SIZES)).toHaveLength(8);
    expect(DEFAULT_CERTIFICATE_ELEMENTS.length).toBeGreaterThanOrEqual(4);
  });

  it('persists and cleans up DesignProject in PostgreSQL', async () => {
    const teacher = await db.user.findUniqueOrThrow({ where: { email: 'teacher@eduspace.local' } });
    const created = await db.designProject.create({
      data: {
        authorId: teacher.id,
        title: 'Test Certificate Design',
        productKind: 'Giấy khen',
        pageSize: 'A4',
        elementsJson: DEFAULT_CERTIFICATE_ELEMENTS as unknown as object[],
      },
    });
    expect(created.id).toBeTruthy();
    await db.designProject.delete({ where: { id: created.id } });
  });
});
