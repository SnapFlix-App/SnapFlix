export interface HubDefinition {
  slug: string;
  title: string;
  h1: string;
  description: string;
  intro: string;
  path: string;
}

export interface MovieHub extends HubDefinition {
  tmdbPath: string;
}

export interface TvHub extends HubDefinition {
  tmdbPath: string;
}

export interface GenreHub extends HubDefinition {
  movieGenreId: number;
  tvGenreId?: number;
}

export const MOVIE_HUBS: MovieHub[] = [
  {
    slug: "trending",
    title: "Trending Movies Today",
    h1: "Trending Movies Today",
    description:
      "Explore the most talked-about trending movies today on SnapFlix with ratings, trailers, cast info, and release details.",
    intro:
      "Stay up to date with the films everyone is talking about right now, updated daily with ratings, synopses, and cast details.",
    path: "/movies/trending",
    tmdbPath: "/trending/movie/day",
  },
  {
    slug: "popular",
    title: "Popular Movies",
    h1: "Popular Movies",
    description:
      "Browse the most popular movies worldwide on SnapFlix, complete with user ratings, cast profiles, and trailers.",
    intro:
      "Discover crowd favorites and box-office hits currently dominating charts across genres and languages.",
    path: "/movies/popular",
    tmdbPath: "/movie/popular",
  },
  {
    slug: "top-rated",
    title: "Top Rated Movies of All Time",
    h1: "Top Rated Movies",
    description:
      "Check out the highest-rated movies of all time on SnapFlix, curated by audience ratings, reviews, and genre.",
    intro:
      "Critically acclaimed classics and modern masterpieces ranked by audience ratings.",
    path: "/movies/top-rated",
    tmdbPath: "/movie/top_rated",
  },
  {
    slug: "now-playing",
    title: "Now Playing Movies in Theaters",
    h1: "Now Playing Movies",
    description:
      "See the latest movies currently playing in theaters, with ratings, trailers, cast lists, and synopses on SnapFlix.",
    intro:
      "Fresh theatrical releases and current cinema highlights you can explore right now.",
    path: "/movies/now-playing",
    tmdbPath: "/movie/now_playing",
  },
  {
    slug: "upcoming",
    title: "Upcoming Movies",
    h1: "Upcoming Movies",
    description:
      "Track upcoming movie releases, trailers, cast updates, and release dates ahead of time on SnapFlix.",
    intro:
      "Get a preview of anticipated films heading to theaters and streaming soon.",
    path: "/movies/upcoming",
    tmdbPath: "/movie/upcoming",
  },
];

export const TV_HUBS: TvHub[] = [
  {
    slug: "trending",
    title: "Trending TV Shows Today",
    h1: "Trending TV Shows",
    description:
      "Discover the hottest trending TV shows and series today on SnapFlix with season guides, episode lists, and ratings.",
    intro:
      "Catch the series generating the most buzz today, complete with season guides, cast info, and ratings.",
    path: "/tv/trending",
    tmdbPath: "/trending/tv/day",
  },
  {
    slug: "popular",
    title: "Popular TV Shows & Series",
    h1: "Popular TV Shows",
    description:
      "Browse popular TV shows and binge-worthy series worldwide on SnapFlix with ratings, cast, and episode details.",
    intro:
      "Audience-favorite dramas, comedies, sci-fi epics, and thrillers watched around the world.",
    path: "/tv/popular",
    tmdbPath: "/tv/popular",
  },
  {
    slug: "top-rated",
    title: "Top Rated TV Shows of All Time",
    h1: "Top Rated TV Shows",
    description:
      "Explore the highest-rated TV shows of all time on SnapFlix with seasons, ratings, and full cast biographies.",
    intro:
      "The most acclaimed television series ranked by viewers worldwide.",
    path: "/tv/top-rated",
    tmdbPath: "/tv/top_rated",
  },
  {
    slug: "on-the-air",
    title: "TV Shows Currently On The Air",
    h1: "On The Air TV Shows",
    description:
      "Keep track of TV shows currently airing new episodes right now, with schedules, ratings, and episode guides on SnapFlix.",
    intro:
      "Ongoing shows releasing new episodes this week so you never miss what is airing now.",
    path: "/tv/on-the-air",
    tmdbPath: "/tv/on_the_air",
  },
];

