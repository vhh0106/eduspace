import React from 'react';
import type { Metadata } from 'next';
import { LivePlayClient } from '@/modules/games/LivePlayClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Phòng thi đấu trực tuyến EduSpace',
  description: 'Tham gia trò chơi giáo dục trực tuyến bằng mã PIN 6 số.',
};

export default async function PlayPinPage({ params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params;
  return <LivePlayClient pin={pin} />;
}
