import { NextRequest, NextResponse } from "next/server";

const MASTER_GATEWAY = (
  process.env.NEXT_PUBLIC_GATEWAY_URL || "https://api.snapflix.indevs.in"
).replace(/\/$/, "");

function normalizeLanguage(raw?: string | null): string {
  const cleaned = (raw || "")
    .replace(/\s*\[Original\]/gi, "")
    .trim();
  if (!cleaned) return "";
  const lower = cleaned.toLowerCase();
  if (lower === "original" || lower === "english" || lower === "en" || lower === "eng") {
    return "English";
  }
  if (lower === "hindi" || lower === "hin" || lower === "hi") return "Hindi";
  if (lower === "tamil" || lower === "tam" || lower === "ta") return "Tamil";
  if (lower === "telugu" || lower === "tel" || lower === "te") return "Telugu";
  if (lower === "malayalam" || lower === "mal" || lower === "ml") return "Malayalam";
  if (lower === "kannada" || lower === "kan" || lower === "kn") return "Kannada";
  if (lower === "bengali" || lower === "ben" || lower === "bn") return "Bengali";
  if (lower === "marathi" || lower === "mar" || lower === "mr") return "Marathi";
  if (lower === "punjabi" || lower === "pan" || lower === "pa") return "Punjabi";
  if (lower === "french" || lower === "fre" || lower === "fra" || lower === "fr") return "French";
  if (lower === "spanish" || lower === "spa" || lower === "es") return "Spanish";
  if (lower === "unknown" || lower === "und") return "";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function extractAudioLanguagesFromM3u8(m3u8: string): string[] {
  const lines = m3u8
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.toUpperCase().startsWith("#EXT-X-MEDIA:") &&
        l.toUpperCase().includes("TYPE=AUDIO"),
    );

  const found: string[] = [];
  for (const line of lines) {
    const nameMatch = line.match(/NAME="([^"]+)"/i);
    const langMatch = line.match(/LANGUAGE="([^"]+)"/i);
    const raw = nameMatch?.[1]?.trim() || langMatch?.[1]?.trim();
    if (!raw) continue;
    const norm = normalizeLanguage(raw);
    if (norm) found.push(norm);
  }
  return found;
}

function mergeAndOrderLanguages(rawList: string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const item of rawList) {
    const norm = normalizeLanguage(item);
    if (!norm) continue;
    const key = norm.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(norm);
    }
  }
  return unique.sort((a, b) => {
    const rank = (s: string) => {
      const l = s.toLowerCase();
      if (l === "hindi") return 0;
      if (l === "english") return 1;
      return 2;
    };
    return rank(a) - rank(b);
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tmdbId = searchParams.get("tmdbId");
  const type = searchParams.get("type") || "movie";

  if (!tmdbId) {
    return NextResponse.json({ success: false, languages: [] }, { status: 400 });
  }

  try {
    const gatewayToken = (process.env.SNAPFLIX_GATEWAY_TOKEN || "").trim();
    const authHeaders: Record<string, string> = {
      Accept: "application/json",
      Referer: "https://snapflix.indevs.in/",
      "X-SnapFlix-Client": "snapflix-web",
      ...(gatewayToken ? { Authorization: `Bearer ${gatewayToken}` } : {}),
    };

    const gwParams = new URLSearchParams({
      tmdbId,
      type,
      lang: "hindi",
    });
    if (type === "tv") {
      gwParams.set("season", searchParams.get("season") || "1");
      gwParams.set("episode", searchParams.get("episode") || "1");
    }

    const gwRes = await fetch(`${MASTER_GATEWAY}/api/v1/resolve?${gwParams.toString()}`, {
      headers: authHeaders,
      next: { revalidate: 3600 },
    });

    if (!gwRes.ok) {
      return NextResponse.json({ success: false, languages: [] }, { status: 200 });
    }

    const gwData = await gwRes.json();
    const allStreams: Array<{
      language?: string;
      link?: string;
      url?: string;
      type?: string;
      headers?: Record<string, string>;
    }> = [];

    if (Array.isArray(gwData?.engines)) {
      for (const eng of gwData.engines) {
        if (Array.isArray(eng?.streams)) {
          allStreams.push(...eng.streams);
        }
      }
    }
    if (allStreams.length === 0 && Array.isArray(gwData?.streams)) {
      allStreams.push(...gwData.streams);
    }

    if (allStreams.length === 0) {
      return NextResponse.json({ success: false, languages: [] }, { status: 200 });
    }

    const rawLanguages: string[] = [];
    for (const stream of allStreams) {
      const lang = (stream.language || "").trim();
      if (lang) {
        for (const part of lang.split(/[/,|&+]/)) {
          const p = part.trim();
          if (p) rawLanguages.push(p);
        }
      }
    }

    // Also inspect the first HLS .m3u8 master playlist for embedded audio tracks
    const hlsStream = allStreams.find((s) => {
      const u = (s.link || s.url || "").toLowerCase();
      return u.includes(".m3u8") || s.type === "hls" || s.type === "m3u8";
    });
    const hlsUrl = hlsStream?.link || hlsStream?.url;
    if (hlsUrl) {
      try {
        const m3u8Res = await fetch(hlsUrl, {
          headers: {
            ...(hlsStream?.headers || {}),
            Referer: "https://snapflix.indevs.in/",
          },
          signal: AbortSignal.timeout(4000),
        });
        if (m3u8Res.ok) {
          const m3u8Text = await m3u8Res.text();
          rawLanguages.push(...extractAudioLanguagesFromM3u8(m3u8Text));
        }
      } catch {
        // Gracefully ignore manifest fetch timeout/failure
      }
    }

    const languages = mergeAndOrderLanguages(rawLanguages);
    return NextResponse.json(
      { success: languages.length > 0, languages },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=3600, s-maxage=3600",
        },
      },
    );
  } catch (error) {
    console.error("[SnapFlix-Web API/Audio Error]:", error);
    return NextResponse.json({ success: false, languages: [] }, { status: 200 });
  }
}
