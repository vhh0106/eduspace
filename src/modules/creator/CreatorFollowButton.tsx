'use client';

import React, { useState } from 'react';
import { UserCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/primitives';

export function CreatorFollowButton({
  slug,
  initialFollowing,
  initialCount,
  isLoggedIn,
}: {
  slug: string;
  initialFollowing: boolean;
  initialCount: number;
  isLoggedIn: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!isLoggedIn) {
      window.location.href = '/login';
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/creators/${slug}/follow`, { method: 'POST' });
      const json = await res.json();
      if (res.ok && json.data) {
        setFollowing(json.data.following);
        setCount(json.data.followersCount);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant={following ? 'outline' : 'primary'} loading={busy} onClick={toggle}>
      {following ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
      {following ? 'Đang theo dõi' : 'Theo dõi tác giả'} ({count})
    </Button>
  );
}
