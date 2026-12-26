import { NextRequest, NextResponse } from "next/server";
import { recordPageVisit, recordWebPlayback, resolveTmdbTitle } from "@/lib/adminTelemetry";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const sessionId = String(body.sessionId || "anon-" + (req.headers.get("x-forwarded-for") || "local"));
    const userId = body.userId ? String(body.userId) : null;
    const email = body.email ? String(body.email) : null;
    const path = String(body.path || "/");
    let pageTitle = body.pageTitle ? String(body.pageTitle) : null;
    if (!pageTitle || /^snapflix$/i.test(pageTitle.trim())) {
      const m = path.match(/^\/(?:watch\/)?(movie|tv)\/(\d+)/i);
      if (m) {
        pageTitle = await resolveTmdbTitle(m[1].toLowerCase(), m[2]);
      }
    }

    if (body.kind === "playback") {
      recordWebPlayback({
        title: String(body.title || body.tmdbId || "Unknown"),
        tmdbId: body.tmdbId ? String(body.tmdbId) : undefined,
        type: String(body.type || "movie"),
        season: body.season ? Number(body.season) : undefined,
        episode: body.episode ? Number(body.episode) : undefined,
        engine: body.engine ? String(body.engine) : undefined,
        userId,
      });
    } else {
      recordPageVisit(sessionId, path, userId, email, pageTitle);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
