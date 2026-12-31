'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface StreamItem {
  server?: string;
  link?: string;
  url?: string;
  type?: string;
  quality?: string;
  language?: string;
  tag?: string;
  headers?: Record<string, string>;
}

interface EngineResult {
  engine: string;
  engineName: string;
  priority: number;
  success: boolean;
  streams: StreamItem[];
}

export interface MoviWebPlayerProps {
  tmdbId: string | number;
  type: 'movie' | 'tv' | 'anime';
  season?: number;
  episode?: number;
  title?: string;
  subtitle?: string;
  episodeTitle?: string;
  episodes?: Array<{ episode_number: number; name?: string; still_path?: string | null; runtime?: number | null; overview?: string }>;
  allSeasons?: Array<{ season_number: number; name?: string; episode_count?: number; episodes?: Array<{ episode_number: number; season_number?: number; air_date?: string; name?: string; still_path?: string | null; runtime?: number | null; overview?: string }> }>;
  hasNextEpisode?: boolean;
  year?: number | string;
  initialTime?: number;
  contentRating?: string;
  ratingAdvisory?: string;
  poster?: string;
  posterPath?: string;
  backdropUrl?: string;
  backdropPath?: string;
  overview?: string;
  originalLanguage?: string;
  onBack?: () => void;
  onNextEpisode?: () => void;
  onEpisodesClick?: () => void;
  onSelectEpisode?: (season: number, episode: number) => void;
  className?: string;
}

function parseQualityNum(q?: string): number {
  const m = String(q || '').match(/(\d{3,4})/);
  return m ? Number(m[1]) : 0;
}

function getNetworkTargetQuality(): number {
  if (typeof navigator === 'undefined') return 720;
  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  if (!conn) return 720;
  const eff = String(conn.effectiveType || '').toLowerCase();
  const dl = typeof conn.downlink === 'number' ? conn.downlink : 5;
  if (eff === 'slow-2g' || eff === '2g' || dl < 1.5) return 480;
  if (eff === '3g' || dl < 5) return 720;
  return 1080;
}

function pickAutoStreamIdx(streams: StreamItem[], manualQuality?: string | null): number {
  if (!streams.length) return 0;
  const hindiIndices = streams
    .map((s, idx) => ({ s, idx }))
    .filter(({ s }) => /\bhindi\b|\bhin\b/i.test(`${s.language || ''} ${s.tag || ''} ${s.server || ''}`));
  const pool = hindiIndices.length > 0 ? hindiIndices : streams.map((s, idx) => ({ s, idx }));

  if (manualQuality) {
    const exact = pool.find(({ s }) => String(s.quality || '').trim().toLowerCase() === manualQuality.toLowerCase());
    if (exact) return exact.idx;
  }

  const target = getNetworkTargetQuality();
  const withNum = pool
    .map((item) => ({ ...item, num: parseQualityNum(item.s.quality) }))
    .filter((item) => item.num > 0)
    .sort((a, b) => a.num - b.num);

  if (withNum.length === 0) return pool[0].idx;
  const underOrEqual = withNum.filter((item) => item.num <= target);
  if (underOrEqual.length > 0) return underOrEqual[underOrEqual.length - 1].idx;
  return withNum[0].idx;
}

