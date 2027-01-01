export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://snapflix.cv"
).replace(/\/$/, "");

export const SITE_NAME = "SnapFlix";

export const SITE_DESCRIPTION =
  "Discover trending movies, TV shows, anime, ratings, cast, trailers, and where to watch on SnapFlix.";

export const DEFAULT_OG_IMAGE = `${SITE_URL}/snapflix.png`;

export const NOINDEX_ROBOTS = {
  index: false,
  follow: true,
  googleBot: {
    index: false,
    follow: true,
  },
} as const;

export function slugify(input?: string | null): string {
  if (!input) return "";
  return input
    .toString()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Accepts both numeric IDs ("550") and slugged IDs ("550-fight-club").
 */
export function parseIdFromSlug(raw: string): number | null {
  const match = raw?.trim().match(/^(\d+)/);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function moviePath(id: number | string, title?: string | null): string {
  const slug = slugify(title);
  return slug ? `/movie/${id}-${slug}` : `/movie/${id}`;
}

export function tvPath(id: number | string, name?: string | null): string {
  const slug = slugify(name);
  return slug ? `/tv/${id}-${slug}` : `/tv/${id}`;
}

export function personPath(id: number | string, name?: string | null): string {
  const slug = slugify(name);
  return slug ? `/person/${id}-${slug}` : `/person/${id}`;
}

export function absoluteUrl(path = "/"): string {
  if (!path) return SITE_URL;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function truncateDescription(text?: string | null, maxLength = 155): string {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (!clean) return SITE_DESCRIPTION;
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export function tmdbImageUrl(
  path?: string | null,
  size: "w342" | "w500" | "w780" | "w1280" | "original" = "w1280",
): string | undefined {
  if (!path) return undefined;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

export function toIsoDuration(minutes?: number | null): string | undefined {
  if (!minutes || !Number.isFinite(minutes) || minutes <= 0) return undefined;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return `PT${hrs > 0 ? `${hrs}H` : ""}${mins > 0 ? `${mins}M` : ""}`;
}

export function toIsoDateTime(input?: string | null): string | undefined {
  if (!input || typeof input !== "string") return undefined;
  const trimmed = input.trim();
  if (!trimmed) return undefined;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00Z` : trimmed;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
