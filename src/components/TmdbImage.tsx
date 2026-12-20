import {type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState} from 'react';
import {
  buildTmdbFallbackCandidates,
  buildTmdbSrcSet,
  isImageUrlLoaded,
  markImageUrlFailed,
  markImageUrlLoaded,
  type TmdbImageCategory,
} from '../lib/tmdbImages';

interface TmdbImageProps {
  src?: string;
  fallbackSrcs?: Array<string | undefined>;
  category: TmdbImageCategory;
  sizes?: string;
  includeOriginalInSrcSet?: boolean;
  maxSrcSetWidth?: number;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  skeletonClassName?: string;
  priority?: boolean;
  eager?: boolean;
  width?: number;
  height?: number;
  style?: CSSProperties;
  draggable?: boolean;
  fallback?: ReactNode;
  onLoad?: () => void;
  onAllFailed?: () => void;
}

const EMPTY_FALLBACKS: Array<string | undefined> = [];

export function TmdbImage({
  src,
  fallbackSrcs,
  category,
  sizes,
  includeOriginalInSrcSet = false,
  maxSrcSetWidth,
  alt,
  className = 'h-full w-full object-cover',
  wrapperClassName = 'relative h-full w-full overflow-hidden',
  skeletonClassName = 't-card-skeleton',
  priority = false,
  eager = false,
  width,
  height,
  style,
  draggable,
  fallback = null,
  onLoad,
  onAllFailed,
}: TmdbImageProps) {
  const normalizedFallbackSrcs = fallbackSrcs ?? EMPTY_FALLBACKS;
  const candidates = useMemo(
    () => buildTmdbFallbackCandidates(src, category, normalizedFallbackSrcs),
    [src, category, normalizedFallbackSrcs],
  );
  const candidatesKey = candidates.join('|');

  const [state, setState] = useState<{
    key: string;
    candidateIdx: number;
    loaded: boolean;
  }>(() => ({
    key: candidatesKey,
    candidateIdx: 0,
    loaded: isImageUrlLoaded(candidates[0]),
  }));

  if (state.key !== candidatesKey) {
    setState({
      key: candidatesKey,
      candidateIdx: 0,
      loaded: isImageUrlLoaded(candidates[0]),
    });
  }

  const activeUrl = candidates[state.candidateIdx];
  const allFailed = !activeUrl;
  const imgRef = useRef<HTMLImageElement | null>(null);

  const srcSet = useMemo(() => {
    if (!activeUrl || state.candidateIdx > 0) return undefined;
    return buildTmdbSrcSet(activeUrl, category, {
      includeOriginal: includeOriginalInSrcSet,
      maxWidth: maxSrcSetWidth,
    });
  }, [activeUrl, state.candidateIdx, category, includeOriginalInSrcSet, maxSrcSetWidth]);

  useEffect(() => {
    if (allFailed) {
      onAllFailed?.();
    }
  }, [allFailed, onAllFailed]);

  useEffect(() => {
    const img = imgRef.current;
    if (!img || !activeUrl || state.loaded) return;
    if (img.complete) {
      if (img.naturalWidth > 0) {
        markImageUrlLoaded(activeUrl);
        setState((prev) =>
          prev.key === candidatesKey && prev.candidateIdx === state.candidateIdx
            ? {...prev, loaded: true}
            : prev,
        );
        onLoad?.();
      } else {
        markImageUrlFailed(activeUrl);
        setState((prev) => {
          if (prev.key !== candidatesKey) return prev;
          const nextIdx = prev.candidateIdx + 1;
          return {
            key: candidatesKey,
            candidateIdx: nextIdx,
            loaded: isImageUrlLoaded(candidates[nextIdx]),
          };
        });
      }
    }
  }, [activeUrl, state.loaded, state.candidateIdx, candidatesKey, candidates, onLoad]);

  if (allFailed) {
    return <>{fallback}</>;
  }

  const handleLoad = () => {
    markImageUrlLoaded(activeUrl);
    setState((prev) =>
      prev.key === candidatesKey && prev.candidateIdx === state.candidateIdx
        ? {...prev, loaded: true}
        : prev,
    );
    onLoad?.();
  };

  const handleError = () => {
    markImageUrlFailed(activeUrl);
    setState((prev) => {
      if (prev.key !== candidatesKey) return prev;
      const nextIdx = prev.candidateIdx + 1;
      return {
        key: candidatesKey,
        candidateIdx: nextIdx,
        loaded: isImageUrlLoaded(candidates[nextIdx]),
      };
    });
  };

  return (
    <div className={wrapperClassName}>
      {!state.loaded && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${skeletonClassName}`}
        />
      )}
      <div
        className={`h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
          state.loaded ? 'scale-100' : 'scale-[1.04]'
        }`}
      >
        <img
          ref={imgRef}
          src={activeUrl}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={alt}
          width={width}
          height={height}
          style={style}
          draggable={draggable}
          loading={priority || eager ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={handleError}
          className={`${className} transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            state.loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    </div>
  );
}
