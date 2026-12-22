import {useEffect, useMemo, useState} from 'react';
import type {Language} from '../i18n';
import {fetchTmdbTrending} from '../lib/tmdbClient';
import {TiltedGridHero, type TiltedGridHeroProps, type TiltedGridImage} from './ui/tilted-grid-hero';

function makeCinemaGradientTile(from: string, via: string, to: string, glow: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${from}"/>
        <stop offset="52%" stop-color="${via}"/>
        <stop offset="100%" stop-color="${to}"/>
      </linearGradient>
      <radialGradient id="gl" cx="68%" cy="32%" r="60%">
        <stop offset="0%" stop-color="${glow}" stop-opacity="0.62"/>
        <stop offset="100%" stop-color="${glow}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="640" height="360" fill="url(#bg)"/>
    <rect width="640" height="360" fill="url(#gl)"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const FALLBACK_CINEMA_TILES: TiltedGridImage[] = [
  {src: makeCinemaGradientTile('#0B0204', '#3E050D', '#0A0A10', '#E50914'), alt: ''},
  {src: makeCinemaGradientTile('#08080E', '#1E1118', '#0D0406', '#FF3B44'), alt: ''},
  {src: makeCinemaGradientTile('#140307', '#5C0710', '#09090D', '#FF5C63'), alt: ''},
  {src: makeCinemaGradientTile('#07070B', '#26080E', '#100306', '#C90813'), alt: ''},
  {src: makeCinemaGradientTile('#0E0205', '#4B0610', '#08080D', '#FF2E38'), alt: ''},
  {src: makeCinemaGradientTile('#09080E', '#201016', '#0A0205', '#E50914'), alt: ''},
  {src: makeCinemaGradientTile('#120307', '#6B0712', '#0B0B12', '#FF4D55'), alt: ''},
  {src: makeCinemaGradientTile('#07060B', '#2A070D', '#09090E', '#D60A15'), alt: ''},
];

interface KalifixTiltedHeroProps extends Omit<TiltedGridHeroProps, 'images'> {
  language: Language;
}

export function KalifixTiltedHero({
  language,
  children,
  ...rest
}: KalifixTiltedHeroProps) {
  const [liveImages, setLiveImages] = useState<TiltedGridImage[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    Promise.allSettled([
      fetchTmdbTrending(language, 'movie', controller.signal),
      fetchTmdbTrending(language, 'tv', controller.signal),
    ]).then(([moviesRes, tvRes]) => {
      if (controller.signal.aborted) return;

      const movies = moviesRes.status === 'fulfilled' && moviesRes.value ? moviesRes.value : [];
      const tv = tvRes.status === 'fulfilled' && tvRes.value ? tvRes.value : [];

      const seen = new Set<string>();
      const collected: TiltedGridImage[] = [];
      const maxLen = Math.max(movies.length, tv.length);

      for (let i = 0; i < maxLen; i++) {
        const pair = [movies[i], tv[i]];
        for (const item of pair) {
          if (!item) continue;
          const src = item.backdrop || item.backdropCard || item.posterClean || item.poster;
          if (!src || seen.has(src)) continue;
          seen.add(src);
          collected.push({src, alt: item.title});
        }
      }

      if (collected.length > 0) {
        setLiveImages(collected.slice(0, 18));
      }
    });

    return () => controller.abort();
  }, [language]);

  const images = useMemo(
    () => (liveImages.length >= 4 ? liveImages : FALLBACK_CINEMA_TILES),
    [liveImages],
  );

  return (
    <TiltedGridHero images={images} {...rest}>
      {children}
    </TiltedGridHero>
  );
}
