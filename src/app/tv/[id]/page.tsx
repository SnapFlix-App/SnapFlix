import type { Metadata } from "next";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { getTvDetails } from "@/actions/catalog";
import JsonLd from "@/components/seo/JsonLd";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  absoluteUrl,
  buildBreadcrumbJsonLd,
  parseIdFromSlug,
  personPath,
  tmdbImageUrl,
  truncateDescription,
  tvPath,
} from "@/lib/seo";
import TvDetailClient from "./TvDetailClient";

const loadTv = cache(async (id: number) => getTvDetails(id));

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id: rawId } = await params;
  const id = parseIdFromSlug(rawId);
  if (!id) return { title: "TV Show Not Found" };

  const result = await loadTv(id);
  if (!("data" in result) || !result.data) {
    return {
      title: `TV Show #${id}`,
      alternates: { canonical: absoluteUrl(`/tv/${id}`) },
    };
  }

  const tv = result.data;
  const name = tv.name || tv.original_name || `TV Show #${id}`;
  const year = tv.first_air_date ? new Date(tv.first_air_date).getFullYear() : undefined;
  const seasons = tv.number_of_seasons ? `${tv.number_of_seasons} Seasons` : "";
  const genres = Array.isArray(tv.genres)
    ? tv.genres
        .slice(0, 3)
        .map((g: { name?: string }) => g.name)
        .filter(Boolean)
        .join(", ")
    : "";
  const rating =
    typeof tv.vote_average === "number" && tv.vote_average > 0
      ? `${tv.vote_average.toFixed(1)}/10`
      : "";
  const metaTitle = year
    ? `${name} (${year}) — Seasons, Episodes, Cast & Rating`
    : `${name} — Seasons, Episodes, Cast & Rating`;
  const prefix = [seasons, genres, rating].filter(Boolean).join(" • ");
  const description = truncateDescription(
    prefix ? `${prefix}. ${tv.overview || ""}` : tv.overview,
    155,
  );
  const canonical = absoluteUrl(tvPath(id, name));
  const ogImage =
    tmdbImageUrl(tv.backdrop_path, "w1280") ||
    tmdbImageUrl(tv.poster_path, "w780") ||
    DEFAULT_OG_IMAGE;

  return {
    title: metaTitle,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "video.tv_show",
      url: canonical,
      siteName: SITE_NAME,
      title: `${metaTitle} | ${SITE_NAME}`,
      description,
      images: [
        {
          url: ogImage,
          width: 1280,
          height: 720,
          alt: `${name}${year ? ` (${year})` : ""} backdrop`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${metaTitle} | ${SITE_NAME}`,
      description,
      images: [ogImage],
    },
  };
}

export default async function TvDetailPage({ params }: PageProps) {
  const { id: rawId } = await params;
  const id = parseIdFromSlug(rawId);
  if (!id) notFound();

  const result = await loadTv(id);
  if ("error" in result && result.error === "not-found") notFound();

  const tv = "data" in result ? result.data : undefined;
  const canonicalPath = tv ? tvPath(id, tv.name || tv.original_name) : null;
  if (canonicalPath && rawId !== canonicalPath.replace(/^\/tv\//, "")) {
    permanentRedirect(canonicalPath);
  }

  const structuredData = tv ? buildTvJsonLd(id, tv) : null;

  return (
    <>
      {structuredData ? <JsonLd data={structuredData} /> : null}
      <TvDetailClient id={id} initialData={tv} />
    </>
  );
}

function buildTvJsonLd(id: number, tv: any) {
  const name = tv.name || tv.original_name || `TV Show #${id}`;
  const url = absoluteUrl(tvPath(id, name));
  const image =
    tmdbImageUrl(tv.poster_path, "w780") ||
    tmdbImageUrl(tv.backdrop_path, "w1280") ||
    DEFAULT_OG_IMAGE;

  const actors = Array.isArray(tv.credits?.cast)
    ? tv.credits.cast.slice(0, 10).map((a: any) => ({
        "@type": "Person",
        name: a.name,
        url: absoluteUrl(personPath(a.id, a.name)),
      }))
    : [];

  const tvSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "TVSeries",
    name,
    url,
    description: truncateDescription(tv.overview, 300),
    image,
    ...(tv.first_air_date ? { startDate: tv.first_air_date } : {}),
    ...(tv.number_of_seasons ? { numberOfSeasons: tv.number_of_seasons } : {}),
    ...(tv.number_of_episodes ? { numberOfEpisodes: tv.number_of_episodes } : {}),
    ...(Array.isArray(tv.genres) && tv.genres.length > 0
      ? { genre: tv.genres.map((g: any) => g.name).filter(Boolean) }
      : {}),
    ...(actors.length > 0 ? { actor: actors } : {}),
    ...(typeof tv.vote_average === "number" &&
    tv.vote_average > 0 &&
    typeof tv.vote_count === "number" &&
    tv.vote_count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(tv.vote_average.toFixed(1)),
            bestRating: 10,
            worstRating: 1,
            ratingCount: tv.vote_count,
          },
        }
      : {}),
  };

  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "TV Shows", url: "/discover?contentType=tv" },
    { name, url: tvPath(id, name) },
  ]);

  return [tvSchema, breadcrumbs];
}
