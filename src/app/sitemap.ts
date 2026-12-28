import type { MetadataRoute } from "next";
import {
  getMovieList,
  getTrendingMovies,
  getTrendingTvShows,
  getTvList,
} from "@/actions/lists";
import { SITE_URL, moviePath, tvPath } from "@/lib/seo";
import { GENRE_HUBS, MOVIE_HUBS, TV_HUBS } from "@/lib/seo-hubs";

export const revalidate = 86400;

const MIN_LASTMOD = new Date("2024-01-01T00:00:00.000Z");

function toValidDate(input?: string | null, fallback?: Date): string {
  const max = fallback ?? new Date(new Date().toISOString().slice(0, 10));
  if (input) {
    const parsed = new Date(input);
    if (!Number.isNaN(parsed.getTime())) {
      if (parsed.getTime() > max.getTime()) return max.toISOString().slice(0, 10);
      if (parsed.getTime() < MIN_LASTMOD.getTime()) return MIN_LASTMOD.toISOString().slice(0, 10);
      return parsed.toISOString().slice(0, 10);
    }
  }
  return max.toISOString().slice(0, 10);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const today = new Date(new Date().toISOString().slice(0, 10));
  const todayStr = today.toISOString().slice(0, 10);

  const entries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: todayStr,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/discover`,
      lastModified: todayStr,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: todayStr,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    ...MOVIE_HUBS.map((hub) => ({
      url: `${SITE_URL}${hub.path}`,
      lastModified: todayStr,
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
    ...TV_HUBS.map((hub) => ({
      url: `${SITE_URL}${hub.path}`,
      lastModified: todayStr,
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
    ...GENRE_HUBS.map((hub) => ({
      url: `${SITE_URL}${hub.path}`,
      lastModified: todayStr,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];

  const seenMovies = new Set<number>();
  const seenTv = new Set<number>();

  const settled = await Promise.allSettled([
    getTrendingMovies({ timeWindow: "day", page: 1 }),
    getTrendingMovies({ timeWindow: "week", page: 1 }),
    getMovieList({ type: "popular", page: 1 }),
    getMovieList({ type: "popular", page: 2 }),
    getMovieList({ type: "popular", page: 3 }),
    getMovieList({ type: "topRated", page: 1 }),
    getMovieList({ type: "topRated", page: 2 }),
    getMovieList({ type: "nowPlaying", page: 1 }),
    getMovieList({ type: "upcoming", page: 1 }),
    getTrendingTvShows({ timeWindow: "day", page: 1 }),
    getTrendingTvShows({ timeWindow: "week", page: 1 }),
    getTvList({ type: "popular", page: 1 }),
    getTvList({ type: "popular", page: 2 }),
    getTvList({ type: "popular", page: 3 }),
    getTvList({ type: "topRated", page: 1 }),
    getTvList({ type: "topRated", page: 2 }),
    getTvList({ type: "onTheAir", page: 1 }),
  ]);

  const movieResults = settled.slice(0, 9);
  for (const res of movieResults) {
    if (res.status !== "fulfilled" || !res.value || !("data" in res.value)) continue;
    const list = res.value.data?.results;
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item?.id || seenMovies.has(item.id)) continue;
      seenMovies.add(item.id);
      const title = (item as { title?: string; original_title?: string }).title ||
        (item as { original_title?: string }).original_title;
      const releaseDate = (item as { release_date?: string }).release_date;
      entries.push({
        url: `${SITE_URL}${moviePath(item.id, title)}`,
        lastModified: toValidDate(releaseDate, today),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  const tvResults = settled.slice(9);
  for (const res of tvResults) {
    if (res.status !== "fulfilled" || !res.value || !("data" in res.value)) continue;
    const list = res.value.data?.results;
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item?.id || seenTv.has(item.id)) continue;
      seenTv.add(item.id);
      const name = (item as { name?: string; original_name?: string }).name ||
        (item as { original_name?: string }).original_name;
      const firstAirDate = (item as { first_air_date?: string }).first_air_date;
      entries.push({
        url: `${SITE_URL}${tvPath(item.id, name)}`,
        lastModified: toValidDate(firstAirDate, today),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  return entries;
}
