import { NextResponse } from "next/server";
import { adminStore } from "@/lib/adminTelemetry";
import { requireAdminUser, isAdminEmail } from "@/lib/adminAuth";

const GATEWAY_URL =
  process.env.SNAPFLIX_GATEWAY_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://api.snapflix.indevs.in";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const now = Date.now();
  const fiveMinAgo = now - 5 * 60 * 1000;
  const thirtyMinAgo = now - 30 * 60 * 1000;

  const allSessions = Array.from(adminStore.sessions.values()).filter(
    (s) => !s.path.startsWith("/admin") && !isAdminEmail(s.email)
  );
  const activeUsers = allSessions.filter((s) => s.lastSeenAt >= fiveMinAgo);

  const pageCounts = new Map<string, number>();
  for (const ev of adminStore.pageHitEvents || []) {
    if (ev.timestamp >= thirtyMinAgo && !ev.label.startsWith("/admin")) {
      pageCounts.set(ev.label, (pageCounts.get(ev.label) || 0) + 1);
    }
  }
  const topPages = Array.from(pageCounts.entries())
    .map(([path, hits]) => ({ path, hits }))
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 15);

  const totalDurationSec = allSessions.reduce(
    (acc, s) => acc + Math.max(0, Math.round((s.lastSeenAt - (s.firstSeenAt || s.lastSeenAt)) / 1000)),
    0
  );
  const avgSessionSec = allSessions.length > 0 ? Math.round(totalDurationSec / allSessions.length) : 0;
  const engagedUsers = allSessions.filter((s) => s.lastSeenAt - (s.firstSeenAt || s.lastSeenAt) >= 60_000).length;

  let gatewayData: any = null;
  try {
    const adminToken = process.env.ADMIN_TOKEN || process.env.GATEWAY_ADMIN_TOKEN;
    const res = await fetch(`${GATEWAY_URL.replace(/\/$/, "")}/api/admin/stats`, {
      headers: adminToken ? { "x-admin-token": adminToken } : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      gatewayData = await res.json();
    }
  } catch {
    gatewayData = null;
  }

  return NextResponse.json({
    ok: true,
    web: {
      online: true,
      uptimeSec: Math.floor((now - adminStore.startedAt) / 1000),
      activeUsersCount: activeUsers.length,
      todayUsersCount: allSessions.length,
      activeUsers: activeUsers.map((u) => ({
        sessionId: u.sessionId,
        userId: u.userId,
        email: u.email || null,
        path: u.label || u.path,
        lastSeenAt: u.lastSeenAt,
      })),
      topPages,
      retention: {
        avgSessionSec,
        totalTimeMinutes: Math.round(totalDurationSec / 60),
        engagedUsers,
      },
      webPlaybacks: (adminStore.playbacks || []).filter((p) => p.timestamp >= thirtyMinAgo),
    },
    gateway: gatewayData?.gateway || { online: false, uptimeSec: 0, memoryMb: 0, totalRequests: 0, errorCount: 0 },
    engines: gatewayData?.engines || [],
    recentPlaybacks: (gatewayData?.recentPlaybacks || []).filter((p: any) => p.timestamp >= thirtyMinAgo),
    recentErrors: (gatewayData?.recentErrors || []).filter((e: any) => e.timestamp >= thirtyMinAgo),
  });
}
