import React from 'react';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { LandingClient } from '@/modules/landing/LandingClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [
    user,
    sections,
    resources,
    games,
    steam,
    products,
    courses,
    testimonials,
    plans,
    usersCount,
    resourcesCount,
    gamesCount,
    coursesCount,
    classroomsCount,
    steamCount,
  ] = await Promise.all([
    getCurrentUser(),
    db.landingSection.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.resource.findMany({ where: { visibility: 'PUBLIC' }, orderBy: { createdAt: 'desc' }, take: 3 }),
    db.gameTemplate.findMany({ where: { isFeatured: true }, orderBy: { playCount: 'desc' }, take: 4 }),
    db.steamProject.findMany({ where: { isFeatured: true }, take: 3 }),
    db.product.findMany({ where: { isFeatured: true }, orderBy: { soldCount: 'desc' }, take: 4 }),
    db.course.findMany({ where: { isFeatured: true }, orderBy: { enrolledCount: 'desc' }, take: 2 }),
    db.testimonial.findMany({ where: { isVerified: true }, take: 3 }),
    db.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    db.user.count({ where: { deletedAt: null } }),
    db.resource.count({ where: { visibility: 'PUBLIC' } }),
    db.gameTemplate.count(),
    db.course.count(),
    db.classroom.count({ where: { isArchived: false } }),
    db.steamProject.count(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        user={user ? { fullName: user.fullName, email: user.email, roles: user.roles } : null}
      />
      <div className="flex-1">
        <LandingClient
          data={{
            sections,
            resources,
            games,
            steam,
            products,
            courses,
            testimonials,
            plans,
            stats: {
              usersCount,
              resourcesCount,
              gamesCount,
              coursesCount,
              classroomsCount,
              steamCount,
            },
          }}
        />
      </div>
      <SiteFooter />
    </div>
  );
}
