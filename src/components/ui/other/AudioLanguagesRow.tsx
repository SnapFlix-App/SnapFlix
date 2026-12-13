"use client";

import React, { useEffect, useState } from "react";
import { IoVolumeHigh } from "react-icons/io5";

interface AudioLanguagesRowProps {
  tmdbId: number;
  type: "movie" | "tv";
  season?: number;
  episode?: number;
}

const audioCache = new Map<string, string[]>();

export const AudioLanguagesRow: React.FC<AudioLanguagesRowProps> = ({
  tmdbId,
  type,
  season = 1,
  episode = 1,
}) => {
  const cacheKey = type === "tv" ? `tv:${tmdbId}:${season}:${episode}` : `movie:${tmdbId}`;
  const [languages, setLanguages] = useState<string[]>(() => audioCache.get(cacheKey) ?? []);

  useEffect(() => {
    const cached = audioCache.get(cacheKey);
    if (cached) {
      setLanguages(cached);
      return;
    }

    let cancelled = false;
    const params = new URLSearchParams({
      tmdbId: String(tmdbId),
      type,
    });
    if (type === "tv") {
      params.set("season", String(season));
      params.set("episode", String(episode));
    }

    fetch(`/api/provider/audio?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data?.languages) ? (data.languages as string[]) : [];
        audioCache.set(cacheKey, list);
        setLanguages(list);
      })
      .catch(() => {
        // Ignore transient network errors
      });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, episode, season, tmdbId, type]);

  if (languages.length === 0) return null;

  return (
    <div className="flex w-full items-center gap-2.5 overflow-hidden">
      <IoVolumeHigh className="shrink-0 text-white" size={18} aria-hidden="true" />
      <div className="flex flex-1 items-center overflow-x-auto whitespace-nowrap scrollbar-hide">
        {languages.map((lang, idx) => (
          <React.Fragment key={lang}>
            {idx > 0 && (
              <span className="mx-2 font-bold text-[#E50914]" aria-hidden="true">
                &#8226;
              </span>
            )}
            <span className="text-sm font-semibold text-white">{lang}</span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default AudioLanguagesRow;
