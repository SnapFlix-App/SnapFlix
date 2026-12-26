import fs from "fs";

const PERSIST_PATH = "/tmp/snapflix-web-telemetry.json";

export interface ActiveSession {
  sessionId: string;
  userId: string | null;
  email?: string | null;
  path: string;
  label?: string;
  firstSeenAt: number;
  lastSeenAt: number;
}

export interface WebPlaybackEvent {
  title: string;
  tmdbId?: string;
  type: string;
  season?: number;
  episode?: number;
  engine?: string;
  userId: string | null;
  timestamp: number;
}

const g = globalThis as unknown as {
  __snapflixAdminStore?: {
    startedAt: number;
    sessions: Map<string, ActiveSession>;
    pageHitEvents: Array<{ label: string; timestamp: number }>;
    playbacks: WebPlaybackEvent[];
  };
};

if (!g.__snapflixAdminStore) {
  let loaded: any = null;
  try {
    if (fs.existsSync(PERSIST_PATH)) {
      loaded = JSON.parse(fs.readFileSync(PERSIST_PATH, "utf8"));
    }
  } catch {}
  g.__snapflixAdminStore = {
    startedAt: Date.now(),
    sessions: new Map(Array.isArray(loaded?.sessions) ? loaded.sessions : []),
    pageHitEvents: Array.isArray(loaded?.pageHitEvents) ? loaded.pageHitEvents : [],
    playbacks: Array.isArray(loaded?.playbacks) ? loaded.playbacks : [],
  };
}

let lastSavedAt = 0;
function persistStore() {
  const now = Date.now();
  if (now - lastSavedAt < 5000) return;
  lastSavedAt = now;
  try {
    const s = g.__snapflixAdminStore!;
    fs.writeFileSync(
      PERSIST_PATH,
      JSON.stringify({
        sessions: Array.from(s.sessions.entries()),
        pageHitEvents: s.pageHitEvents,
        playbacks: s.playbacks,
      })
    );
  } catch {}
}

export const adminStore = g.__snapflixAdminStore;

const tmdbTitleCache = new Map<string, string>();

export async function resolveTmdbTitle(mediaType: string, id: string): Promise<string | null> {
  const key = `${mediaType}:${id}`;
  if (tmdbTitleCache.has(key)) return tmdbTitleCache.get(key) || null;
  const apiKey =
    process.env.NEXT_PUBLIC_TMDB_ACCESS_TOKEN ||
    process.env.TMDB_ACCESS_TOKEN ||
    process.env.TMDB_API_KEY ||
    process.env.NEXT_PUBLIC_TMDB_API_KEY;
  try {
    const isBearer = apiKey && apiKey.length > 40;
    const url = apiKey
      ? isBearer
        ? `https://api.themoviedb.org/3/${mediaType}/${id}`
        : `https://api.themoviedb.org/3/${mediaType}/${id}?api_key=${apiKey}`
      : `https://db.wecollege.net/3/${mediaType}/${id}`;
    const res = await fetch(url, {
      headers: isBearer ? { Authorization: `Bearer ${apiKey}` } : undefined,
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const title = data?.title || data?.name || null;
    if (title) tmdbTitleCache.set(key, title);
    return title;
  } catch {
    return null;
  }
}

export function formatPathLabel(path: string, rawTitle?: string | null): string {
  const cleaned = (rawTitle || "")
    .replace(/\s*\|\s*SnapFlix.*$/i, "")
    .replace(/^Watch\s+/i, "")
    .trim();
  const cleanTitle = /^snapflix$/i.test(cleaned) ? "" : cleaned;

  const watchTv = path.match(/^\/watch\/tv\/([^/]+)\/(\d+)\/(\d+)/i);
  if (watchTv) {
    const t = cleanTitle || `TV #${watchTv[1]}`;
    return `Watching ${t} (S${watchTv[2]} E${watchTv[3]})`;
  }
  const watchAnime = path.match(/^\/watch\/anime\/([^/]+)\/(\d+)/i);
  if (watchAnime) {
    const t = cleanTitle || `Anime #${watchAnime[1]}`;
    return `Watching ${t} (E${watchAnime[2]})`;
  }
  const watchMovie = path.match(/^\/watch\/movie\/([^/]+)/i);
  if (watchMovie) {
    const t = cleanTitle || `Movie #${watchMovie[1]}`;
    return `Watching ${t}`;
  }
  const infoMatch = path.match(/^\/(?:movie|tv)\/([^/]+)/i);
  if (infoMatch) {
    return cleanTitle || `${path}`;
  }
  if (path === "/") return "Home";
  return path;
}

export function recordPageVisit(
  sessionId: string,
  path: string,
  userId: string | null,
  email?: string | null,
  pageTitle?: string | null
) {
  const now = Date.now();
  const cleanPath = path.split("?")[0] || "/";
  const label = formatPathLabel(cleanPath, pageTitle);
  const prev = adminStore.sessions.get(sessionId);
  const isSamePageHeartbeat = prev && prev.label === label && now - prev.lastSeenAt < 5 * 60 * 1000;

  adminStore.sessions.set(sessionId, {
    sessionId,
    userId,
    email: email || null,
    path: cleanPath,
    label,
    firstSeenAt: prev?.firstSeenAt || now,
    lastSeenAt: now,
  });
  if (!isSamePageHeartbeat) {
    adminStore.pageHitEvents.push({ label, timestamp: now });
  }

  // Prune pageHitEvents older than 30m and sessions older than 24h
  const thirtyMinAgo = now - 30 * 60 * 1000;
  adminStore.pageHitEvents = adminStore.pageHitEvents.filter((e) => e.timestamp >= thirtyMinAgo);
  for (const [k, v] of adminStore.sessions.entries()) {
    if (now - v.lastSeenAt > 24 * 60 * 60 * 1000) {
      adminStore.sessions.delete(k);
    }
  }
  persistStore();
}

export function recordWebPlayback(event: Omit<WebPlaybackEvent, "timestamp">) {
  adminStore.playbacks.unshift({ ...event, timestamp: Date.now() });
  if (adminStore.playbacks.length > 50) adminStore.playbacks.pop();
  persistStore();
}
