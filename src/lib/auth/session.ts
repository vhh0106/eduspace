import { cookies } from 'next/headers';
import type { RoleCode } from '@prisma/client';
import { db } from '@/lib/db';
import { generateSecureToken, sha256 } from './password';

export const SESSION_COOKIE_NAME = 'eduspace_session';
const SESSION_TTL_DAYS = 14;

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  status: string;
  preferredLocale: string;
  preferredTheme: string;
  roles: RoleCode[];
  permissions: string[];
  creditBalance: number;
  planTier: string;
  planNameVi: string;
  storageUsedMb: number;
  storageLimitMb: number;
}

export async function createSession(userId: string, ipAddress?: string | null, userAgent?: string | null) {
  const rawToken = generateSecureToken(32);
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.session.create({
    data: {
      userId,
      tokenHash,
      ipAddress: ipAddress ?? null,
      userAgent: userAgent ?? null,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });

  return { expiresAt };
}

export async function destroyCurrentSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = sha256(rawToken);
    await db.session.deleteMany({ where: { tokenHash } });
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = sha256(rawToken);
  const session = await db.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          profile: true,
          creditWallet: true,
          subscriptions: {
            where: { status: 'ACTIVE' },
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: { plan: true },
          },
          userRoles: {
            include: {
              role: {
                include: {
                  rolePermissions: {
                    include: { permission: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date() || session.user.status !== 'ACTIVE' || session.user.deletedAt) {
    return null;
  }

  const roles = Array.from(new Set(session.user.userRoles.map((ur) => ur.role.code)));
  const permissions = Array.from(
    new Set(
      session.user.userRoles.flatMap((ur) =>
        ur.role.rolePermissions.map((rp) => rp.permission.code)
      )
    )
  );

  const activeSub = session.user.subscriptions[0];

  return {
    id: session.user.id,
    email: session.user.email,
    fullName: session.user.fullName,
    avatarUrl: session.user.avatarUrl,
    status: session.user.status,
    preferredLocale: session.user.preferredLocale,
    preferredTheme: session.user.preferredTheme,
    roles,
    permissions,
    creditBalance: session.user.creditWallet?.balance ?? 0,
    planTier: activeSub?.plan.tier ?? 'FREE',
    planNameVi: activeSub?.plan.nameVi ?? 'Miễn phí',
    storageUsedMb: session.user.profile?.storageUsedMb ?? 0,
    storageLimitMb: activeSub?.plan.storageLimitMb ?? 500,
  };
}
