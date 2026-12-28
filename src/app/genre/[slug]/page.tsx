import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tmdbFetchList } from "@/api/tmdb-server";
import HubGrid, { type HubMediaItem } from "@/components/seo/HubGrid";
import { SITE_NAME, absoluteUrl } from "@/lib/seo";
import { GENRE_HUBS, getGenreHub } from "@/lib/seo-hubs";

export const revalidate = 3600;

export function generateStaticParams() {
  return GENRE_HUBS.map((g) => ({ slug: g.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const genre = getGenreHub(slug);
  if (!genre) return { title: "Genre" };

  return {
    title: genre.title,
    description: genre.description,
    alternates: { canonical: absoluteUrl(genre.path) },
    openGraph: {
      title: `${genre.title} | ${SITE_NAME}`,
      description: genre.description,
      url: absoluteUrl(genre.path),
    },
  };
}

export default async function GenreHubPage({ params }: PageProps) {
  const { slug } = await params;
  const genre = getGenreHub(slug);
  if (!genre) notFound();

  const [page1, page2] = await Promise.all([
    tmdbFetchList<HubMediaItem>(
      "/discover/movie",
      { with_genres: genre.movieGenreId, sort_by: "popularity.desc", page: 1 },
      3600,
    ),
    tmdbFetchList<HubMediaItem>(
      "/discover/movie",
      { with_genres: genre.movieGenreId, sort_by: "popularity.desc", page: 2 },
      3600,
    ),
  ]);

  const seen = new Set<number>();
  const items: HubMediaItem[] = [];
  for (const res of [page1, page2]) {
    if (!("data" in res) || !Array.isArray(res.data?.results)) continue;
    for (const item of res.data.results) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }
  }

  return (
    <HubGrid
      mediaType="movie"
      h1={genre.h1}
      intro={genre.intro}
      canonicalPath={genre.path}
      breadcrumbParent={{ name: "Movies", url: "/discover" }}
      items={items}
      activeSlug={genre.slug}
    />
  );
}
