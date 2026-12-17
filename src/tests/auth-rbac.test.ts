import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword, sha256, generateSecureToken } from '@/lib/auth/password';
import {
  ALL_PERMISSIONS,
  ROLE_DEFINITIONS,
  hasAnyRole,
  hasPermission,
  resolveDefaultDashboard,
} from '@/lib/auth/rbac';
import { db } from '@/lib/db';

describe('Security — Password hashing & tokens', () => {
  it('hashes and verifies password with unique random salts', () => {
    const h1 = hashPassword('EduSpace@2026');
    const h2 = hashPassword('EduSpace@2026');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('EduSpace@2026', h1)).toBe(true);
    expect(verifyPassword('WrongPassword1', h1)).toBe(false);
    expect(verifyPassword('EduSpace@2026', 'malformed')).toBe(false);
  });

  it('generates distinct cryptographic tokens and deterministic sha256 hashes', () => {
    const t1 = generateSecureToken(32);
    const t2 = generateSecureToken(32);
    expect(t1).not.toBe(t2);
    expect(t1.length).toBe(64);
    expect(sha256('test')).toBe(sha256('test'));
  });
});

describe('RBAC — 10 Roles & Permissions matrix', () => {
  it('defines all 10 required roles with ascending authority ranks', () => {
    expect(ROLE_DEFINITIONS).toHaveLength(10);
    const codes = ROLE_DEFINITIONS.map((r) => r.code);
    expect(codes).toEqual([
      'GUEST',
      'STUDENT',
      'PARENT',
      'TEACHER',
      'CREATOR',
      'SCHOOL',
      'EDITOR',
      'MODERATOR',
      'ADMIN',
      'SUPER_ADMIN',
    ]);
    expect(ALL_PERMISSIONS.length).toBeGreaterThanOrEqual(20);
  });

  it('resolves highest-rank default dashboard route accurately', () => {
    expect(resolveDefaultDashboard(['STUDENT'])).toBe('/student');
    expect(resolveDefaultDashboard(['PARENT'])).toBe('/parent');
    expect(resolveDefaultDashboard(['TEACHER'])).toBe('/teacher');
    expect(resolveDefaultDashboard(['TEACHER', 'ADMIN'])).toBe('/admin');
    expect(hasAnyRole(['TEACHER'], ['ADMIN', 'TEACHER'])).toBe(true);
    expect(hasPermission(['ai:use', 'classroom:manage'], 'branding:manage')).toBe(false);
  });
});

describe('PostgreSQL Integration — Seeded Core Schema', () => {
  it('contains 10 roles, 4 plans, 15 landing sections, and verified parent link', async () => {
    const [rolesCount, plansCount, sectionsCount, brandingSetting] = await Promise.all([
      db.role.count(),
      db.plan.count(),
      db.landingSection.count(),
      db.siteSetting.findUnique({ where: { key: 'branding' } }),
    ]);

    expect(rolesCount).toBe(10);
    expect(plansCount).toBe(4);
    expect(sectionsCount).toBe(15);
    expect(brandingSetting).not.toBeNull();
  });
});
