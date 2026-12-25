'use client';

import React, { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { MoviWebPlayer } from '@/components/player/MoviWebPlayer';

function TestMoviInner() {
  const params = useSearchParams();
  const router = useRouter();
  const tmdbId = params.get('tmdbId') || '102382';
  const rawType = (params.get('type') || 'movie').toLowerCase();
  const type = rawType === 'tv' || rawType === 'anime' ? (rawType as 'tv' | 'anime') : 'movie';
  const season = Number(params.get('season') || '1');
  const episode = Number(params.get('episode') || '1');
  const lang = params.get('lang') || undefined;

  return (
    <MoviWebPlayer
      tmdbId={tmdbId}
      type={type}
      season={season}
      episode={episode}
      originalLanguage={lang}
      title={params.get('title') || `TMDB ${tmdbId}`}
      onBack={() => router.back()}
    />
  );
}

export default function TestMoviPage() {
  return (
    <Suspense fallback={<div className="h-screen w-full bg-[#0E0E12]" />}>
      <TestMoviInner />
    </Suspense>
  );
}
