import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import Footer from "@/components/ui/layout/Footer";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  moviePath,
  tmdbImageUrl,
  tvPath,
} from "@/lib/seo";
import { GENRE_HUBS, MOVIE_HUBS, TV_HUBS } from "@/lib/seo-hubs";

export interface HubMediaItem {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
}

interface HubGridProps {
  mediaType: "movie" | "tv";
  h1: string;
  intro: string;
  canonicalPath: string;
  breadcrumbParent: { name: string; url: string };
  items: HubMediaItem[];
  activeSlug: string;
}

export default function HubGrid({
  mediaType,
  h1,
  intro,
  canonicalPath,
  breadcrumbParent,
  items,
  activeSlug,
}: HubGridProps) {
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: h1,
    description: intro,
    url: absoluteUrl(canonicalPath),
    hasPart: items.slice(0, 20).map((item) => {
      const label =
        mediaType === "tv"
          ? item.name || item.original_name || `Series #${item.id}`
          : item.title || item.original_title || `Movie #${item.id}`;
      const href = mediaType === "tv" ? tvPath(item.id, label) : moviePath(item.id, label);
      return {
        "@type": mediaType === "tv" ? "TVSeries" : "Movie",
        name: label,
        url: absoluteUrl(href),
      };
    }),
  };

  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    breadcrumbParent,
    { name: h1, url: canonicalPath },
  ]);

  const categoryLinks = mediaType === "tv" ? TV_HUBS : MOVIE_HUBS;

  return (
    <div className="flex min-h-screen flex-col justify-between">
      <JsonLd data={[collectionJsonLd, breadcrumbs]} />

      <div className="mx-auto w-full max-w-7xl px-4 pt-[calc(env(safe-area-inset-top)+5.5rem)] pb-12 sm:px-8 md:px-12">
        <header className="mb-8 space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs text-white/50">
            <Link href="/" className="transition hover:text-white">
              Home
            </Link>
            <span className="mx-2">/</span>
            <Link href={breadcrumbParent.url} className="transition hover:text-white">
              {breadcrumbParent.name}
            </Link>
            <span className="mx-2">/</span>
            <span className="text-white/80">{h1}</span>
          </nav>

          <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">{h1}</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-white/65 md:text-base">{intro}</p>

          <div className="flex flex-wrap gap-2 pt-2">
            {categoryLinks.map((hub) => {
              const active = hub.slug === activeSlug;
              return (
                <Link
                  key={hub.path}
                  href={hub.path}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-[#E50914] bg-[#E50914] text-white"
                      : "border-white/15 bg-white/[0.04] text-white/75 hover:border-white/30 hover:text-white"
                  }`}
                >
                  {hub.h1}
                </Link>
              );
            })}
          </div>
        </header>

        {items.length === 0 ? (
          <p className="rounded-2xl border border-white/10 bg-[#141418] px-6 py-12 text-center text-sm text-white/65">
            Titles are temporarily unavailable. Please try again shortly.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {items.map((item) => {
              const label =
                mediaType === "tv"
                  ? item.name || item.original_name || `Series #${item.id}`
                  : item.title || item.original_title || `Movie #${item.id}`;
              const rawDate = mediaType === "tv" ? item.first_air_date : item.release_date;
              const year = rawDate ? new Date(rawDate).getFullYear() : null;
              const href = mediaType === "tv" ? tvPath(item.id, label) : moviePath(item.id, label);
              const posterUrl = tmdbImageUrl(item.poster_path, "w342");

              return (
                <Link
                  key={item.id}
                  href={href}
                  className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#141418] transition hover:border-[#E50914]/70"
                >
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-black/50">
                    {posterUrl ? (
                      <img
                        src={posterUrl}
                        alt={`${label}${year ? ` (${year})` : ""} poster`}
                        loading="lazy"
                        className="size-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid size-full place-items-center p-3 text-center text-xs text-white/40">
                        {label}
                      </div>
                    )}
                    {typeof item.vote_average === "number" && item.vote_average > 0 ? (
                      <span className="absolute top-2 right-2 rounded-full bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-[#f5c451] backdrop-blur-sm">
                        ★ {item.vote_average.toFixed(1)}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-1 p-3">
                    <h2 className="line-clamp-2 text-sm font-semibold text-white transition group-hover:text-[#E50914]">
                      {label}
                    </h2>
                    {year ? <span className="text-xs text-white/45">{year}</span> : null}
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        <section aria-label="Browse by genre" className="mt-12 border-t border-white/10 pt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white/75">
            Browse Movies by Genre
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {GENRE_HUBS.map((genre) => {
              const active = genre.slug === activeSlug;
              return (
                <Link
                  key={genre.path}
                  href={genre.path}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-[#E50914] bg-[#E50914] text-white"
                      : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {genre.h1.replace(" Movies", "")}
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
}
