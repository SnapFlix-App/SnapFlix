import Link from "next/link";
import React from "react";

const EXPLORE_LINKS = [
  { label: "Home", href: "/" },
  { label: "New & Popular", href: "/discover" },
  { label: "Trending Movies", href: "/movies/trending" },
  { label: "Top Rated Movies", href: "/movies/top-rated" },
  { label: "Trending TV Shows", href: "/tv/trending" },
  { label: "Top Rated TV Shows", href: "/tv/top-rated" },
];

const GENRE_LINKS = [
  { label: "Action", href: "/genre/action" },
  { label: "Comedy", href: "/genre/comedy" },
  { label: "Drama", href: "/genre/drama" },
  { label: "Horror", href: "/genre/horror" },
  { label: "Sci-Fi", href: "/genre/sci-fi" },
  { label: "Thriller", href: "/genre/thriller" },
  { label: "Romance", href: "/genre/romance" },
  { label: "Animation", href: "/genre/animation" },
];

const HELP_LINKS = [
  { label: "About & FAQ", href: "/about" },
  { label: "Popular Movies", href: "/movies/popular" },
  { label: "Upcoming Movies", href: "/movies/upcoming" },
  { label: "Popular TV Shows", href: "/tv/popular" },
  { label: "Telegram Channel", href: "https://t.me/snapflixofficial", external: true },
  { label: "Contact", href: "mailto:snapflix@ansarixfarhan.cloud", external: true },
];

const Footer: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-10 w-full border-t border-white/10 bg-gradient-to-b from-white/[0.03] to-transparent py-10 pb-24 md:pb-10">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-500/40 to-transparent" />
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <nav
          aria-label="Footer navigation"
          className="grid grid-cols-2 gap-8 pb-8 sm:grid-cols-3 md:gap-12"
        >
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white/80">
              Explore
            </h3>
            <ul className="mt-3 space-y-2">
              {EXPLORE_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs text-white/55 transition hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white/80">
              Genres
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
              {GENRE_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs text-white/55 transition hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white/80">
              Help
            </h3>
            <ul className="mt-3 space-y-2">
              {HELP_LINKS.map((item) => (
                <li key={item.href}>
                  {item.external ? (
                    <a
                      href={item.href}
                      target={item.href.startsWith("http") ? "_blank" : undefined}
                      rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="text-xs text-white/55 transition hover:text-white"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      className="text-xs text-white/55 transition hover:text-white"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="flex flex-col items-center justify-center gap-3 border-t border-white/10 pt-6 text-center">
          <p className="text-xs tracking-wide text-white/45">
            © {year} SnapFlix. All rights reserved.
          </p>
          <p className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-white/60">
            <span>Designed and Developed with</span>
            <span className="text-red-500" aria-label="love">
              ♥
            </span>
            <span>by</span>
            <a
              href="https://ansarixfarhan.cloud"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-white transition hover:border-red-500/50 hover:bg-white/[0.12]"
            >
              FARHAN ANSARI
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
