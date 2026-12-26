'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/client';

type Tab = 'overview' | 'users' | 'playback' | 'issues';

function fmtUptime(sec: number) {
  if (!sec) return '0s';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec % 60}s`;
  return `${sec}s`;
}

function fmtTime(ts: number | string | null) {
  if (!ts) return '—';
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function fmtDateTime(ts: number | string | null) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString([], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const glassCard =
  'transform-gpu rounded-2xl bg-[#11131d]/75 backdrop-blur-md border border-white/[0.09] shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]';

const glassIconBtn =
  'inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.12] text-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-white/[0.12] hover:text-white active:scale-95 transition';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [usersData, setUsersData] = useState<any>({ users: [], error: null });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyUser, setBusyUser] = useState<string | null>(null);

  const loadAll = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const [ovRes, uRes] = await Promise.all([
        fetch('/api/admin/overview', { cache: 'no-store' }),
        fetch('/api/admin/users', { cache: 'no-store' }),
      ]);
      if (ovRes.ok) setOverview(await ovRes.json());
      if (uRes.ok) setUsersData(await uRes.json());
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
      if (manual) setTimeout(() => setRefreshing(false), 350);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const id = setInterval(() => loadAll(false), 8000);
    return () => clearInterval(id);
  }, [loadAll]);

  const handleUserAction = async (userId: string, action: 'ban' | 'unban' | 'delete') => {
    if (action === 'delete' && !confirm('Delete this user permanently?')) return;
    setBusyUser(userId);
    try {
      await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action }),
      });
      await loadAll();
    } finally {
      setBusyUser(null);
    }
  };

  const gw = overview?.gateway || {};
  const web = overview?.web || {};
  const engines = overview?.engines || [];
  const playbacks = overview?.recentPlaybacks || [];
  const errors = overview?.recentErrors || [];
  const errorRate = gw.totalRequests > 0 ? Math.round((gw.errorCount / gw.totalRequests) * 100) : 0;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#07080d] text-white selection:bg-[#E50914]/40">
      {/* Ambient Glassmorphism Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-[#E50914]/15 blur-[130px]" />
        <div className="absolute top-1/3 -right-32 h-[28rem] w-[28rem] rounded-full bg-indigo-600/12 blur-[140px]" />
        <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-rose-500/10 blur-[130px]" />
      </div>

      {/* Floating Glass Header */}
      <div className="sticky top-3 z-30 mx-auto max-w-7xl px-4 sm:px-8">
        <header className="rounded-2xl border border-white/[0.1] bg-white/[0.05] backdrop-blur-2xl px-4 sm:px-6 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.1)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="flex items-center">
              <img src="/icon.png" alt="SnapFlix" className="h-7 w-7 rounded-lg object-contain" />
            </Link>
            <span className="rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-md px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-white/75">
              Console
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadAll(true)}
              title="Refresh"
              aria-label="Refresh"
              className={glassIconBtn}
            >
              <svg
                className={`h-4 w-4 ${refreshing ? 'animate-spin text-[#E50914]' : ''}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
            </button>
            <button
              onClick={async () => {
                try {
                  const supabase = createClient();
                  await supabase.auth.signOut();
                } catch {}
                window.location.href = '/';
              }}
              title="Logout & Back to App"
              aria-label="Logout & Back to App"
              className={glassIconBtn}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </button>
          </div>
        </header>
      </div>

      <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8 py-6 space-y-6">
        {/* Glass Pill Tabs (no scrollbar) */}
        <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/[0.08] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          {(
            [
              ['overview', 'Overview'],
              ['users', `Users · ${usersData.users?.length || 0}`],
              ['playback', `Playback · ${playbacks.length}`],
              ['issues', `Issues · ${errors.length}`],
            ] as Array<[Tab, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`whitespace-nowrap rounded-xl px-4 py-1.5 text-xs sm:text-sm font-medium transition ${
                tab === key
                  ? 'bg-[#E50914]/90 text-white shadow-[0_4px_16px_rgba(229,9,20,0.35),inset_0_1px_0_rgba(255,255,255,0.25)]'
                  : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading && !overview ? (
          <div className="flex h-56 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E50914] border-t-transparent" />
          </div>
        ) : (
          <>
            {tab === 'overview' && (
              <div className="space-y-5">
                {/* KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className={`${glassCard} p-4 sm:p-5`}>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-white/45">Active Users</p>
                    <p className="mt-1.5 text-2xl sm:text-3xl font-bold tabular-nums">{web.activeUsersCount ?? 0}</p>
                    <p className="mt-1 text-xs text-white/45">Today: {web.todayUsersCount ?? 0}</p>
                  </div>
                  <div className={`${glassCard} p-4 sm:p-5`}>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-white/45">Requests</p>
                    <p className="mt-1.5 text-2xl sm:text-3xl font-bold tabular-nums">{gw.totalRequests ?? 0}</p>
                    <p className="mt-1 text-xs text-white/45">Errors: {gw.errorCount ?? 0}</p>
                  </div>
                  <div className={`${glassCard} p-4 sm:p-5`}>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-white/45">Error Rate</p>
                    <p className="mt-1.5 text-2xl sm:text-3xl font-bold tabular-nums">{errorRate}%</p>
                    <p className="mt-1 text-xs text-white/45">RAM: {gw.memoryMb ?? 0} MB</p>
                  </div>
                  <div className={`${glassCard} p-4 sm:p-5`}>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-white/45">Supabase Users</p>
                    <p className="mt-1.5 text-2xl sm:text-3xl font-bold tabular-nums">{usersData.users?.length ?? 0}</p>
                    <p className="mt-1 text-xs text-white/45">Registered</p>
                  </div>
                </div>

                {/* Web & Gateway */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className={`${glassCard} p-4 sm:p-5 flex items-center justify-between`}>
                    <div>
                      <p className="text-sm font-semibold">SnapFlix Web</p>
                      <p className="text-xs text-white/50">Uptime {fmtUptime(web.uptimeSec || 0)}</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Online
                    </span>
                  </div>
                  <div className={`${glassCard} p-4 sm:p-5 flex items-center justify-between`}>
                    <div>
                      <p className="text-sm font-semibold">SnapFlix Gateway</p>
                      <p className="text-xs text-white/50">
                        Uptime {fmtUptime(gw.uptimeSec || 0)} &bull; {gw.memoryMb || 0} MB
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold border ${
                        gw.online
                          ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-400/25 text-rose-300'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${gw.online ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
                      {gw.online ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>

                {/* Engines */}
                <div className={`${glassCard} p-4 sm:p-5 space-y-3`}>
                  <h2 className="text-xs font-semibold uppercase tracking-widest text-white/55">Engines</h2>
                  {engines.length === 0 ? (
                    <p className="text-xs text-white/45">Gateway offline or no engine telemetry yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {engines.map((eng: any) => (
                        <div
                          key={eng.id}
                          className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5 flex items-center justify-between hover:bg-white/[0.06] transition"
                        >
                          <div>
                            <p className="text-sm font-semibold">{eng.name}</p>
                            <p className="text-[11px] text-white/45">
                              {eng.id} &bull; P{eng.priority} &bull; {eng.avgLatencyMs}ms
                            </p>
                          </div>
                          <div className="text-right tabular-nums">
                            <span className="text-xs font-bold text-emerald-300">{eng.successRate}%</span>
                            <p className="text-[11px] text-white/40">{eng.requests} reqs</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Daily Retention & Engagement */}
                <div className={`${glassCard} p-4 sm:p-5 space-y-3`}>
                  <h2 className="text-xs font-semibold uppercase tracking-widest text-white/55">
                    Daily Retention &amp; Engagement
                  </h2>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                      <p className="text-[11px] text-white/45">Avg Time / User</p>
                      <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums">
                        {fmtUptime(web.retention?.avgSessionSec || 0)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                      <p className="text-[11px] text-white/45">Total Time Today</p>
                      <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums">
                        {web.retention?.totalTimeMinutes ?? 0}m
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                      <p className="text-[11px] text-white/45">Engaged (&gt;1m)</p>
                      <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums">
                        {web.retention?.engagedUsers ?? 0}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Page Traffic & Active Users */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className={`${glassCard} p-4 sm:p-5 space-y-3`}>
                    <h2 className="text-xs font-semibold uppercase tracking-widest text-white/55">Page Traffic</h2>
                    {(web.topPages || []).length === 0 ? (
                      <p className="text-xs text-white/45">No page hits recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {web.topPages.map((p: any) => (
                          <div key={p.path} className="flex items-center justify-between text-xs border-b border-white/[0.06] pb-2">
                            <span className="font-mono text-white/80 truncate max-w-[75%]">{p.path}</span>
                            <span className="font-semibold text-[#E50914] tabular-nums">{p.hits}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={`${glassCard} p-4 sm:p-5 space-y-3`}>
                    <h2 className="text-xs font-semibold uppercase tracking-widest text-white/55">
                      Active Users (Signed-in IDs)
                    </h2>
                    {(web.activeUsers || []).length === 0 ? (
                      <p className="text-xs text-white/45">No active users in the last 5 minutes.</p>
                    ) : (
                      <div className="space-y-2">
                        {web.activeUsers.map((u: any) => (
                          <div key={u.sessionId} className="flex items-center justify-between text-xs border-b border-white/[0.06] pb-2">
                            <div className="truncate max-w-[70%]">
                              <span className="font-semibold text-white">
                                {u.userId ? `ID: ${u.userId}` : 'Guest'}
                              </span>
                              <span className="ml-2 text-white/45 font-mono">{u.path}</span>
                            </div>
                            <span className="text-white/45 tabular-nums">{fmtTime(u.lastSeenAt)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'users' && (
              <div className={`${glassCard} p-4 sm:p-5 space-y-3`}>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-white/55">Supabase Users</h2>
                {usersData.error && <p className="text-xs text-amber-300">{usersData.error}</p>}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-white/45 uppercase">
                      <tr>
                        <th className="py-2.5 pr-3">User ID</th>
                        <th className="py-2.5 pr-3">Email</th>
                        <th className="py-2.5 pr-3">Last Active</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {(usersData.users || []).map((u: any) => {
                        const isBanned = Boolean(u.bannedUntil && new Date(u.bannedUntil) > new Date());
                        return (
                          <tr key={u.id} className="hover:bg-white/[0.02]">
                            <td className="py-2.5 pr-3 font-mono text-white/75">{u.id}</td>
                            <td className="py-2.5 pr-3">{u.email || '—'}</td>
                            <td className="py-2.5 pr-3 text-white/55 tabular-nums">{fmtDateTime(u.lastActiveAt)}</td>
                            <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                              <button
                                disabled={busyUser === u.id}
                                onClick={() => handleUserAction(u.id, isBanned ? 'unban' : 'ban')}
                                className="rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[11px] hover:bg-white/10 transition"
                              >
                                {isBanned ? 'Unban' : 'Ban'}
                              </button>
                              <button
                                disabled={busyUser === u.id}
                                onClick={() => handleUserAction(u.id, 'delete')}
                                className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/20 transition"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'playback' && (
              <div className={`${glassCard} p-4 sm:p-5 space-y-3`}>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-white/55">Live Playback Feed</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-white/45 uppercase">
                      <tr>
                        <th className="py-2.5 pr-3">Title</th>
                        <th className="py-2.5 pr-3">Type</th>
                        <th className="py-2.5 pr-3">Engine</th>
                        <th className="py-2.5 pr-3">Latency</th>
                        <th className="py-2.5 pr-3">Status</th>
                        <th className="py-2.5">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {playbacks.map((p: any, i: number) => (
                        <tr key={i} className="hover:bg-white/[0.02]">
                          <td className="py-2.5 pr-3 font-medium">
                            {p.title}
                            {p.season ? ` (S${p.season}E${p.episode})` : ''}
                          </td>
                          <td className="py-2.5 pr-3 uppercase text-white/55">{p.type}</td>
                          <td className="py-2.5 pr-3 font-mono text-white/80">{p.winningEngine || '—'}</td>
                          <td className="py-2.5 pr-3 text-white/55 tabular-nums">{p.latencyMs}ms</td>
                          <td className="py-2.5 pr-3">
                            <span className={p.success ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                              {p.success ? 'OK' : 'FAIL'}
                            </span>
                          </td>
                          <td className="py-2.5 text-white/45 tabular-nums">{fmtTime(p.timestamp)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'issues' && (
              <div className={`${glassCard} p-4 sm:p-5 space-y-3`}>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-white/55">Recent Issues & Errors</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-white/45 uppercase">
                      <tr>
                        <th className="py-2.5 pr-3">Engine</th>
                        <th className="py-2.5 pr-3">Title</th>
                        <th className="py-2.5 pr-3">Error</th>
                        <th className="py-2.5">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {errors.map((e: any, i: number) => (
                        <tr key={i} className="hover:bg-white/[0.02]">
                          <td className="py-2.5 pr-3 font-mono text-[#E50914]">{e.engine}</td>
                          <td className="py-2.5 pr-3">{e.title}</td>
                          <td className="py-2.5 pr-3 text-rose-300">{e.error}</td>
                          <td className="py-2.5 text-white/45 tabular-nums">{fmtTime(e.timestamp)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
