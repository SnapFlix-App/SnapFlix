import type { Metadata } from "next";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { getMovieDetails } from "@/actions/catalog";
import JsonLd from "@/components/seo/JsonLd";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  absoluteUrl,
  buildBreadcrumbJsonLd,
  moviePath,
  parseIdFromSlug,
  personPath,
  tmdbImageUrl,
  toIsoDateTime,
  toIsoDuration,
  truncateDescription,
} from "@/lib/seo";
import MovieDetailClient from "./MovieDetailClient";

const loadMovie = cache(async (id: number) => getMovieDetails(id));

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id: rawId } = await params;
  const id = parseIdFromSlug(rawId);
  if (!id) return { title: "Movie Not Found" };

  const result = await loadMovie(id);
  if (!("data" in result) || !result.data) {
    return {
      title: `Movie #${id}`,
      alternates: { canonical: absoluteUrl(`/movie/${id}`) },
    };
  }

  const movie = result.data;
  const title = movie.title || movie.original_title || `Movie #${id}`;
  const year = movie.release_date ? new Date(movie.release_date).getFullYear() : undefined;
  const genres = Array.isArray(movie.genres)
    ? movie.genres
        .slice(0, 3)
        .map((g: { name?: string }) => g.name)
        .filter(Boolean)
        .join(", ")
    : "";
  const rating =
    typeof movie.vote_average === "number" && movie.vote_average > 0
      ? `${movie.vote_average.toFixed(1)}/10`
      : "";
  const metaTitle = year
    ? `${title} (${year}) — Cast, Rating, Trailer & Info`
    : `${title} — Cast, Rating, Trailer & Info`;
  const prefix = [genres, rating, year ? String(year) : ""].filter(Boolean).join(" • ");
  const description = truncateDescription(
    prefix ? `${prefix}. ${movie.overview || ""}` : movie.overview,
    155,
  );
  const canonical = absoluteUrl(moviePath(id, title));
  const ogImage =
    tmdbImageUrl(movie.backdrop_path, "w1280") ||
    tmdbImageUrl(movie.poster_path, "w780") ||
    DEFAULT_OG_IMAGE;

  return {
    title: metaTitle,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "video.movie",
      url: canonical,
      siteName: SITE_NAME,
      title: `${metaTitle} | ${SITE_NAME}`,
      description,
      images: [
        {
          url: ogImage,
          width: 1280,
          height: 720,
          alt: `${title}${year ? ` (${year})` : ""} backdrop`,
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

export default async function MovieDetailPage({ params }: PageProps) {
  const { id: rawId } = await params;
  const id = parseIdFromSlug(rawId);
  if (!id) notFound();

  const result = await loadMovie(id);
  if ("error" in result && result.error === "not-found") notFound();

  const movie = "data" in result ? result.data : undefined;
  const canonicalPath = movie ? moviePath(id, movie.title || movie.original_title) : null;
  if (canonicalPath && rawId !== canonicalPath.replace(/^\/movie\//, "")) {
    permanentRedirect(canonicalPath);
  }

  const structuredData = movie
    ? buildMovieJsonLd(id, movie)
    : null;

  return (
    <>
      {structuredData ? <JsonLd data={structuredData} /> : null}
      <MovieDetailClient id={id} initialData={movie} />
    </>
  );
}

function buildMovieJsonLd(id: number, movie: any) {
  const title = movie.title || movie.original_title || `Movie #${id}`;
  const url = absoluteUrl(moviePath(id, title));
  const image =
    tmdbImageUrl(movie.poster_path, "w780") ||
    tmdbImageUrl(movie.backdrop_path, "w1280") ||
    DEFAULT_OG_IMAGE;

  const trailer = Array.isArray(movie.videos?.results)
    ? movie.videos.results.find(
        (v: any) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"),
      )
    : null;

  const directors = Array.isArray(movie.credits?.crew)
    ? movie.credits.crew
        .filter((c: any) => c.job === "Director")
        .slice(0, 3)
        .map((d: any) => ({
          "@type": "Person",
          name: d.name,
          url: absoluteUrl(personPath(d.id, d.name)),
        }))
    : [];

  const actors = Array.isArray(movie.credits?.cast)
    ? movie.credits.cast.slice(0, 10).map((a: any) => ({
        "@type": "Person",
        name: a.name,
        url: absoluteUrl(personPath(a.id, a.name)),
      }))
    : [];

  const trailerUploadDate = toIsoDateTime(trailer?.published_at) || toIsoDateTime(movie.release_date);

  const movieSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Movie",
    name: title,
    url,
    description: truncateDescription(movie.overview, 300),
    image,
    ...(movie.release_date ? { datePublished: movie.release_date } : {}),
    ...(toIsoDuration(movie.runtime) ? { duration: toIsoDuration(movie.runtime) } : {}),
    ...(Array.isArray(movie.genres) && movie.genres.length > 0
      ? { genre: movie.genres.map((g: any) => g.name).filter(Boolean) }
      : {}),
    ...(directors.length > 0 ? { director: directors } : {}),
    ...(actors.length > 0 ? { actor: actors } : {}),
    ...(typeof movie.vote_average === "number" &&
    movie.vote_average > 0 &&
    typeof movie.vote_count === "number" &&
    movie.vote_count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(movie.vote_average.toFixed(1)),
            bestRating: 10,
            worstRating: 1,
            ratingCount: movie.vote_count,
          },
        }
      : {}),
    ...(trailer?.key
      ? {
          trailer: {
            "@type": "VideoObject",
            name: trailer.name || `${title} Trailer`,
            description: truncateDescription(movie.overview, 160),
            thumbnailUrl: `https://i.ytimg.com/vi/${trailer.key}/hqdefault.jpg`,
            embedUrl: `https://www.youtube-nocookie.com/embed/${trailer.key}`,
            ...(trailerUploadDate ? { uploadDate: trailerUploadDate } : {}),
          },
        }
      : {}),
  };

  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Movies", url: "/discover" },
    { name: title, url: moviePath(id, title) },
  ]);

  return [movieSchema, breadcrumbs];
}
