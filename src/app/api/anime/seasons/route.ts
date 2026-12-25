import { NextRequest, NextResponse } from 'next/server';

const ANILIST_URL = 'https://graphql.anilist.co';

const SEARCH_QUERY = `
query ($search: String) {
  Media(search: $search, type: ANIME, format: TV, sort: START_DATE) {
    id
    title { english romaji }
    episodes
    status
    relations {
      edges {
        relationType
        node {
          id
          type
          format
          status
          episodes
          title { english romaji }
          relations {
            edges {
              relationType
              node {
                id
                type
                format
                status
                episodes
                title { english romaji }
              }
            }
          }
        }
      }
    }
  }
}
`;

export interface AnimeSeasonGroup {
  season: number;
  episodes: number;
  title: string;
}

function extractSequelChain(root: any): AnimeSeasonGroup[] {
  if (!root || !root.episodes || root.episodes <= 0) return [];
  if (root.status === 'NOT_YET_RELEASED') return [];

  const chain: AnimeSeasonGroup[] = [
    {
      season: 1,
      episodes: Number(root.episodes),
      title: root.title?.english || root.title?.romaji || 'Season 1',
    },
  ];
  const seen = new Set<number>([Number(root.id)]);

  let current = root;
  while (current?.relations?.edges) {
    const sequelEdge = current.relations.edges.find(
      (edge: any) =>
        edge?.relationType === 'SEQUEL' &&
        edge?.node?.type === 'ANIME' &&
        edge?.node?.format === 'TV' &&
        edge?.node?.status !== 'NOT_YET_RELEASED' &&
        !seen.has(Number(edge?.node?.id))
    );
    if (!sequelEdge?.node) break;
    const node = sequelEdge.node;
    seen.add(Number(node.id));
    if (Number(node.episodes) > 0) {
      chain.push({
        season: chain.length + 1,
        episodes: Number(node.episodes),
        title: node.title?.english || node.title?.romaji || `Season ${chain.length + 1}`,
      });
    }
    current = node;
  }

  return chain;
}

export async function GET(req: NextRequest) {
  const title = (req.nextUrl.searchParams.get('title') || '').trim();
  if (!title) {
    return NextResponse.json({ seasons: [] });
  }

  try {
    const res = await fetch(ANILIST_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: SEARCH_QUERY,
        variables: { search: title },
      }),
      next: { revalidate: 86400 },
    });

    if (!res.ok) {
      return NextResponse.json({ seasons: [] });
    }

    const json = await res.json();
    const media = json?.data?.Media;
    const seasons = extractSequelChain(media);

    return NextResponse.json(
      { seasons },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=43200',
        },
      }
    );
  } catch {
    return NextResponse.json({ seasons: [] });
  }
}