export const GENRE_HUBS: GenreHub[] = [
  {
    slug: "action",
    title: "Best Action Movies & TV Shows",
    h1: "Action Movies",
    description:
      "Browse popular action movies packed with stunts, thrillers, and adventure on SnapFlix with ratings and trailers.",
    intro:
      "High-octane blockbusters, martial arts epics, and adrenaline-filled action movies.",
    path: "/genre/action",
    movieGenreId: 28,
    tvGenreId: 10759,
  },
  {
    slug: "adventure",
    title: "Best Adventure Movies",
    h1: "Adventure Movies",
    description:
      "Discover epic adventure movies, fantasy quests, and survival stories on SnapFlix with cast info and ratings.",
    intro:
      "Sweeping journeys, treasure hunts, and unforgettable world-building adventures.",
    path: "/genre/adventure",
    movieGenreId: 12,
  },
  {
    slug: "animation",
    title: "Best Animation Movies & Anime",
    h1: "Animation Movies",
    description:
      "Explore top animated movies and anime films on SnapFlix, from family classics to acclaimed modern animation.",
    intro:
      "Hand-crafted animated films, anime features, and critically loved visual storytelling.",
    path: "/genre/animation",
    movieGenreId: 16,
    tvGenreId: 16,
  },
  {
    slug: "comedy",
    title: "Best Comedy Movies",
    h1: "Comedy Movies",
    description:
      "Find popular comedy movies to laugh out loud—rom-coms, satires, and modern hits on SnapFlix.",
    intro:
      "Lighthearted favorites, sharp satires, and crowd-pleasing comedies for any mood.",
    path: "/genre/comedy",
    movieGenreId: 35,
    tvGenreId: 35,
  },
  {
    slug: "crime",
    title: "Best Crime Movies",
    h1: "Crime Movies",
    description:
      "Explore gripping crime movies, heist thrillers, and detective dramas on SnapFlix with ratings and cast details.",
    intro:
      "Heists, underworld sagas, and tense courtroom or detective stories.",
    path: "/genre/crime",
    movieGenreId: 80,
    tvGenreId: 80,
  },
  {
    slug: "drama",
    title: "Best Drama Movies",
    h1: "Drama Movies",
    description:
      "Browse critically acclaimed drama movies with powerful performances, ratings, and trailers on SnapFlix.",
    intro:
      "Character-driven stories and award-winning dramas worth adding to your watchlist.",
    path: "/genre/drama",
    movieGenreId: 18,
    tvGenreId: 18,
  },
  {
    slug: "fantasy",
    title: "Best Fantasy Movies",
    h1: "Fantasy Movies",
    description:
      "Step into magical worlds with the best fantasy movies, mythologies, and epic sagas on SnapFlix.",
    intro:
      "Mythical realms, magic systems, and imaginative fantasy adventures.",
    path: "/genre/fantasy",
    movieGenreId: 14,
  },
  {
    slug: "horror",
    title: "Best Horror Movies",
    h1: "Horror Movies",
    description:
      "Discover terrifying horror movies, supernatural thrillers, and slasher classics on SnapFlix with ratings.",
    intro:
      "Chilling ghost stories, psychological horror, and late-night scare favorites.",
    path: "/genre/horror",
    movieGenreId: 27,
  },
  {
    slug: "mystery",
    title: "Best Mystery Movies",
    h1: "Mystery Movies",
    description:
      "Solve twists and turns with the best mystery movies and whodunits on SnapFlix, complete with ratings and cast.",
    intro:
      "Mind-bending puzzles, whodunits, and atmospheric suspense films.",
    path: "/genre/mystery",
    movieGenreId: 9648,
    tvGenreId: 9648,
  },
  {
    slug: "romance",
    title: "Best Romance Movies",
    h1: "Romance Movies",
    description:
      "Browse heartwarming romance movies, classic love stories, and modern rom-coms on SnapFlix.",
    intro:
      "Timeless love stories, emotional dramas, and charming romantic comedies.",
    path: "/genre/romance",
    movieGenreId: 10749,
  },
  {
    slug: "sci-fi",
    title: "Best Sci-Fi Movies",
    h1: "Sci-Fi Movies",
    description:
      "Explore top science fiction movies covering space, AI, time travel, and cyberpunk futures on SnapFlix.",
    intro:
      "Futuristic worlds, space exploration, and thought-provoking sci-fi cinema.",
    path: "/genre/sci-fi",
    movieGenreId: 878,
    tvGenreId: 10765,
  },
  {
    slug: "thriller",
    title: "Best Thriller Movies",
    h1: "Thriller Movies",
    description:
      "Find edge-of-your-seat thriller movies with suspense, plot twists, and top ratings on SnapFlix.",
    intro:
      "Tense psychological thrillers, espionage dramas, and twist-heavy suspense movies.",
    path: "/genre/thriller",
    movieGenreId: 53,
  },
];

export function getMovieHub(slug: string): MovieHub | undefined {
  return MOVIE_HUBS.find((h) => h.slug === slug);
}

export function getTvHub(slug: string): TvHub | undefined {
  return TV_HUBS.find((h) => h.slug === slug);
}

export function getGenreHub(slug: string): GenreHub | undefined {
  return GENRE_HUBS.find((h) => h.slug === slug);
}