export function MoviWebPlayer({
  tmdbId,
  type,
  season = 1,
  episode = 1,
  title = '',
  subtitle = '',
  episodeTitle,
  episodes,
  allSeasons,
  hasNextEpisode,
  year,
  contentRating,
  poster,
  posterPath,
  backdropUrl,
  overview,
  originalLanguage,
  onBack,
  onNextEpisode,
  onEpisodesClick,
  onSelectEpisode,
  className = 'w-full h-full',
}: MoviWebPlayerProps) {
  useEffect(() => {
    if (!tmdbId) return;
    let sessionId = '';
    try {
      sessionId = localStorage.getItem('sf_admin_sid') || '';
    } catch {}
    if (!sessionId) return;
    const path =
      type === 'movie'
        ? `/watch/movie/${tmdbId}`
        : type === 'anime'
        ? `/watch/anime/${tmdbId}/${episode}`
        : `/watch/tv/${tmdbId}/${season}/${episode}`;
    fetch('/api/admin/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, path, pageTitle: title || '' }),
    }).catch(() => {});
  }, [tmdbId, type, season, episode, title]);

  useEffect(() => {
    if (!tmdbId) return;
    const sendProgress = (useBeacon = false) => {
      const el = playerRef.current as any;
      const ct = Number(el?.currentTime || 0);
      const dur = Number(el?.duration || 0);
      if (ct <= 0 || dur <= 0) return;
      const payload = {
        mediaId: Number(tmdbId),
        mediaType: type === 'movie' ? 'movie' : 'tv',
        season: type === 'movie' ? 0 : season,
        episode: type === 'movie' ? 0 : episode,
        currentTime: Math.floor(ct),
        duration: Math.floor(dur),
        completed: ct / dur >= 0.9,
      };
      if (useBeacon && typeof navigator !== 'undefined' && navigator.sendBeacon) {
        navigator.sendBeacon('/api/player/save-history', JSON.stringify(payload));
        return;
      }
      fetch('/api/player/save-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {});
    };

    const id = setInterval(() => sendProgress(false), 5000);
    const onUnload = () => sendProgress(true);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      clearInterval(id);
      window.removeEventListener('beforeunload', onUnload);
      sendProgress(true);
    };
  }, [tmdbId, type, season, episode]);

  const effectivePoster =
    poster || backdropUrl || (posterPath ? `https://image.tmdb.org/t/p/w780${posterPath}` : undefined);
  const effectiveSubtitle =
    subtitle || (type !== 'movie' ? (episodeTitle ? `S${season} E${episode} • ${episodeTitle}` : `S${season} E${episode}`) : '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<HTMLElement | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const manualQualityRef = useRef<string | null>(null);
  const preferredAudioRef = useRef<string>('Hindi');
  const triedStreamsRef = useRef<Set<string>>(new Set());
  const episodesHoveredRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPrebuffering, setIsPrebuffering] = useState(false);
  const [engines, setEngines] = useState<EngineResult[]>([]);
  const [activeEngineId, setActiveEngineId] = useState<string | null>(null);
  const [activeStreamIdx, setActiveStreamIdx] = useState(0);
  const [showServers, setShowServers] = useState(false);
  const [showEpisodes, setShowEpisodes] = useState(false);
  const [epList, setEpList] = useState<Array<{ episode_number: number; season_number?: number; air_date?: string; name: string; still_path?: string; runtime?: number; overview?: string }>>([]);
  const [activeEpGroup, setActiveEpGroup] = useState(0);
  const [overlaySeason, setOverlaySeason] = useState<number>(season);
  const [overlaySeasonCache, setOverlaySeasonCache] = useState<Record<number, Array<{ episode_number: number; season_number?: number; air_date?: string; name: string; still_path?: string; runtime?: number; overview?: string }>>>({});
  const [overlaySeasonLoading, setOverlaySeasonLoading] = useState(false);
  const [aniSeasons, setAniSeasons] = useState<Array<{ season: number; episodes: number; title: string }>>([]);
  const [epLoading, setEpLoading] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [nextEpCountdown, setNextEpCountdown] = useState<number | null>(null);
  const [nextEpTarget, setNextEpTarget] = useState<{ season: number; episode: number; name: string; still_path?: string } | null>(null);
  const nextEpDismissedRef = useRef<string | null>(null);
  const nextEpPrefetchedRef = useRef<string | null>(null);
  const [seekToast, setSeekToast] = useState<{ text: string; side: 'left' | 'right' } | null>(null);
  const [isSpeed2x, setIsSpeed2x] = useState(false);
  const seekToastTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' } | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const prevRateRef = useRef<number>(1);
  const suppressClickUntilRef = useRef<number>(0);
  const wasSpaceHoldRef = useRef<boolean>(false);
  const singleTapTimerRef = useRef<number | null>(null);
  const [logoPath, setLogoPath] = useState<string | null>(null);
  const [actualHeight, setActualHeight] = useState<number>(0);
  const [showControls, setShowControls] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [showPauseOverlay, setShowPauseOverlay] = useState(false);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Dynamically import movi-player on the client only (no SSR)
  useEffect(() => {
    let mounted = true;
    import('movi-player/element')
      .then(() => {
        if (mounted) setReady(true);
      })
      .catch((err) => {
        if (mounted) setError(String(err?.message || 'Failed to load movi-player'));
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Resolve streams using platform=app so sf-hd (MKV/HEVC/AC3) can be tested
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const apiType = type === 'movie' ? 'movie' : 'tv';
    fetch(`/api/tmdb/${apiType}/${tmdbId}/images?include_image_language=en,null`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && Array.isArray(d?.logos) && d.logos.length > 0) {
          const p = d.logos[0].file_path || null;
          setLogoPath(p);
          if (p && typeof window !== 'undefined') {
            const img = new window.Image();
            img.src = `https://image.tmdb.org/t/p/w500${p}`;
          }
        }
      })
      .catch(() => {});
    const qs = new URLSearchParams({
      tmdbId: String(tmdbId),
      type: apiType,
    });
    if (apiType !== 'movie') {
      qs.set('season', String(season));
      qs.set('episode', String(episode));
    }

    fetch(`https://api.snapflix.indevs.in/api/provider/resolve?${qs.toString()}`, {
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const okEngines: EngineResult[] = Array.isArray(data?.engines)
          ? data.engines.filter((e: EngineResult) => e.success && Array.isArray(e.streams) && e.streams.length > 0)
          : [];

        if (okEngines.length === 0) {
          setError('No streams found from any engine.');
          setLoading(false);
          return;
        }

        const isAnime = String(type) === 'anime' || String(originalLanguage || '').toLowerCase() === 'ja';
        const scoreEngine = (e: EngineResult) => {
          const isMkvOnly =
            e.streams.length > 0 &&
            e.streams.every(
              (s) =>
                /\.mkv(\?|$)/i.test(s.link || s.url || '') ||
                String(s.type || '').toLowerCase() === 'mkv'
            );
          const isMp4Only =
            !isMkvOnly &&
            e.streams.length > 0 &&
            e.streams.every(
              (s) =>
                /\.mp4(\?|$)/i.test(s.link || s.url || '') ||
                String(s.type || '').toLowerCase() === 'mp4'
            );
          const hasHindi = e.streams.some((s) =>
            /\bhindi\b|\bhin\b/i.test(`${s.language || ''} ${s.tag || ''} ${s.server || ''}`)
          );
          const pool = hasHindi
            ? e.streams.filter((s) => /\bhindi\b|\bhin\b/i.test(`${s.language || ''} ${s.tag || ''} ${s.server || ''}`))
            : e.streams;
          const uniqueQuals = new Set(pool.map((s) => parseQualityNum(s.quality)).filter((n) => n > 0));
          const maxQ = uniqueQuals.size > 0 ? Math.max(...Array.from(uniqueQuals)) : 0;
          const qScore = maxQ >= 2000 ? 10 : maxQ >= 1000 ? 8 : maxQ >= 700 ? 5 : maxQ >= 450 ? 2 : 0;
          const animeBoost = isAnime && e.engine === 'sf-anime' ? 50 : 0;
          const mkvPenalty = isMkvOnly ? -500 : 0;
          const mp4Penalty = isMp4Only ? -50 : 0;
          const totalScore = (hasHindi ? 100 : 0) + animeBoost + qScore + uniqueQuals.size + mkvPenalty + mp4Penalty;
          return {
            totalScore,
            priority: e.priority ?? 99,
          };
        };
        const sorted = [...okEngines].sort((a, b) => {
          const sa = scoreEngine(a);
          const sb = scoreEngine(b);
          if (sa.totalScore !== sb.totalScore) return sb.totalScore - sa.totalScore;
          return sa.priority - sb.priority;
        });

        setEngines(sorted);
        setActiveEngineId(sorted[0].engine);
        setActiveStreamIdx(pickAutoStreamIdx(sorted[0].streams, manualQualityRef.current));
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(String(err?.message || 'Failed to resolve streams'));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tmdbId, type, season, episode, originalLanguage]);

  // Listen to play/pause/error events on <movi-player> (auto-click "Try Software Decoding" once)
  useEffect(() => {
    const el = playerRef.current as any;
    if (!el || !ready) return;
    let swRetryDone = false;
    let audioAppliedForStream = false;
    const applyPreferredAudio = () => {
      if (audioAppliedForStream) return;
      const pref = preferredAudioRef.current;
      if (!pref) return;
      [300, 1000].forEach((delay) => {
        setTimeout(() => {
          if (audioAppliedForStream) return;
          const root: ParentNode = el.shadowRoot || el;
          const items = Array.from(root.querySelectorAll('.movi-audio-track-item')) as HTMLElement[];
          if (items.length <= 1) return;
          const match = items.find((it) => {
            const txt = (it.querySelector('.movi-audio-track-label')?.textContent || '').trim().toLowerCase();
            return txt === pref.toLowerCase();
          });
          if (match) {
            audioAppliedForStream = true;
            el.setAttribute('data-sf-mute-osd', 'true');
            if (match.classList.contains('movi-audio-track-active')) {
              const other = items.find((it) => it !== match);
              if (other) {
                other.click();
                setTimeout(() => {
                  match.click();
                  setTimeout(() => el.removeAttribute('data-sf-mute-osd'), 2500);
                }, 80);
                return;
              }
            }
            match.click();
            setTimeout(() => el.removeAttribute('data-sf-mute-osd'), 2500);
          }
        }, delay);
      });
    };
    const updateActualHeight = () => {
      const sr = el.shadowRoot || el;
      let h = Number(el.videoHeight || sr?.querySelector?.('video')?.videoHeight || 0);
      if (!h && sr) {
        const statsText = (sr.textContent || '');
        const m = statsText.match(/(\d{3,4})x(\d{3,4})/);
        if (m) h = Number(m[2]);
      }
      if (!h && typeof el.getMediaInfo === 'function') {
        try {
          const info = el.getMediaInfo();
          h = Number(info?.videoHeight || info?.height || info?.video?.height || 0);
        } catch {}
      }
      if (h > 0) setActualHeight(h);
    };
    const onPlay = () => {
      setIsPaused(false);
      swRetryDone = false;
      if (pendingSeekRef.current !== null && pendingSeekRef.current > 0) {
        try {
          el.currentTime = pendingSeekRef.current;
        } catch {}
        pendingSeekRef.current = null;
      }
      updateActualHeight();
      applyPreferredAudio();
    };
    const onLoadedMeta = () => {
      if (pendingSeekRef.current !== null && pendingSeekRef.current > 0) {
        try {
          el.currentTime = pendingSeekRef.current;
        } catch {}
        pendingSeekRef.current = null;
      }
      updateActualHeight();
      applyPreferredAudio();
    };
    const onPause = () => setIsPaused(true);
    const onError = () => {
      const root: ParentNode = el.shadowRoot || el;
      const btns = Array.from(root.querySelectorAll('button')) as HTMLButtonElement[];
      const swBtn = btns.find((b) => /software decoding/i.test(b.textContent || ''));
      if (swBtn && !swRetryDone) {
        swRetryDone = true;
        requestAnimationFrame(() => swBtn.click());
        return;
      }

      // Auto-fallback to next untried stream in current engine, then next engine
      const curKey = `${activeEngineId}:${activeStreamIdx}`;
      triedStreamsRef.current.add(curKey);

      const curEng = engines.find((e) => e.engine === activeEngineId) || engines[0];
      if (curEng) {
        const nextStreamIdx = curEng.streams.findIndex((_, idx) => !triedStreamsRef.current.has(`${curEng.engine}:${idx}`));
        if (nextStreamIdx >= 0) {
          setActiveStreamIdx(nextStreamIdx);
          return;
        }
      }

      const nextEng = engines.find((e) =>
        e.streams.some((_, idx) => !triedStreamsRef.current.has(`${e.engine}:${idx}`))
      );
      if (nextEng) {
        setActiveEngineId(nextEng.engine);
        const firstUntried = nextEng.streams.findIndex((_, idx) => !triedStreamsRef.current.has(`${nextEng.engine}:${idx}`));
        setActiveStreamIdx(firstUntried >= 0 ? firstUntried : 0);
      }
    };
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('error', onError);
    el.addEventListener('loadedmetadata', onLoadedMeta);
    el.addEventListener('loadeddata', updateActualHeight);
    el.addEventListener('playing', updateActualHeight);

    // Watch for movi-player's internal "Can't play this file" overlay and auto-fallback immediately
    const rootNode: Node = el.shadowRoot || el;
    let fallbackTriggered = false;
    const obs = new MutationObserver(() => {
      if (fallbackTriggered) return;
      const txt = (rootNode as HTMLElement).textContent || '';
      if (/can'?t play/i.test(txt)) {
        fallbackTriggered = true;
        onError();
      }
    });
    obs.observe(rootNode, { childList: true, subtree: true, characterData: true });

    // MKV / Decoder-only 15s pre-buffer gate (max 10s wait)
    const isMkvStream =
      /\.mkv(\?|$)/i.test(streamUrl || '') ||
      String(activeStream?.type || '').toLowerCase() === 'mkv';
    let prebufferTimer: ReturnType<typeof setInterval> | null = null;
    let prebufferTimeout: ReturnType<typeof setTimeout> | null = null;

    if (isMkvStream) {
      setIsPrebuffering(true);
      try { el.pause?.(); } catch {}
      const finishPrebuffer = () => {
        if (prebufferTimer) clearInterval(prebufferTimer);
        if (prebufferTimeout) clearTimeout(prebufferTimeout);
        prebufferTimer = null;
        prebufferTimeout = null;
        setIsPrebuffering(false);
        try { el.play?.().catch?.(() => {}); } catch {}
      };
      prebufferTimer = setInterval(() => {
        try {
          const b = el.buffered;
          const ct = Number(el.currentTime || 0);
          if (b && b.length > 0) {
            const end = b.end(b.length - 1);
            if (end - ct >= 15) finishPrebuffer();
          }
        } catch {}
      }, 300);
      prebufferTimeout = setTimeout(finishPrebuffer, 10000);
    } else {
      setIsPrebuffering(false);
    }

    const heightTimer = setTimeout(updateActualHeight, 1200);
    return () => {
      clearTimeout(heightTimer);
      if (prebufferTimer) clearInterval(prebufferTimer);
      if (prebufferTimeout) clearTimeout(prebufferTimeout);
      obs.disconnect();
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('error', onError);
      el.removeEventListener('loadedmetadata', onLoadedMeta);
      el.removeEventListener('loadeddata', updateActualHeight);
      el.removeEventListener('playing', updateActualHeight);
    };
  }, [ready, activeEngineId, activeStreamIdx]);

  // Push Gateway JSON catalog natively into <movi-player> (ZERO Shadow DOM menu hacks!)
  useEffect(() => {
    const el = playerRef.current as any;
    if (!el || !ready || engines.length === 0) return;

    const cleanLang = (raw: string): string => {
      const cleaned = raw.split(/[·•|—/]/)[0].replace(/hdhub\w*\.?\w*/gi, '').trim();
      const code = cleaned.toLowerCase();
      if (code === 'hi' || code === 'hin' || code === 'hindi') return 'Hindi';
      if (code === 'en' || code === 'eng' || code === 'english') return 'English';
      if (code === 'ja' || code === 'jpn' || code === 'japanese') return 'Japanese';
      if (code === 'ta' || code === 'tam' || code === 'tamil') return 'Tamil';
      if (code === 'te' || code === 'tel' || code === 'telugu') return 'Telugu';
      if (code === 'ml' || code === 'mal' || code === 'malayalam') return 'Malayalam';
      if (code === 'kn' || code === 'kan' || code === 'kannada') return 'Kannada';
      if (code === 'ko' || code === 'kor' || code === 'korean') return 'Korean';
      if (code === 'zh' || code === 'chi' || code === 'chinese') return 'Chinese';
      if (code === 'es' || code === 'spa' || code === 'spanish') return 'Spanish';
      if (code === 'fr' || code === 'fre' || code === 'french') return 'French';
      if (code === 'de' || code === 'ger' || code === 'german') return 'German';
      return cleaned || raw;
    };

    const activeEng = engines.find((e) => e.engine === activeEngineId) || engines[0];
    const activeStreams = activeEng?.streams || [];
    const activeLangClean = cleanLang(String(activeStreams[activeStreamIdx]?.language || ''));
    const activeQ = String(activeStreams[activeStreamIdx]?.quality || '').trim();

    const formatRealQuality = (h: number): string => {
      if (h >= 2000) return '4K';
      if (h >= 1000) return '1080p';
      if (h >= 700) return '720p';
      if (h >= 450) return '480p';
      if (h > 0) return '360p';
      return '';
    };
    const realQLabel = formatRealQuality(actualHeight);

    // Qualities strictly filtered by current audio language (no "Auto" button — cold start is auto)
    const qualities: Array<{ label: string; index: number; active: boolean }> = [];
    const seenQ = new Set<string>();
    activeStreams.forEach((s, idx) => {
      const q = String(s.quality || '').trim();
      if (!q || /^auto$/i.test(q) || seenQ.has(q)) return;
      const sLangClean = cleanLang(String(s.language || ''));
      if (!activeLangClean || sLangClean.toLowerCase() === activeLangClean.toLowerCase()) {
        seenQ.add(q);
        const isAct = q === activeQ || idx === activeStreamIdx;
        qualities.push({
          label: isAct && realQLabel ? realQLabel : q,
          index: idx,
          active: isAct,
        });
      }
    });

    // Audio languages available on the current server (preferring current quality)
    const audios: Array<{ label: string; index: number; active: boolean }> = [];
    const seenL = new Set<string>();
    activeStreams.forEach((s, idx) => {
      const l = cleanLang(String(s.language || ''));
      if (!l || seenL.has(l.toLowerCase())) return;
      if (!activeQ || String(s.quality || '').trim().toLowerCase() === activeQ.toLowerCase()) {
        seenL.add(l.toLowerCase());
        audios.push({ label: l, index: idx, active: l.toLowerCase() === activeLangClean.toLowerCase() });
      }
    });
    activeStreams.forEach((s, idx) => {
      const l = cleanLang(String(s.language || ''));
      if (!l || seenL.has(l.toLowerCase())) return;
      seenL.add(l.toLowerCase());
      audios.push({ label: l, index: idx, active: l.toLowerCase() === activeLangClean.toLowerCase() });
    });

    if (typeof el.setSnapflixCatalog === 'function') {
      el.setSnapflixCatalog({
        servers: engines.map((e) => ({ id: e.engine, name: e.engineName })),
        activeServerId: activeEng.engine,
        qualities,
        audios,
      });
    }

    const onSelectServer = (ev: Event) => {
      const serverId = (ev as CustomEvent)?.detail?.serverId;
      if (!serverId) return;
      const targetEng = engines.find((e) => e.engine === serverId);
      if (!targetEng) return;
      if (typeof el.currentTime === 'number' && el.currentTime > 1) {
        pendingSeekRef.current = el.currentTime;
      }
      setActualHeight(0);
      setActiveEngineId(targetEng.engine);
      setActiveStreamIdx(pickAutoStreamIdx(targetEng.streams, manualQualityRef.current));
    };

    const onSelectQuality = (ev: Event) => {
      const idx = (ev as CustomEvent)?.detail?.streamIndex;
      if (typeof idx !== 'number') return;
      const pickedQ = String(activeStreams[idx]?.quality || '').trim();
      if (pickedQ && !/^auto$/i.test(pickedQ)) {
        manualQualityRef.current = pickedQ;
      }
      if (typeof el.currentTime === 'number' && el.currentTime > 1) {
        pendingSeekRef.current = el.currentTime;
      }
      setActualHeight(0);
      setActiveStreamIdx(idx);
    };

    const onSelectAudio = (ev: Event) => {
      const idx = (ev as CustomEvent)?.detail?.streamIndex;
      if (typeof idx !== 'number') return;
      if (typeof el.currentTime === 'number' && el.currentTime > 1) {
        pendingSeekRef.current = el.currentTime;
      }
      setActualHeight(0);
      setActiveStreamIdx(idx);
    };

    el.addEventListener('sf-select-server', onSelectServer);
    el.addEventListener('sf-select-quality', onSelectQuality);
    el.addEventListener('sf-select-audio', onSelectAudio);

    // Minimal visual override (SnapFlix red center play/pause ripple + compact subtitle size)
    el.style.setProperty('--movi-sub-size-mult', '0.55');
    const root: ParentNode = el.shadowRoot || el;
    if (!root.querySelector('style[data-sf-overrides="true"]')) {
      const style = document.createElement('style');
      style.setAttribute('data-sf-overrides', 'true');
      style.textContent = `
        .movi-center-play-pause,
        .movi-center-play-pause::before,
        .movi-center-icon,
        .movi-center-play,
        .movi-center-btn,
        .movi-bezel,
        .movi-flash-icon {
          background: rgba(229, 9, 20, 0.40) !important;
          background-color: rgba(229, 9, 20, 0.40) !important;
          border-color: rgba(229, 9, 20, 0.60) !important;
        }
        .movi-center-play-pause,
        .movi-center-play,
        .movi-center-btn,
        .movi-flash-icon {
          width: clamp(44px, 8vw, 72px) !important;
          height: clamp(44px, 8vw, 72px) !important;
          min-width: clamp(44px, 8vw, 72px) !important;
          min-height: clamp(44px, 8vw, 72px) !important;
          padding: 0 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }
        .movi-center-play-pause svg,
        .movi-center-play svg,
        .movi-center-btn svg,
        .movi-flash-icon svg {
          width: clamp(20px, 3.8vw, 34px) !important;
          height: clamp(20px, 3.8vw, 34px) !important;
        }
        :host([data-sf-mute-osd="true"]) [class*="osd"],
        :host([data-sf-mute-osd="true"]) [class*="toast"],
        :host([data-sf-mute-osd="true"]) .movi-bezel {
          display: none !important;
          opacity: 0 !important;
          visibility: hidden !important;
        }
        .movi-unmute-overlay,
        .movi-unmute-btn {
          left: auto !important;
          right: 24px !important;
          top: 52px !important;
        }
        .movi-quality-item[data-src="__auto__"],
        .movi-quality-item[data-track-id="-1"],
        .movi-gear-btn,
        .movi-hold-speed {
          display: none !important;
        }
        [data-sf-episodes-btn="true"] {
          transition: opacity 200ms ease !important;
        }
        .movi-controls-bar:has(.movi-controls-right.expanded) [data-sf-episodes-btn="true"] {
          opacity: 0 !important;
          pointer-events: none !important;
        }
        :host([data-sf-paused="true"]) [class*="controls"],
        :host([data-sf-paused="true"]) [class*="progress"] {
          opacity: 0 !important;
          pointer-events: none !important;
        }
        @media (max-width: 639px) and (orientation: portrait) {
          :host(:not([data-sf-fullscreen="true"])) .movi-volume-container,
          :host(:not([data-sf-fullscreen="true"])) .movi-audio-track-container,
          :host(:not([data-sf-fullscreen="true"])) .movi-subtitle-track-container,
          :host(:not([data-sf-fullscreen="true"])) .movi-settings-container,
          :host(:not([data-sf-fullscreen="true"])) .movi-aspect-container,
          :host(:not([data-sf-fullscreen="true"])) .movi-pip-container,
          :host(:not([data-sf-fullscreen="true"])) .movi-more-container,
          :host(:not([data-sf-fullscreen="true"])) .movi-more-btn,
          :host(:not([data-sf-fullscreen="true"])) .movi-controls-divider,
          :host(:not([data-sf-fullscreen="true"])) [data-sf-episodes-btn="true"],
          :host(:not([data-sf-fullscreen="true"])) .movi-time-display {
            display: none !important;
          }
          :host(:not([data-sf-fullscreen="true"])) .movi-controls-container {
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 16px 0 4px !important;
            background: linear-gradient(to top, rgba(0, 0, 0, 0.88) 0%, rgba(0, 0, 0, 0.45) 60%, transparent 100%) !important;
          }
          :host(:not([data-sf-fullscreen="true"])) .movi-controls-bar {
            padding: 2px 10px 4px !important;
            min-height: 28px !important;
            gap: 4px !important;
          }
          :host(:not([data-sf-fullscreen="true"])) .movi-progress-container,
          :host(:not([data-sf-fullscreen="true"])) [class*="progress-bar"] {
            margin: 0 0 2px 0 !important;
            padding: 0 !important;
            width: 100% !important;
            left: 0 !important;
            right: 0 !important;
          }
          :host(:not([data-sf-fullscreen="true"])) .movi-progress-track,
          :host(:not([data-sf-fullscreen="true"])) .movi-progress-bar,
          :host(:not([data-sf-fullscreen="true"])) .movi-progress-fill,
          :host(:not([data-sf-fullscreen="true"])) .movi-progress-buffered {
            height: clamp(2px, 0.45vw, 3.5px) !important;
            min-height: 2px !important;
          }
          :host(:not([data-sf-fullscreen="true"])) .movi-progress-thumb,
          :host(:not([data-sf-fullscreen="true"])) .movi-progress-handle {
            width: clamp(10px, 1.8vw, 12px) !important;
            height: clamp(10px, 1.8vw, 12px) !important;
          }
        }
        .movi-subtitle-text,
        .movi-subtitle-line {
          font-size: clamp(13px, 1.8vw, 22px) !important;
        }
        .movi-subtitle-overlay {
          bottom: 18px !important;
          top: auto !important;
          transform: translateY(13%) !important;
        }
        .movi-audio-track-list,
        .movi-subtitle-track-list,
        .movi-settings-panel,
        .movi-settings-page-body {
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
        }
        .movi-audio-track-list::-webkit-scrollbar,
        .movi-subtitle-track-list::-webkit-scrollbar,
        .movi-settings-panel::-webkit-scrollbar,
        .movi-settings-page-body::-webkit-scrollbar {
          display: none !important;
        }
      `;
      root.appendChild(style);
    }

    const cleanPopups = () => {
      requestAnimationFrame(() => {
        // Hide "Auto" row and normalize cropped widescreen heights (e.g. 804p -> 1080p, 536p -> 720p, 302p -> 360p)
        const normalizeQualityLabel = (h: number) => {
          if (h >= 1600) return '2160p';
          if (h >= 780) return '1080p';
          if (h >= 500) return '720p';
          if (h >= 340) return '480p';
          if (h >= 240) return '360p';
          return '240p';
        };
        const seenQuality = new Set<string>();
        root.querySelectorAll('.movi-quality-item').forEach((item) => {
          const elItem = item as HTMLElement;
          const labelEl = item.querySelector('.movi-quality-label') as HTMLElement | null;
          const lbl = (labelEl?.textContent || '').trim();
          if (/^auto\b/i.test(lbl)) {
            elItem.style.display = 'none';
            return;
          }
          const hm = lbl.match(/^(\d{3,4})p\b/i);
          let normKey = lbl.toLowerCase();
          if (hm && labelEl) {
            const std = normalizeQualityLabel(Number(hm[1]));
            normKey = std.toLowerCase();
            if (hm[0].toLowerCase() !== std.toLowerCase()) {
              const textNode = Array.from(labelEl.childNodes).find(
                (n) => n.nodeType === Node.TEXT_NODE && /\d{3,4}p/i.test(n.textContent || '')
              );
              if (textNode) {
                textNode.textContent = (textNode.textContent || '').replace(/\d{3,4}p/i, std);
              } else {
                labelEl.textContent = lbl.replace(/^\d{3,4}p\b/i, std);
              }
            }
          }
          if (normKey && seenQuality.has(normKey)) elItem.style.display = 'none';
          else if (normKey) {
            seenQuality.add(normKey);
            elItem.style.display = '';
          }
        });
        const seenAudio = new Set<string>();
        const seenSub = new Set<string>();
        root.querySelectorAll('.movi-audio-track-item, .movi-subtitle-track-item').forEach((item) => {
          const isAudio = item.classList.contains('movi-audio-track-item');
          const elItem = item as HTMLElement;
          const labelEl = item.querySelector(isAudio ? '.movi-audio-track-label' : '.movi-subtitle-track-label') as HTMLElement | null;
          const infoEl = item.querySelector(isAudio ? '.movi-audio-track-info' : '.movi-subtitle-track-info') as HTMLElement | null;
          if (!labelEl) return;
          const rawLabel = (labelEl.textContent || '').trim();
          if (/^(off|add subtitle)/i.test(rawLabel)) return;
          const rawInfo = (infoEl?.textContent || '').trim();
          let finalLabel = rawLabel;
          if (/hdhub/i.test(rawLabel)) {
            const lang = cleanLang(rawInfo || rawLabel);
            finalLabel = lang && !/hdhub/i.test(lang) ? lang : (isAudio ? 'Audio' : 'Subtitle');
            labelEl.textContent = finalLabel;
            if (infoEl) infoEl.style.display = 'none';
          }
          const key = finalLabel.toLowerCase();
          const seen = isAudio ? seenAudio : seenSub;
          if (seen.has(key)) elItem.style.display = 'none';
          else {
            seen.add(key);
            elItem.style.display = '';
          }
        });
      });
    };

    const onClick = (ev: Event) => {
      if (!ev.isTrusted) return;
      const target = ev.target as HTMLElement | null;
      const audioItem = target?.closest?.('.movi-audio-track-item') as HTMLElement | null;
      if (audioItem) {
        const lbl = (audioItem.querySelector('.movi-audio-track-label')?.textContent || '').trim();
        if (lbl) preferredAudioRef.current = lbl;
      }
      if (target?.closest?.('.movi-settings-btn, .movi-settings-menu, .movi-settings-page, .movi-settings-panel, .movi-audio-track-btn, .movi-subtitle-track-btn, [aria-label*="Settings" i], [aria-label*="Audio" i], [aria-label*="Subtitle" i], [aria-label*="Captions" i]')) {
        cleanPopups();
        setTimeout(cleanPopups, 150);
      }
    };
    root.addEventListener('click', onClick, true);

    // Inject Episodes button directly inside movi-player's bottom bar so it animates identically
    if (type !== 'movie' && !root.querySelector('[data-sf-episodes-btn="true"]')) {
      const settingsBtn = root.querySelector('.movi-settings-btn') as HTMLElement | null;
      const rightGroup = (settingsBtn?.closest('.movi-controls-right') as HTMLElement | null) || settingsBtn?.parentElement;
      const bottomBar = rightGroup?.parentElement;
      if (bottomBar && rightGroup) {
        bottomBar.style.position = 'relative';
        const epBtn = document.createElement('button');
        epBtn.type = 'button';
        epBtn.setAttribute('data-sf-episodes-btn', 'true');
        epBtn.style.cssText =
          'position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:6px;height:36px;padding:0 16px;border-radius:9999px;border:1px solid transparent;background:transparent;color:rgba(255,255,255,0.92);font-size:12px;font-weight:600;cursor:pointer;z-index:5;transition:background 150ms, border-color 150ms;';
        epBtn.addEventListener('mouseenter', () => {
          epBtn.style.background = 'rgba(255,255,255,0.12)';
          epBtn.style.borderColor = 'rgba(255,255,255,0.12)';
        });
        epBtn.addEventListener('mouseleave', () => {
          epBtn.style.background = 'transparent';
          epBtn.style.borderColor = 'transparent';
        });
        epBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="15" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/></svg><span>Episodes</span>`;
        epBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (onEpisodesClick) {
            onEpisodesClick();
          } else {
            setShowEpisodes((v) => !v);
            const hasParentEps = Array.isArray(episodes) && episodes.length > 0;
            if (!hasParentEps && epList.length === 0 && !epLoading) {
              setEpLoading(true);
              fetch(`/api/tmdb/tv/${tmdbId}/season/${season}`)
                .then((r) => (r.ok ? r.json() : null))
                .then((d) => {
                  if (Array.isArray(d?.episodes) && d.episodes.length > 0) {
                    setEpList(d.episodes);
                  }
                })
                .catch(() => {})
                .finally(() => setEpLoading(false));
            }
          }
        });
        bottomBar.insertBefore(epBtn, rightGroup);
      }
    }

    const syncControlsVisibility = () => {
      const btn = root.querySelector('.movi-settings-btn') as HTMLElement | null;
      const bar = (btn?.closest('[class*="controls"], [class*="bottom"]') as HTMLElement | null) || btn;
      if (!bar) return;
      const st = getComputedStyle(bar);
      const visible = parseFloat(st.opacity) > 0.9 && st.visibility !== 'hidden' && st.display !== 'none' && st.pointerEvents !== 'none';
      setShowControls(visible);

      // Fade out Episodes button while the "..." more menu (.movi-controls-right.expanded) is open
      const epBtn = root.querySelector('[data-sf-episodes-btn="true"]') as HTMLElement | null;
      if (epBtn) {
        const rightGroup = root.querySelector('.movi-controls-right') as HTMLElement | null;
        const menuOpen = Boolean(rightGroup?.classList.contains('expanded'));
        epBtn.style.transition = 'opacity 200ms ease';
        epBtn.style.opacity = menuOpen ? '0' : '1';
        epBtn.style.pointerEvents = menuOpen ? 'none' : 'auto';
      }

      // Dynamically show actual playing resolution on Quality row instead of "Auto"
      const qVal = root.querySelector('.movi-settings-row[data-page="quality"] .movi-settings-row-value') as HTMLElement | null;
      if (qVal) {
        const curTxt = (qVal.textContent || '').trim();
        if (/^auto$/i.test(curTxt) || qVal.dataset.sfDynamicQ === 'true') {
          let h = Number(el.videoHeight || root.querySelector?.('video')?.videoHeight || 0);
          if (!h) {
            const m = (root.textContent || '').match(/HLS Level:\s*Auto\s*\((\d{3,4})p\)|(\d{3,4})x(\d{3,4})/);
            if (m) h = Number(m[1] || m[3] || 0);
          }
          if (!h && typeof el.getMediaInfo === 'function') {
            try {
              const info = el.getMediaInfo();
              h = Number(info?.videoHeight || info?.height || info?.video?.height || 0);
            } catch {}
          }
          const realLabel =
            h >= 2000 ? '4K' : h >= 1000 ? '1080p' : h >= 700 ? '720p' : h >= 450 ? '480p' : h >= 300 ? '360p' : h > 0 ? '240p' : '';
          if (realLabel && curTxt !== realLabel) {
            qVal.textContent = realLabel;
            qVal.dataset.sfDynamicQ = 'true';
          }
        }
      }
    };
    const syncTimer = setInterval(syncControlsVisibility, 50);

    // Keep React overlays (Back, Title, Watermark, Pause) visible in Fullscreen
    const onFsClick = (ev: Event) => {
      const target = ev.target as HTMLElement | null;
      if (target?.closest?.('.movi-fullscreen-btn, [aria-label*="Fullscreen" i], [part~="fullscreen-button"]')) {
        ev.stopPropagation();
        ev.preventDefault();
        if (document.fullscreenElement) {
          (screen.orientation as any)?.unlock?.();
          document.exitFullscreen().catch(() => {});
        } else if (containerRef.current?.requestFullscreen) {
          containerRef.current
            .requestFullscreen()
            .then(() => {
              (screen.orientation as any)?.lock?.('landscape')?.catch?.(() => {});
            })
            .catch(() => {});
        }
      }
    };
    root.addEventListener('click', onFsClick, true);

    return () => {
      el.removeEventListener('sf-select-server', onSelectServer);
      el.removeEventListener('sf-select-quality', onSelectQuality);
      el.removeEventListener('sf-select-audio', onSelectAudio);
      root.removeEventListener('click', onClick, true);
      root.removeEventListener('click', onFsClick, true);
      clearInterval(syncTimer);
    };
  }, [ready, engines, activeEngineId, activeStreamIdx, actualHeight]);

  useEffect(() => {
    const el = playerRef.current as any;
    if (!el) return;
    const onFsChange = () => {
      if (document.fullscreenElement) {
        el.setAttribute('data-sf-fullscreen', 'true');
      } else {
        el.removeAttribute('data-sf-fullscreen');
        (screen.orientation as any)?.unlock?.();
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [ready]);

  useEffect(() => {
    const el = playerRef.current as any;
    if (!el) return;
    if (showPauseOverlay) el.setAttribute('data-sf-paused', 'true');
    else el.removeAttribute('data-sf-paused');
  }, [showPauseOverlay]);

  // Show Pause Screen only after 5s of idle pause (resets on mouse/click/open menus)
  useEffect(() => {
    if (!isPaused || showEpisodes) {
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
      setShowPauseOverlay(false);
      return;
    }

    const schedulePauseOverlay = () => {
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = setTimeout(() => {
        const el = playerRef.current as any;
        if (!el || (typeof el.readyState === 'number' && el.readyState < 3)) {
          schedulePauseOverlay();
          return;
        }
        const root: ParentNode | null = el?.shadowRoot || el || null;
        const menuOpen = root?.querySelector('.movi-settings-menu.is-open, .movi-audio-track-menu.is-open, .movi-subtitle-track-menu.is-open');
        if (menuOpen) {
          schedulePauseOverlay();
          return;
        }
        setShowPauseOverlay(true);
      }, 10000);
    };

    const onActivity = () => {
      setShowPauseOverlay(false);
      schedulePauseOverlay();
    };

    schedulePauseOverlay();
    const container = containerRef.current;
    container?.addEventListener('mousedown', onActivity);
    container?.addEventListener('keydown', onActivity);

    return () => {
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
      container?.removeEventListener('mousedown', onActivity);
      container?.removeEventListener('keydown', onActivity);
    };
  }, [isPaused, showEpisodes]);

  // Fetch AniList season counts ONLY for grouping when a single TMDB season holds >12 episodes
  useEffect(() => {
    if (!showEpisodes || type === 'movie' || !title || epList.length <= 12) return;
    const tmdbSeasons = new Set(epList.map((e) => e.season_number ?? season));
    if (tmdbSeasons.size > 1 || aniSeasons.length > 0) return;
    let cancelled = false;
    fetch(`/api/anime/seasons?title=${encodeURIComponent(title)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && Array.isArray(d?.seasons) && d.seasons.length >= 2) {
          setAniSeasons(d.seasons);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [showEpisodes, type, title, epList, season, aniSeasons.length]);

  // Keep episode list synced from parent (supports episode-group split shows like 220542)
  // or fetched from TMDB when season changes so Next Episode popup always has metadata.
  useEffect(() => {
    if (type === 'movie' || !tmdbId) return;
    if (Array.isArray(episodes) && episodes.length > 0) {
      setEpList(episodes as any);
      return;
    }
    let cancelled = false;
    fetch(`/api/tmdb/tv/${tmdbId}/season/${season}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && Array.isArray(d?.episodes)) {
          setEpList(d.episodes);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [type, tmdbId, season, episodes]);

  // Resolve the true next episode (same season, OR next season E1, OR parent fallback, OR null if series ended)
  useEffect(() => {
    if (type === 'movie' || !tmdbId) {
      setNextEpTarget(null);
      return;
    }
    const effectiveList = Array.isArray(episodes) && episodes.length > 0 ? (episodes as any[]) : epList;
    const today = new Date().toISOString().slice(0, 10);
    const nextNum = Number(episode) + 1;
    const sameSeasonNext = effectiveList.find(
      (e) => e.episode_number === nextNum && (!e.air_date || e.air_date <= today)
    );
    if (sameSeasonNext) {
      setNextEpTarget({
        season,
        episode: sameSeasonNext.episode_number,
        name: sameSeasonNext.name || `Episode ${sameSeasonNext.episode_number}`,
        still_path: sameSeasonNext.still_path,
      });
      return;
    }

    // Current episode is the last released episode of this season -> check Season + 1 Episode 1
    let cancelled = false;
    fetch(`/api/tmdb/tv/${tmdbId}/season/${season + 1}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return;
        const eps = Array.isArray(d?.episodes) ? d.episodes : [];
        const firstReleased = eps.find((e: any) => !e.air_date || e.air_date <= today);
        if (firstReleased) {
          setNextEpTarget({
            season: season + 1,
            episode: firstReleased.episode_number || 1,
            name: firstReleased.name || `Episode ${firstReleased.episode_number || 1}`,
            still_path: firstReleased.still_path,
          });
        } else if (hasNextEpisode) {
          // Episode-group split season boundary fallback (TMDB has no season + 1 endpoint)
          setNextEpTarget({
            season: season + 1,
            episode: 1,
            name: `Episode 1`,
          });
        } else {
          setNextEpTarget(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          if (hasNextEpisode) {
            setNextEpTarget({
              season: season + 1,
              episode: 1,
              name: `Episode 1`,
            });
          } else {
            setNextEpTarget(null);
          }
        }
      });
    return () => {
      cancelled = true;
    };
  }, [type, tmdbId, season, episode, epList, episodes, hasNextEpisode]);

  // Reset next-episode popup whenever season/episode changes
  useEffect(() => {
    setNextEpCountdown(null);
    nextEpDismissedRef.current = null;
    setOverlaySeason(season);
  }, [season, episode]);

  const handleSelectOverlaySeason = useCallback(
    (seasonNum: number) => {
      setOverlaySeason(seasonNum);
      const fromAll = allSeasons?.find((s) => s.season_number === seasonNum);
      if (Array.isArray(fromAll?.episodes) && fromAll.episodes.length > 0) return;
      if (seasonNum === season && Array.isArray(episodes) && episodes.length > 0) return;
      if (overlaySeasonCache[seasonNum]?.length) return;
      if (!tmdbId) return;
      setOverlaySeasonLoading(true);
      fetch(`/api/tmdb/tv/${tmdbId}/season/${seasonNum}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (Array.isArray(d?.episodes) && d.episodes.length > 0) {
            setOverlaySeasonCache((prev) => ({ ...prev, [seasonNum]: d.episodes }));
          }
        })
        .catch(() => {})
        .finally(() => setOverlaySeasonLoading(false));
    },
    [allSeasons, season, episodes, overlaySeasonCache, tmdbId]
  );

  // Next Episode 10s countdown + autoplay (strictly obeys autoPlay toggle & nextEpTarget)
  useEffect(() => {
    if (type === 'movie' || !autoPlay || !nextEpTarget) {
      setNextEpCountdown(null);
      return;
    }
    const epKey = `${season}-${episode}`;

    const goToNextEpisode = () => {
      setNextEpCountdown(null);
      if (onSelectEpisode) {
        onSelectEpisode(nextEpTarget.season, nextEpTarget.episode);
      } else if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        const parts = url.pathname.split('/');
        if (parts.length >= 5 && (parts[2] === 'tv' || parts[2] === 'anime')) {
          parts[parts.length - 2] = String(nextEpTarget.season);
          parts[parts.length - 1] = String(nextEpTarget.episode);
          url.pathname = parts.join('/');
          window.location.href = url.toString();
        } else {
          url.searchParams.set('season', String(nextEpTarget.season));
          url.searchParams.set('episode', String(nextEpTarget.episode));
          window.location.href = url.toString();
        }
      }
    };

    const checkTime = () => {
      const el = playerRef.current as any;
      if (!el || nextEpDismissedRef.current === epKey) return;
      const root = el.shadowRoot as ShadowRoot | null;
      const video = (root?.querySelector?.('video') || el) as HTMLVideoElement;
      const slider = root?.querySelector?.('[role="slider"][aria-label="Seek"]') as HTMLElement | null;
      const dur = Number(
        el.duration ||
        video?.duration ||
        slider?.getAttribute('aria-valuemax') ||
        0
      );
      const cur = Number(
        el.currentTime ||
        video?.currentTime ||
        slider?.getAttribute('aria-valuenow') ||
        0
      );
      if (!Number.isFinite(dur) || dur <= 30) return;
      const remaining = dur - cur;
      // Pre-resolve next episode in the background 20s before end for 0s switch
      if (remaining <= 20 && remaining > 0 && nextEpTarget) {
        const nextKey = `${nextEpTarget.season}-${nextEpTarget.episode}`;
        if (nextEpPrefetchedRef.current !== nextKey && tmdbId) {
          nextEpPrefetchedRef.current = nextKey;
          const q = new URLSearchParams({
            tmdbId: String(tmdbId),
            type: type === 'anime' ? 'tv' : type,
            season: String(nextEpTarget.season),
            episode: String(nextEpTarget.episode),
          });
          fetch(`https://api.snapflix.indevs.in/api/provider/resolve?${q.toString()}`).catch(() => {});
        }
      }
      if (remaining <= 10 && remaining > 0.2) {
        setNextEpCountdown(Math.max(0, remaining));
      } else if (remaining <= 0.2 && cur > 30) {
        setNextEpCountdown(0);
        if (nextEpDismissedRef.current !== epKey) {
          goToNextEpisode();
        }
      } else if (remaining > 10) {
        setNextEpCountdown(null);
      }
    };

    const poll = window.setInterval(checkTime, 500);
    return () => {
      window.clearInterval(poll);
    };
  }, [type, season, episode, nextEpTarget, autoPlay, onSelectEpisode]);

  // Keyboard ArrowRight/ArrowLeft ±10s, Double-tap left/right ±10s, Press-and-hold 2× speed
  useEffect(() => {
    const getVideo = (): HTMLVideoElement | null => {
      const el = playerRef.current as any;
      if (!el) return null;
      return (el.shadowRoot?.querySelector?.('video') || el) as HTMLVideoElement;
    };

    const setPlaybackSpeed = (rate: number) => {
      const el = playerRef.current as any;
      if (!el) return;
      try {
        const video = el.shadowRoot?.querySelector?.('video') as HTMLVideoElement | null;
        if (video) video.playbackRate = rate;
        if (typeof el.player?.setPlaybackRate === 'function') el.player.setPlaybackRate(rate);
        else if (typeof el.setPlaybackRate === 'function') el.setPlaybackRate(rate);
        else el.playbackRate = rate;
      } catch {}
      try {
        const speedIcon = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>`;
        if (typeof el.showOSD === 'function') {
          el.showOSD(speedIcon, `${rate}x`);
        }
      } catch {}
    };

    const flashSeek = (delta: number, side: 'left' | 'right') => {
      const el = playerRef.current as any;
      if (!el) return;
      const root = el.shadowRoot as ShadowRoot | null;
      const video = (root?.querySelector?.('video') || null) as HTMLVideoElement | null;
      const slider = root?.querySelector?.('[role="slider"][aria-label="Seek"]') as HTMLElement | null;

      const cur = Number(
        el.currentTime ||
        el.player?.getCurrentTime?.() ||
        video?.currentTime ||
        slider?.getAttribute('aria-valuenow') ||
        0
      );
      const dur = Number(
        el.duration ||
        el.player?.getDuration?.() ||
        video?.duration ||
        slider?.getAttribute('aria-valuemax') ||
        Infinity
      );
      const next = Math.max(0, Math.min(Number.isFinite(dur) && dur > 0 ? dur : Infinity, cur + delta));

      try {
        if (typeof el.seek === 'function') {
          el.seek(next);
        } else if (typeof el.player?.seek === 'function') {
          el.player.seek(next);
        } else if (video) {
          video.currentTime = next;
        } else {
          el.currentTime = next;
        }
      } catch {
        try {
          if (video) video.currentTime = next;
          else el.currentTime = next;
        } catch {}
      }

      setSeekToast({ text: delta > 0 ? '+10s' : '-10s', side });
      if (seekToastTimerRef.current) window.clearTimeout(seekToastTimerRef.current);
      seekToastTimerRef.current = window.setTimeout(() => setSeekToast(null), 650);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        flashSeek(10, 'right');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        flashSeek(-10, 'left');
      } else if (e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        wasSpaceHoldRef.current = false;
        if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = window.setTimeout(() => {
          wasSpaceHoldRef.current = true;
          const video = getVideo();
          prevRateRef.current = Number(video?.playbackRate || (playerRef.current as any)?.playbackRate || 1);
          setPlaybackSpeed(2);
          setIsSpeed2x(true);
        }, 320);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        if (holdTimerRef.current) {
          window.clearTimeout(holdTimerRef.current);
          holdTimerRef.current = null;
        }
        if (wasSpaceHoldRef.current) {
          wasSpaceHoldRef.current = false;
          setPlaybackSpeed(prevRateRef.current || 1);
          setIsSpeed2x(false);
        } else {
          // Short tap Spacebar -> click movi-player's native play/pause button
          const el = playerRef.current as any;
          const playBtn = el?.shadowRoot?.querySelector?.('.movi-play-pause') as HTMLElement | null;
          if (playBtn) {
            playBtn.click();
          } else if (typeof el?.play === 'function' && typeof el?.pause === 'function') {
            if (el.paused) el.play();
            else el.pause();
          }
        }
      }
    };

    const container = containerRef.current;
    const isInteractive = (target: EventTarget | null) => {
      const node = target as HTMLElement | null;
      if (!node || typeof node.closest !== 'function') return false;
      return Boolean(node.closest('button, a, input, [role="slider"], .movi-settings-menu, .movi-controls-bar'));
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (isInteractive(e.composedPath?.()[0] || e.target)) return;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const side: 'left' | 'right' = e.clientX - rect.left < rect.width / 2 ? 'left' : 'right';

      // Press & hold -> 2x speed (unified OSD.speed toast on both phone & PC)
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = window.setTimeout(() => {
        const video = getVideo();
        prevRateRef.current = Number(video?.playbackRate || (playerRef.current as any)?.playbackRate || 1);
        setPlaybackSpeed(2);
        setIsSpeed2x(true);
      }, 320);

      // Double-tap left/right -> -10s / +10s (cancel pending single-tap so it NEVER pauses/plays)
      const now = Date.now();
      if (lastTapRef.current && now - lastTapRef.current.time < 280 && lastTapRef.current.side === side) {
        if (holdTimerRef.current) {
          window.clearTimeout(holdTimerRef.current);
          holdTimerRef.current = null;
        }
        if (singleTapTimerRef.current) {
          window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastTapRef.current = null;
        suppressClickUntilRef.current = now + 450;
        e.preventDefault();
        e.stopPropagation();
        flashSeek(side === 'right' ? 10 : -10, side);
      } else {
        lastTapRef.current = { time: now, side };
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (isInteractive(e.composedPath?.()[0] || e.target)) return;
      if (Date.now() < suppressClickUntilRef.current) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      // Delay single-tap play/pause by 240ms so a double-tap never pauses on tap #1
      e.preventDefault();
      e.stopPropagation();
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
        return;
      }
      singleTapTimerRef.current = window.setTimeout(() => {
        singleTapTimerRef.current = null;
        const el = playerRef.current as any;
        const playBtn = el?.shadowRoot?.querySelector?.('.movi-play-pause') as HTMLElement | null;
        if (playBtn) {
          playBtn.click();
        } else if (typeof el?.play === 'function' && typeof el?.pause === 'function') {
          if (el.paused) el.play();
          else el.pause();
        }
      }, 240);
    };

    const endHold = () => {
      if (holdTimerRef.current) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      if (isSpeed2x) {
        setPlaybackSpeed(prevRateRef.current || 1);
        setIsSpeed2x(false);
      }
    };

    const blockDblClick = (e: MouseEvent) => {
      if (isInteractive(e.composedPath?.()[0] || e.target)) return;
      e.preventDefault();
      e.stopPropagation();
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    container?.addEventListener('dblclick', blockDblClick, true);
    container?.addEventListener('click', onClickCapture, true);
    container?.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', endHold);
    window.addEventListener('pointercancel', endHold);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      container?.removeEventListener('dblclick', blockDblClick, true);
      container?.removeEventListener('click', onClickCapture, true);
      container?.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', endHold);
      window.removeEventListener('pointercancel', endHold);
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
      if (seekToastTimerRef.current) window.clearTimeout(seekToastTimerRef.current);
    };
  }, [isSpeed2x]);

  const handleMouseMove = () => {};

  // Disable context menu on mobile portrait (mouse cursor & normal events stay intact)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const blockContextMenu = (e: Event) => {
      if (window.innerWidth <= 768) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    el.addEventListener('contextmenu', blockContextMenu, true);
    return () => {
      el.removeEventListener('contextmenu', blockContextMenu, true);
    };
  }, []);

  const handleResume = () => {
    const el = playerRef.current as any;
    if (el && typeof el.play === 'function') el.play();
    setIsPaused(false);
  };

  const activeEngine = engines.find((e) => e.engine === activeEngineId) || engines[0];
  const activeStream = activeEngine?.streams?.[activeStreamIdx] || activeEngine?.streams?.[0];

  // Distinct qualities for the currently active server
  const qualityOptions = useMemo(() => {
    const streams = activeEngine?.streams || [];
    const seen = new Map<string, number>();
    streams.forEach((s, idx) => {
      const q = (s.quality || 'Auto').trim();
      if (!seen.has(q)) seen.set(q, idx);
    });
    return Array.from(seen.entries()).map(([label, index]) => ({ label, index }));
  }, [activeEngine]);

  const rawStreamUrl = activeStream?.link || activeStream?.url || '';
  const needsProxy =
    rawStreamUrl &&
    !rawStreamUrl.includes('/api/proxy/stream') &&
    (rawStreamUrl.includes('pixeldrain.') || rawStreamUrl.includes('r2.cloudflarestorage.com'));
  const streamUrl = needsProxy
    ? `https://api.snapflix.indevs.in/api/proxy/stream?url=${encodeURIComponent(rawStreamUrl)}`
    : rawStreamUrl;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className={`relative bg-[#0E0E12] text-white overflow-hidden select-none ${className}`}
      style={
        {
          '--movi-accent': '#E50914',
          '--movi-accent-color': '#E50914',
          '--movi-primary': '#E50914',
          '--movi-progress-color': '#E50914',
          '--movi-sub-size-mult': '0.6',
        } as React.CSSProperties
      }
    >
      {/* SnapFlix Corner Watermark (subtle, always visible on right side) */}
      <div className="pointer-events-none absolute top-2 right-2.5 sm:top-5 sm:right-6 z-40 flex items-center gap-1 sm:gap-1.5 opacity-45">
        <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-[#E50914]" />
        <span className="text-[9px] sm:text-[11px] font-bold tracking-[0.16em] sm:tracking-[0.22em] uppercase drop-shadow">
          <span className="text-[#E50914]">Snap</span>
          <span className="text-white">Flix</span>
        </span>
      </div>

      {/* Auto-hiding Top Overlay: Back + Stacked Title/Subtitle */}
      <div
        className={`pointer-events-none absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-2 sm:px-5 pt-[9px] sm:pt-5 pb-4 sm:pb-10 bg-gradient-to-b from-black/80 via-black/35 to-transparent transition-opacity duration-200 ${showControls || isPaused || showServers ? 'opacity-100' : 'opacity-0'
          }`}
      >
        <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
          <button
            onClick={() => {
              const doc = document as any;
              const isFs = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
              if (isFs) {
                try {
                  if (doc.exitFullscreen) doc.exitFullscreen().catch(() => {});
                  else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
                } catch {}
                try {
                  (screen.orientation as any)?.unlock?.();
                } catch {}
                return;
              }
              if (onBack) onBack();
              else if (typeof window !== 'undefined') window.history.back();
            }}
            aria-label="Back"
            className={`${showControls || isPaused || showServers ? 'pointer-events-auto' : 'pointer-events-none'} flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center text-white/90 hover:text-white active:scale-90 transition drop-shadow`}
          >
            <svg className="h-5 w-5 sm:h-6 sm:w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
          </button>
          {!showPauseOverlay && (
            <div className="min-w-0 flex flex-col justify-center">
              {title && (
                <h1 className="text-xs sm:text-lg font-extrabold uppercase tracking-wide text-white truncate max-w-[46vw] sm:max-w-[55vw] leading-tight drop-shadow">
                  {title}
                </h1>
              )}
              {(subtitle || type !== 'movie') && (
                <p className="text-[10px] sm:text-sm font-medium text-white/75 truncate max-w-[46vw] sm:max-w-[55vw] leading-tight mt-0.5">
                  {subtitle || `S${season} E${episode}`}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Seek ±10s indicator (2× toast is handled natively by movi-player OSD) */}
      {seekToast && (
        <div
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 z-40 rounded-full bg-black/70 border border-white/15 px-3.5 py-1.5 text-sm font-extrabold text-white backdrop-blur-md shadow-lg ${
            seekToast.side === 'left' ? 'left-[14%]' : 'right-[14%]'
          }`}
        >
          {seekToast.text}
        </div>
      )}

      {/* SnapFlix Theme Next Episode Popup (bottom-right, 10s before end) */}
      {type !== 'movie' && autoPlay && nextEpCountdown !== null && nextEpTarget && (() => {
        const nextThumb = nextEpTarget.still_path ? `https://image.tmdb.org/t/p/w300${nextEpTarget.still_path}` : poster;
        const pct = Math.min(100, Math.max(0, ((10 - nextEpCountdown) / 10) * 100));
        const triggerNext = () => {
          setNextEpCountdown(null);
          if (onSelectEpisode) {
            onSelectEpisode(nextEpTarget.season, nextEpTarget.episode);
          } else if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            const parts = url.pathname.split('/');
            if (parts.length >= 5 && (parts[2] === 'tv' || parts[2] === 'anime')) {
              parts[parts.length - 2] = String(nextEpTarget.season);
              parts[parts.length - 1] = String(nextEpTarget.episode);
              url.pathname = parts.join('/');
              window.location.href = url.toString();
            } else {
              url.searchParams.set('season', String(nextEpTarget.season));
              url.searchParams.set('episode', String(nextEpTarget.episode));
              window.location.href = url.toString();
            }
          }
        };
        return (
          <div className="absolute right-[2px] bottom-14 sm:bottom-20 z-50 w-[260px] sm:w-[320px] overflow-hidden rounded-xl border border-[#E50914]/40 bg-[#0B0B0F]/92 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.8),0_0_20px_rgba(229,9,20,0.18)]">
            <div className="h-[2px] w-full bg-gradient-to-r from-[#E50914] via-[#E50914]/60 to-transparent" />
            <div className="flex items-center gap-3 p-2.5 sm:p-3">
              {nextThumb && (
                <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-white/10 ring-1 ring-white/10">
                  <img src={nextThumb} alt={nextEpTarget.name} className="h-full w-full object-cover" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/65">
                  Next episode in <span className="text-[#E50914]">{Math.max(0, Math.ceil(nextEpCountdown))}s</span>
                </p>
                <h4 className="text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                  {nextEpTarget.name}
                </h4>
                <p className="text-[10px] sm:text-xs font-semibold text-white/55">
                  S{nextEpTarget.season} E{nextEpTarget.episode}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 px-2.5 pb-2.5 sm:px-3 sm:pb-3">
              <button
                type="button"
                onClick={triggerNext}
                className="relative flex-1 overflow-hidden rounded-lg bg-white/10 border border-[#E50914]/40 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#E50914]/25 transition"
              >
                <span
                  className="absolute inset-y-0 left-0 bg-[#E50914] transition-all duration-1000 ease-linear"
                  style={{ width: `${pct}%` }}
                />
                <span className="relative z-10 flex items-center justify-center gap-1.5 drop-shadow">
                  <span>▶</span> Play Now
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  nextEpDismissedRef.current = `${season}-${episode}`;
                  setNextEpCountdown(null);
                }}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/15 hover:text-white transition"
              >
                Cancel
              </button>
            </div>
          </div>
        );
      })()}

      {/* Full-screen Blurred Glass Episodes Overlay (Matching NativeWebPlayer) */}
      {type !== 'movie' && showEpisodes && (
        <div
          className="absolute inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-xl p-6 sm:p-10"
          onClick={() => setShowEpisodes(false)}
        >
          <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col min-h-0" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between pb-6">
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-6 w-1 rounded-full bg-[#E50914] shadow-[0_0_10px_#E50914]" />
                <h2 className="text-2xl font-extrabold text-white tracking-tight">Episodes</h2>
                {title && <span className="text-base font-medium text-white/60 truncate">{title}</span>}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setAutoPlay((v) => !v)}
                  className="flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/10 transition"
                >
                  <span className="text-[#E50914]">▶</span>
                  <span>Auto play</span>
                  <span className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${autoPlay ? 'bg-[#E50914]' : 'bg-white/20'}`}>
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${autoPlay ? 'translate-x-4' : 'translate-x-1'}`} />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowEpisodes(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white transition"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Body: Left season/chunk selector + Right episode cards */}
            {(() => {
              const hasMultiSeasons = Array.isArray(allSeasons) && allSeasons.length > 1;
              const selectedSeasonObj = hasMultiSeasons
                ? allSeasons.find((s) => s.season_number === overlaySeason)
                : undefined;
              const activeSeasonRawEps = hasMultiSeasons
                ? Array.isArray(selectedSeasonObj?.episodes) && selectedSeasonObj.episodes.length > 0
                  ? (selectedSeasonObj.episodes as any[])
                  : overlaySeason === season && Array.isArray(episodes) && episodes.length > 0
                  ? (episodes as any[])
                  : overlaySeasonCache[overlaySeason] || (overlaySeason === season ? epList : [])
                : Array.isArray(episodes) && episodes.length > 0
                ? (episodes as any[])
                : epList;
              const displayEpList = activeSeasonRawEps;
              const isShowingMultiLoading = overlaySeasonLoading && displayEpList.length === 0;
              if ((epLoading || isShowingMultiLoading) && displayEpList.length === 0 && !hasMultiSeasons) {
                return <div className="flex-1 flex items-center justify-center text-sm text-white/60">Loading episodes...</div>;
              }
              if (displayEpList.length === 0 && !hasMultiSeasons) {
                return <div className="flex-1 flex items-center justify-center text-sm text-white/60">No episodes found.</div>;
              }
              return (
              (() => {
                const today = new Date().toISOString().slice(0, 10);
                const releasedEps = displayEpList.filter((e) => !e.air_date || e.air_date <= today);
                const seasons = Array.from(new Set(releasedEps.map((e) => e.season_number ?? season))).sort((a, b) => a - b);
                type EpItem = (typeof releasedEps)[number];
                type EpGroup = { label: string; displaySeason?: number; offset: number; count: number; items: EpItem[] };
                const groups: EpGroup[] =
                  seasons.length > 1
                    ? seasons.map((s) => {
                        const items = releasedEps.filter((e) => (e.season_number ?? season) === s);
                        return { label: `Season ${s}`, displaySeason: s, offset: 0, count: items.length, items };
                      })
                    : aniSeasons.length >= 2
                    ? (() => {
                        const out: EpGroup[] = [];
                        let cursor = 0;
                        for (const s of aniSeasons) {
                          if (cursor >= releasedEps.length) break;
                          const items = releasedEps.slice(cursor, cursor + s.episodes);
                          if (items.length > 0) {
                            out.push({ label: `Season ${s.season}`, displaySeason: s.season, offset: cursor, count: items.length, items });
                          }
                          cursor += s.episodes;
                        }
                        if (cursor < releasedEps.length) {
                          const items = releasedEps.slice(cursor);
                          const nextS = out.length + 1;
                          out.push({ label: `Season ${nextS}`, displaySeason: nextS, offset: cursor, count: items.length, items });
                        }
                        return out;
                      })()
                    : (() => {
                        const size = 24;
                        const out: EpGroup[] = [];
                        for (let i = 0; i < releasedEps.length; i += size) {
                          const items = releasedEps.slice(i, i + size);
                          const start = items[0]?.episode_number ?? i + 1;
                          const end = items[items.length - 1]?.episode_number ?? i + items.length;
                          out.push({ label: `${start}-${end}`, offset: i, count: items.length, items });
                        }
                        return out;
                      })();
                const safeIdx = Math.min(activeEpGroup, Math.max(0, groups.length - 1));
                const activeGroup = groups[safeIdx];
                const visibleEps = hasMultiSeasons ? releasedEps : (activeGroup?.items ?? releasedEps);
                return (
              <div className="flex flex-1 flex-col sm:flex-row gap-4 sm:gap-6 min-h-0">
                <div className="flex sm:flex-col gap-2 sm:w-44 shrink-0 overflow-x-auto sm:overflow-y-auto pb-1 sm:pb-0">
                  {hasMultiSeasons
                    ? allSeasons!.map((s) => {
                        const isActiveSeason = s.season_number === overlaySeason;
                        const epCount =
                          Array.isArray(s.episodes) && s.episodes.length > 0
                            ? s.episodes.filter((e) => !e.air_date || e.air_date <= today).length
                            : s.episode_count;
                        return (
                          <button
                            key={s.season_number}
                            type="button"
                            onClick={() => handleSelectOverlaySeason(s.season_number)}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-semibold shrink-0 transition ${
                              isActiveSeason
                                ? 'border-[#E50914]/70 bg-[#E50914]/15 text-white'
                                : 'border-white/10 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span className="truncate">{s.name || `Season ${s.season_number}`}</span>
                            {epCount ? <span className="text-white/50 shrink-0">{epCount} Eps</span> : null}
                          </button>
                        );
                      })
                    : groups.map((g, idx) => (
                        <button
                          key={g.label}
                          type="button"
                          onClick={() => setActiveEpGroup(idx)}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-semibold shrink-0 transition ${
                            idx === safeIdx
                              ? 'border-[#E50914]/70 bg-[#E50914]/15 text-white'
                              : 'border-white/10 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span>{g.label}</span>
                          <span className="text-white/50">{g.count} Eps</span>
                        </button>
                      ))}
                </div>
                <div className="flex-1 overflow-y-auto pr-1 space-y-3">
                  {isShowingMultiLoading ? (
                    <div className="flex h-full items-center justify-center text-sm text-white/60">
                      Loading Season {overlaySeason}...
                    </div>
                  ) : visibleEps.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-sm text-white/60">
                      No released episodes found for Season {overlaySeason}.
                    </div>
                  ) : (
                    visibleEps.map((ep, epIdx) => {
                      const epSeason = hasMultiSeasons ? overlaySeason : (ep.season_number ?? season);
                      const isCurrent = ep.episode_number === episode && epSeason === season;
                      const labelText = hasMultiSeasons
                        ? `S${epSeason} E${ep.episode_number}`
                        : activeGroup?.displaySeason != null && seasons.length === 1
                        ? `S${activeGroup.displaySeason} E${epIdx + 1}`
                        : seasons.length > 1 || ep.episode_number <= 24
                        ? `S${epSeason} E${ep.episode_number}`
                        : `Ep ${ep.episode_number}`;
                      const thumb = ep.still_path ? `https://image.tmdb.org/t/p/w300${ep.still_path}` : poster;
                      return (
                      <button
                        key={`${epSeason}-${ep.episode_number}`}
                        type="button"
                        onClick={() => {
                          setShowEpisodes(false);
                          if (onSelectEpisode) {
                            onSelectEpisode(epSeason, ep.episode_number);
                          } else if (typeof window !== 'undefined') {
                            const url = new URL(window.location.href);
                            url.searchParams.set('episode', String(ep.episode_number));
                            window.location.href = url.toString();
                          }
                        }}
                        className={`w-full flex items-center gap-4 rounded-xl p-3 text-left transition ${
                          isCurrent
                            ? 'bg-white/10 border border-white/25'
                            : 'bg-white/[0.03] hover:bg-white/[0.08] border border-transparent'
                        }`}
                      >
                        <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-lg bg-black/50">
                          {thumb && <img src={thumb} alt={ep.name} className="h-full w-full object-cover" />}
                          <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                            <span className={`flex h-9 w-9 items-center justify-center rounded-full shadow-lg ${isCurrent ? 'bg-[#E50914] text-white' : 'bg-white text-black'}`}>
                              ▶
                            </span>
                          </div>
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <h3 className="text-sm sm:text-base font-bold text-white truncate">
                            {ep.name || `Episode ${ep.episode_number}`}
                          </h3>
                          <div className="flex items-center gap-2 text-xs text-white/60">
                            <span>{labelText}</span>
                            {ep.runtime ? <span>• {ep.runtime}m</span> : null}
                            {isCurrent && (
                              <span className="rounded bg-[#E50914] px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                PLAYING
                              </span>
                            )}
                          </div>
                          {ep.overview && (
                            <p className="text-xs text-white/55 line-clamp-2 leading-relaxed">
                              {ep.overview}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })
                  )}
                </div>
              </div>
                );
              })()
              );
            })()}
          </div>
        </div>
      )}

      {/* Pause Screen Overlay (Exact NativeWebPlayer Style with smooth fade, 5s idle pause, responsive) */}
      {!loading && !error && (
        <div
          className={`absolute inset-0 z-20 flex flex-col justify-center bg-gradient-to-r from-black/95 via-black/80 to-black/50 px-5 sm:px-14 lg:px-20 xl:px-24 pb-4 sm:pb-10 transition-opacity duration-700 ease-in-out ${
            showPauseOverlay ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="max-w-xl lg:max-w-2xl space-y-2.5 sm:space-y-4 lg:space-y-5 xl:space-y-6">
            <p className="text-[10px] sm:text-xs font-semibold tracking-[0.2em] uppercase text-white/60">
              YOU&apos;RE WATCHING
            </p>
            {logoPath ? (
              <img
                src={`https://image.tmdb.org/t/p/w500${logoPath}`}
                alt={title}
                className="max-h-10 sm:max-h-24 md:max-h-28 w-auto object-contain drop-shadow-lg"
              />
            ) : (
              <h2 className="text-xl sm:text-3xl md:text-5xl font-extrabold tracking-tight text-white drop-shadow leading-tight">
                {title}
              </h2>
            )}
            {(() => {
              const epName =
                episodeTitle ||
                episodes?.find((ep) => ep.episode_number === episode)?.name ||
                '';
              const epLine =
                type !== 'movie'
                  ? `S${season} \u00B7 E${episode}${epName ? ` \u00B7 ${epName}` : ''}`
                  : subtitle || '';
              return epLine ? (
                <p className="text-sm sm:text-lg font-bold text-white tracking-tight">
                  {epLine}
                </p>
              ) : null;
            })()}
            {overview && (
              <p
                className="hidden sm:block text-xs sm:text-sm text-white/70 line-clamp-3 max-w-lg leading-relaxed"
                style={{
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {overview}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-1 sm:pt-3">
              <button
                onClick={handleResume}
                className="rounded-full bg-white px-4 py-1.5 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-bold text-black hover:bg-white/90 transition shadow-lg flex items-center gap-1.5 sm:gap-2"
              >
                <span>▶</span>
                <span>Resume</span>
              </button>
              {type !== 'movie' && (
                <button
                  onClick={() => {
                    if (onNextEpisode) {
                      onNextEpisode();
                    } else if (typeof window !== 'undefined') {
                      const url = new URL(window.location.href);
                      url.searchParams.set('episode', String(episode + 1));
                      window.location.href = url.toString();
                    }
                  }}
                  className="rounded-full bg-white/10 border border-white/20 px-3.5 py-1.5 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition flex items-center gap-1.5 sm:gap-2 backdrop-blur-sm"
                >
                  <span>⏭</span>
                  <span>Next Episode</span>
                </button>
              )}
              <span className="hidden sm:inline text-xs text-white/45 pl-1">Press Space to play</span>
            </div>
          </div>
        </div>
      )}

      {/* Player Surface */}
      {(loading || isPrebuffering) && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-black/40">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#E50914] border-t-transparent" />
          {isPrebuffering && (
            <span className="text-xs font-medium text-white/75">Buffering stream...</span>
          )}
        </div>
      )}

      {!loading && error && (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-red-400 font-semibold">{error}</p>
        </div>
      )}

      {!loading && !error && ready && streamUrl && (
        <movi-player
          ref={playerRef as any}
          src={streamUrl}
          poster={effectivePoster?.includes('image.tmdb.org') ? undefined : effectivePoster}
          theme="dark"
          themecolor="#E50914"
          sw="auto"
          engine={
            streamUrl.toLowerCase().includes('.m3u8') ||
            ['m3u8', 'hls'].includes(String(activeStream?.type || '').toLowerCase())
              ? 'hlsjs shaka native'
              : undefined
          }
          controls
          autoplay
          playsinline
          style={{ width: '100%', height: '100%', display: 'block', background: '#000' }}
        />
      )}
    </div>
  );
}

export default MoviWebPlayer;
