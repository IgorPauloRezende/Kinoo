import {Film} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {TrendingItem} from '../i18n';
import {TmdbImage} from './TmdbImage';

interface PersonalizedTitleArtworkProps {
  item: TrendingItem;
  sizes: string;
  hasProgress?: boolean;
  maxSrcSetWidth?: number;
  imageClassName?: string;
  logoClassName?: string;
  fallback?: React.ReactNode;
}

/**
 * Renders Netflix-style Personalized Title Info artwork:
 * clean textless 2:3 key art paired with a localized title logo centered at the bottom
 * over a smooth dark bottom vignette (zero corner watermarks, zero baked-in text collision).
 */
export function PersonalizedTitleArtwork({
  item,
  sizes,
  hasProgress = false,
  maxSrcSetWidth = 780,
  imageClassName = 'h-full w-full object-cover object-center',
  logoClassName = '',
  fallback,
}: PersonalizedTitleArtworkProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [item.titleLogo, item.id]);

  const logoUrl = !logoFailed ? item.titleLogo : undefined;
  const hasCleanPoster = Boolean(item.posterClean);
  const showCenteredLogo = hasCleanPoster && Boolean(logoUrl);
  const showCenteredTitleFallback = hasCleanPoster && !logoUrl;

  const cardImage = hasCleanPoster
    ? item.posterClean
    : item.poster || item.backdrop;
  const cardCategory = hasCleanPoster || item.poster ? 'poster' : 'backdrop';
  const fallbackSrcs = hasCleanPoster
    ? [item.poster, item.posterThumb, item.backdropCard, item.backdrop]
    : [item.posterThumb, item.backdropCard, item.backdrop];

  return (
    <>
      <TmdbImage
        src={cardImage}
        fallbackSrcs={fallbackSrcs}
        category={cardCategory}
        sizes={sizes}
        maxSrcSetWidth={maxSrcSetWidth}
        alt={item.title}
        className={imageClassName}
        fallback={
          fallback ?? (
            <div className="flex h-full w-full items-center justify-center bg-[#141414]">
              <Film className="h-7 w-7 text-white/45" />
            </div>
          )
        }
      />

      {/* Bottom wavy melted liquid-glass refraction matching reference photo */}
      <div
        aria-hidden="true"
        className="liquid-bottom-refract-layer pointer-events-none absolute inset-0 overflow-hidden"
      >
        <TmdbImage
          src={cardImage}
          fallbackSrcs={fallbackSrcs}
          category={cardCategory}
          sizes={sizes}
          maxSrcSetWidth={maxSrcSetWidth}
          alt=""
          className={`${imageClassName} scale-[1.015]`}
          fallback={null}
        />
      </div>

      {/* Luminous bottom glass rim light */}
      <div
        aria-hidden="true"
        className="liquid-bottom-refract-glow pointer-events-none absolute inset-0 z-[2]"
      />

      {(showCenteredLogo || showCenteredTitleFallback || hasProgress) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-[30%] bg-gradient-to-t from-black/42 via-black/12 via-50% to-transparent"
        />
      )}

      {showCenteredLogo && logoUrl && (
        <div
          className={`pointer-events-none absolute inset-x-[7%] z-10 flex items-end justify-center ${
            hasProgress ? 'bottom-3.5' : 'bottom-[5.5%] sm:bottom-[6.5%]'
          } ${logoClassName}`}
        >
          <img
            src={logoUrl}
            alt={item.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setLogoFailed(true)}
            className="max-h-[46px] sm:max-h-[54px] md:max-h-[58px] max-w-[88%] w-auto object-contain object-bottom select-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.94)]"
          />
        </div>
      )}

      {showCenteredTitleFallback && (
        <div
          className={`pointer-events-none absolute inset-x-[8%] z-10 flex items-end justify-center ${
            hasProgress ? 'bottom-3.5' : 'bottom-[6%] sm:bottom-[7%]'
          } ${logoClassName}`}
        >
          <span className="line-clamp-2 text-center font-display text-[13px] sm:text-[15px] font-extrabold uppercase leading-[1.08] tracking-[0.04em] text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.96)] select-none">
            {item.title}
          </span>
        </div>
      )}
    </>
  );
}
