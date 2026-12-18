import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { PlanTier, RoleCode } from '@prisma/client';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { resolveDefaultDashboard } from '@/lib/auth/rbac';
import { sendTransactionalEmail } from '@/lib/adapters';

export async function GET(req: NextRequest) {
  const appUrl = (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).replace(/\/$/, '');
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/login?oauth_error=google_not_configured`);
  }

  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const expectedState = req.cookies.get('eduspace_oauth_state')?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${appUrl}/login?oauth_error=invalid_state`);
  }

  try {
    const redirectUri = `${appUrl}/api/v1/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${appUrl}/login?oauth_error=token_exchange_failed`);
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return NextResponse.redirect(`${appUrl}/login?oauth_error=missing_access_token`);
    }

    const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!userRes.ok) {
      return NextResponse.redirect(`${appUrl}/login?oauth_error=userinfo_failed`);
    }

    const profile = (await userRes.json()) as {
      sub: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profile.email || !profile.email_verified) {
      return NextResponse.redirect(`${appUrl}/login?oauth_error=email_not_verified`);
    }

    const normalizedEmail = profile.email.toLowerCase();
    let user = await db.user.findUnique({
      where: { email: normalizedEmail },
      include: { userRoles: { include: { role: true } } },
    });

    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      const teacherRole = await db.role.findUniqueOrThrow({ where: { code: RoleCode.TEACHER } });
      const freePlan = await db.plan.findUnique({ where: { tier: PlanTier.FREE } });

      user = await db.user.create({
        data: {
          email: normalizedEmail,
          fullName: profile.name || normalizedEmail.split('@')[0],
          avatarUrl: profile.picture || null,
          passwordHash: hashPassword(randomBytes(24).toString('hex')),
          emailVerifiedAt: new Date(),
          profile: { create: {} },
          userRoles: { create: { roleId: teacherRole.id } },
          creditWallet: {
            create: {
              balance: freePlan?.aiCreditsMonth ?? 20,
              transactions: {
                create: {
                  type: 'GRANT',
                  amount: freePlan?.aiCreditsMonth ?? 20,
                  balanceAfter: freePlan?.aiCreditsMonth ?? 20,
                  reason: 'AI Credit khởi tạo gói Miễn phí (Google OAuth)',
                  idempotencyKey: `welcome-credit-${normalizedEmail}`,
                },
              },
            },
          },
          ...(freePlan ? { subscriptions: { create: { planId: freePlan.id, status: 'ACTIVE' } } } : {}),
        },
        include: { userRoles: { include: { role: true } } },
      });
    } else if (!user.emailVerifiedAt || (!user.avatarUrl && profile.picture)) {
      await db.user.update({
        where: { id: user.id },
        data: {
          emailVerifiedAt: user.emailVerifiedAt || new Date(),
          avatarUrl: user.avatarUrl || profile.picture || null,
          lastLoginAt: new Date(),
        },
      });
    }

    const ip = req.headers.get('x-forwarded-for') ?? 'oauth';
    await createSession(user.id, ip, req.headers.get('user-agent'));

    if (isNewUser) {
      await sendTransactionalEmail({
        to: user.email,
        subject: 'Chào mừng bạn đến với EduSpace (vhhedu.tech)!',
        html: `<h2>Xin chào ${user.fullName},</h2><p>Tài khoản EduSpace của bạn đã được kích hoạt thành công qua Google với 20 AI Credit miễn phí.</p><p>Truy cập ngay: <a href="${appUrl}/dashboard">${appUrl}/dashboard</a></p>`,
      }).catch(() => {});
    }

    const roles = user.userRoles.map((ur) => ur.role.code);
    const redirectTo = resolveDefaultDashboard(roles);

    const response = NextResponse.redirect(`${appUrl}${redirectTo}`);
    response.cookies.delete('eduspace_oauth_state');
    return response;
  } catch (err) {
    console.error('[Google OAuth Callback Error]', err);
    return NextResponse.redirect(`${appUrl}/login?oauth_error=server_error`);
  }
}
