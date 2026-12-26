import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { adminStore } from "@/lib/adminTelemetry";
import { requireAdminUser, isAdminEmail } from "@/lib/adminAuth";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const supabase = getAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY not configured", users: [] },
      { status: 200 }
    );
  }
  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 100 });
  if (error) {
    return NextResponse.json({ ok: false, error: error.message, users: [] }, { status: 500 });
  }
  const lastSeenByUser = new Map<string, number>();
  for (const s of adminStore.sessions.values()) {
    if (s.userId) {
      const prev = lastSeenByUser.get(s.userId) || 0;
      if (s.lastSeenAt > prev) lastSeenByUser.set(s.userId, s.lastSeenAt);
    }
  }
  const users = (data?.users || [])
    .filter((u) => !isAdminEmail(u.email))
    .map((u) => ({
    id: u.id,
    email: u.email || null,
    createdAt: u.created_at,
    lastActiveAt: lastSeenByUser.get(u.id) || u.last_sign_in_at || null,
    bannedUntil: (u as any).banned_until || null,
  }));
  return NextResponse.json({ ok: true, users });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const supabase = getAdminClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: "SUPABASE_SERVICE_ROLE_KEY not configured" }, { status: 400 });
  }
  const body = await req.json().catch(() => ({}));
  const { action, userId } = body as { action?: string; userId?: string };
  if (!userId || !action) {
    return NextResponse.json({ ok: false, error: "Missing userId or action" }, { status: 400 });
  }

  if (action === "ban") {
    const { error } = await supabase.auth.admin.updateUserById(userId, { ban_duration: "876000h" });
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  if (action === "unban") {
    const { error } = await supabase.auth.admin.updateUserById(userId, { ban_duration: "none" });
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  if (action === "delete") {
    const { error } = await supabase.auth.admin.deleteUser(userId);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}
