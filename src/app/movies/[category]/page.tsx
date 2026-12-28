import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tmdbFetchList } from "@/api/tmdb-server";
import HubGrid, { type HubMediaItem } from "@/components/seo/HubGrid";
import { SITE_NAME, absoluteUrl } from "@/lib/seo";
import { MOVIE_HUBS, getMovieHub } from "@/lib/seo-hubs";

export const revalidate = 3600;

export function generateStaticParams() {
  return MOVIE_HUBS.map((hub) => ({ category: hub.slug }));
}

interface PageProps {
  params: Promise<{ category: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  const hub = getMovieHub(category);
  if (!hub) return { title: "Movies" };

  return {
    title: hub.title,
    description: hub.description,
    alternates: { canonical: absoluteUrl(hub.path) },
    openGraph: {
      title: `${hub.title} | ${SITE_NAME}`,
      description: hub.description,
      url: absoluteUrl(hub.path),
    },
  };
}

export default async function MovieHubPage({ params }: PageProps) {
  const { category } = await params;
  const hub = getMovieHub(category);
  if (!hub) notFound();

  const [page1, page2] = await Promise.all([
    tmdbFetchList<HubMediaItem>(hub.tmdbPath, { page: 1 }, 3600),
    tmdbFetchList<HubMediaItem>(hub.tmdbPath, { page: 2 }, 3600),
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
      h1={hub.h1}
      intro={hub.intro}
      canonicalPath={hub.path}
      breadcrumbParent={{ name: "Movies", url: "/discover" }}
      items={items}
      activeSlug={hub.slug}
    />
  );
}
