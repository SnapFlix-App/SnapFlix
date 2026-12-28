import type { Metadata } from "next";
import { tmdbFetchList } from "@/api/tmdb-server";
import HubGrid, { type HubMediaItem } from "@/components/seo/HubGrid";
import { SITE_NAME, absoluteUrl } from "@/lib/seo";
import { getTvHub } from "@/lib/seo-hubs";

export const revalidate = 3600;

const hub = getTvHub("on-the-air")!;

export const metadata: Metadata = {
  title: hub.title,
  description: hub.description,
  alternates: { canonical: absoluteUrl(hub.path) },
  openGraph: {
    title: `${hub.title} | ${SITE_NAME}`,
    description: hub.description,
    url: absoluteUrl(hub.path),
  },
};

export default async function OnTheAirTvPage() {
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
      mediaType="tv"
      h1={hub.h1}
      intro={hub.intro}
      canonicalPath={hub.path}
      breadcrumbParent={{ name: "TV Shows", url: "/discover?contentType=tv" }}
      items={items}
      activeSlug={hub.slug}
    />
  );
}
