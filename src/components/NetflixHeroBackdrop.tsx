import {useEffect, useMemo, useState} from 'react';
import type {Language, TrendingItem} from '../i18n';
import {fetchTmdbTrending} from '../lib/tmdbClient';

interface NetflixHeroBackdropProps {
  language: Language;
}

const FALLBACK_SLOTS = Array.from({length: 12}, (_, i) => i);

export function NetflixHeroBackdrop({language}: NetflixHeroBackdropProps) {
  const [posters, setPosters] = useState<string[]>([]);
  const [failedUrls, setFailedUrls] = useState<Record<string, true>>({});

  useEffect(() => {
    const controller = new AbortController();

    Promise.allSettled([
      fetchTmdbTrending(language, 'movie', controller.signal),
      fetchTmdbTrending(language, 'tv', controller.signal),
    ]).then(([moviesRes, tvRes]) => {
      if (controller.signal.aborted) return;

      const items: TrendingItem[] = [
        ...(moviesRes.status === 'fulfilled' && moviesRes.value ? moviesRes.value : []),
        ...(tvRes.status === 'fulfilled' && tvRes.value ? tvRes.value : []),
      ];

      const seen = new Set<string>();
      const collected: string[] = [];

      for (const item of items) {
        const url = item.posterClean || item.poster || item.posterThumb || '';
        if (!url || seen.has(url)) continue;
        seen.add(url);
        collected.push(url);
        if (collected.length >= 20) break;
      }

      if (collected.length > 0) {
        setPosters(collected);
      }
    });

    return () => controller.abort();
  }, [language]);

  const rows = useMemo(() => {
    const valid = posters.filter((url) => !failedUrls[url]);
    if (valid.length < 4) {
      return null;
    }

    const buildRow = (offset: number) => {
      const base: string[] = [];
      for (let i = 0; i < 10; i++) {
        base.push(valid[(i + offset) % valid.length]);
      }
      // Duplicate row for seamless infinite compositor-only loop
      return [...base, ...base];
    };

    return [
      {items: buildRow(0), animClass: 'netflix-wall-row-left'},
      {items: buildRow(4), animClass: 'netflix-wall-row-right'},
      {items: buildRow(8), animClass: 'netflix-wall-row-left-slow'},
    ];
  }, [posters, failedUrls]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#050507] select-none"
    >
      {/* Tilted Netflix cinema poster wall refracting behind the Liquid Glass UI */}
      <div className="absolute inset-[-18%] flex flex-col justify-center gap-3 sm:gap-4 md:gap-5 -rotate-[7deg] scale-[1.16] sm:scale-[1.18] transform-gpu">
        {rows
          ? rows.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className={`flex w-max gap-3 sm:gap-4 md:gap-5 will-change-transform ${row.animClass}`}
              >
                {row.items.map((src, colIdx) => (
                  <div
                    key={`${rowIdx}-${colIdx}-${src}`}
                    className="relative aspect-[2/3] w-[112px] sm:w-[150px] md:w-[176px] lg:w-[196px] shrink-0 overflow-hidden rounded-xl bg-[#101015] ring-1 ring-white/[0.1] shadow-[0_14px_34px_rgba(0,0,0,0.72)]"
                  >
                    <img
                      src={src}
                      alt=""
                      loading={rowIdx < 2 ? 'eager' : 'lazy'}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => {
                        setFailedUrls((prev) =>
                          prev[src] ? prev : {...prev, [src]: true},
                        );
                      }}
                      className="h-full w-full object-cover object-center opacity-90 saturate-[1.08]"
                    />
                  </div>
                ))}
              </div>
            ))
          : [0, 1, 2].map((rowIdx) => (
              <div key={rowIdx} className="flex w-max gap-3 sm:gap-4 md:gap-5 -translate-x-12">
                {FALLBACK_SLOTS.map((slot) => (
                  <div
                    key={`${rowIdx}-${slot}`}
                    className="aspect-[2/3] w-[112px] sm:w-[150px] md:w-[176px] lg:w-[196px] shrink-0 rounded-xl border border-white/[0.06] bg-[linear-gradient(155deg,rgba(255,255,255,0.045)_0%,rgba(229,9,20,0.06)_52%,rgba(12,12,18,0.8)_100%)]"
                  />
                ))}
              </div>
            ))}
      </div>

      {/* Layered Netflix dark obsidian cinema scrims so typography & glass UI stay ultra-crisp */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.78)_0%,rgba(5,5,8,0.44)_36%,rgba(5,5,8,0.62)_72%,#050507_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_68%_56%_at_50%_46%,rgba(0,0,0,0.64)_0%,rgba(0,0,0,0.22)_54%,rgba(0,0,0,0.74)_100%)]" />

      {/* Subtle Netflix crimson horizon glow rising into the curved arch below */}
      <div className="absolute inset-x-0 bottom-0 h-[40%] bg-[radial-gradient(ellipse_85%_80%_at_50%_100%,rgba(229,9,20,0.24)_0%,rgba(110,6,14,0.08)_48%,transparent_80%)]" />
    </div>
  );
}
