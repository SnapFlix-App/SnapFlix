import Link from "next/link";
import { personPath } from "@/lib/seo";

interface DetailFaqItem {
  question: string;
  answer: React.ReactNode;
}

interface DetailFaqProps {
  title: string;
  type: "movie" | "tv";
  releaseDate?: string | null;
  runtime?: number | null;
  numberOfSeasons?: number | null;
  numberOfEpisodes?: number | null;
  genres?: Array<{ id?: number; name?: string }>;
  voteAverage?: number | null;
  voteCount?: number | null;
  cast?: Array<{ id?: number; name?: string }>;
}

function formatDate(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatRuntime(minutes?: number | null): string | null {
  if (!minutes || !Number.isFinite(minutes) || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return `${hrs > 0 ? `${hrs}h ` : ""}${mins > 0 ? `${mins}m` : ""}`.trim();
}

export default function DetailFaq({
  title,
  type,
  releaseDate,
  runtime,
  numberOfSeasons,
  numberOfEpisodes,
  genres,
  voteAverage,
  voteCount,
  cast,
}: DetailFaqProps) {
  const items: DetailFaqItem[] = [];
  const formattedDate = formatDate(releaseDate);
  if (formattedDate) {
    items.push({
      question:
        type === "movie"
          ? `When was ${title} released?`
          : `When did ${title} first air?`,
      answer: `${title} ${type === "movie" ? "was released" : "premiered"} on ${formattedDate}.`,
    });
  }

  if (type === "movie") {
    const rt = formatRuntime(runtime);
    if (rt) {
      items.push({
        question: `What is the runtime of ${title}?`,
        answer: `${title} has a runtime of ${rt} (${runtime} minutes).`,
      });
    }
  } else if (numberOfSeasons) {
    const epsText = numberOfEpisodes ? ` with ${numberOfEpisodes} episodes in total` : "";
    items.push({
      question: `How many seasons does ${title} have?`,
      answer: `${title} has ${numberOfSeasons} season${numberOfSeasons > 1 ? "s" : ""}${epsText}.`,
    });
  }

  const genreNames = (genres || []).map((g) => g?.name).filter(Boolean) as string[];
  if (genreNames.length > 0 || (voteAverage && voteAverage > 0)) {
    const parts: string[] = [];
    if (genreNames.length > 0) {
      parts.push(`${title} belongs to the ${genreNames.join(", ")} genre${genreNames.length > 1 ? "s" : ""}`);
    }
    if (voteAverage && voteAverage > 0) {
      const countText = voteCount ? ` based on ${voteCount.toLocaleString()} votes` : "";
      parts.push(`holds a rating of ${voteAverage.toFixed(1)}/10${countText}`);
    }
    items.push({
      question: `What genre and rating does ${title} have?`,
      answer: `${parts.join(" and ")}.`,
    });
  }

  const topCast = (cast || []).filter((c) => Boolean(c?.name)).slice(0, 5);
  if (topCast.length > 0) {
    items.push({
      question: `Who stars in ${title}?`,
      answer: (
        <>
          Top cast members include{" "}
          {topCast.map((actor, idx) => (
            <span key={actor.id || actor.name}>
              {actor.id ? (
                <Link
                  href={personPath(actor.id, actor.name)}
                  className="font-medium text-white/90 underline decoration-white/25 underline-offset-2 transition hover:text-white hover:decoration-white"
                >
                  {actor.name}
                </Link>
              ) : (
                actor.name
              )}
              {idx < topCast.length - 1 ? ", " : "."}
            </span>
          ))}
        </>
      ),
    });
  }

  if (items.length === 0) return null;

  return (
    <section
      aria-label={`Frequently asked questions about ${title}`}
      className="px-4 md:px-12"
    >
      <div className="rounded-2xl border border-white/10 bg-[#141418]/80 p-5 md:p-6">
        <h2 className="text-base font-bold text-white md:text-lg">
          Quick Facts &amp; FAQ — {title}
        </h2>
        <dl className="mt-4 divide-y divide-white/8">
          {items.map((item) => (
            <div key={item.question} className="py-3 first:pt-0 last:pb-0">
              <dt className="text-sm font-semibold text-white/90">{item.question}</dt>
              <dd className="mt-1 text-xs leading-relaxed text-white/60 md:text-sm">
                {item.answer}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
