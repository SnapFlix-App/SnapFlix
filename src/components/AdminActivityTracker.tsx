'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';

export default function AdminActivityTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname?.startsWith('/admin')) return;
    let sessionId = '';
    try {
      sessionId = localStorage.getItem('sf_admin_sid') || '';
      if (!sessionId) {
        sessionId = Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem('sf_admin_sid', sessionId);
      }
    } catch {
      sessionId = 'anon';
    }

    const ping = async () => {
      let userId: string | null = null;
      let email: string | null = null;
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        userId = data?.user?.id || null;
        email = data?.user?.email || null;
      } catch {
        // ignore auth errors
      }

      const pageTitle =
        document.querySelector('h1')?.textContent?.trim() ||
        document.title ||
        '';

      fetch('/api/admin/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, path: pathname || '/', userId, email, pageTitle }),
      }).catch(() => {});
    };

    const timer = setTimeout(ping, 600);
    const id = setInterval(ping, 60_000);
    return () => {
      clearTimeout(timer);
      clearInterval(id);
    };
  }, [pathname]);

  return null;
}
