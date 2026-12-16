interface PrimeRatingBadgeProps {
  rating: string;
  showCapabilityBadges?: boolean;
  showSubtitlesBadge?: boolean;
  size?: 'sm' | 'md';
}

interface ResolvedRatingStyle {
  label: string;
  bgClass: string;
  textClass: string;
}

function resolveClassIndStyle(rawRating: string): ResolvedRatingStyle {
  const normalized = rawRating.trim().toUpperCase();
  const compact = normalized.replace(/\+/g, '').trim();

  if (compact === 'L' || compact === 'LIVRE' || compact === 'G' || compact === 'TV-G' || compact === 'TV-Y') {
    return {
      label: compact === 'LIVRE' ? 'L' : compact,
      bgClass: 'bg-[#0C9447]',
      textClass: 'text-white',
    };
  }
  if (compact === '10' || compact === 'TV-Y7') {
    return {label: '10', bgClass: 'bg-[#0E94D2]', textClass: 'text-white'};
  }
  if (compact === '12' || compact === 'PG' || compact === 'PG-13' || compact === 'TV-PG') {
    return {
      label: compact === '12' ? '12' : compact,
      bgClass: 'bg-[#F5C518]',
      textClass: 'text-black',
    };
  }
  if (compact === '14' || compact === 'TV-14') {
    return {
      label: '14',
      bgClass: 'bg-[#E37316]',
      textClass: 'text-white',
    };
  }
  if (compact === '16' || compact === 'R') {
    return {
      label: compact === '16' ? '16' : compact,
      bgClass: 'bg-[#D92323]',
      textClass: 'text-white',
    };
  }
  if (compact === '18' || compact === 'NC-17' || compact === 'TV-MA') {
    return {
      label: compact === '18' ? '18' : compact,
      bgClass: 'bg-[#121215]',
      textClass: 'text-white',
    };
  }

  return {
    label: compact || rawRating.trim(),
    bgClass: 'bg-[#363940]',
    textClass: 'text-white',
  };
}

export function PrimeRatingBadge({
  rating,
  showCapabilityBadges = false,
  showSubtitlesBadge = false,
  size = 'md',
}: PrimeRatingBadgeProps) {
  const style = resolveClassIndStyle(rating);
  const isCompact = size === 'sm';
  const boxSizeClass = isCompact ? 'h-[19px] min-w-[19px] text-[11px]' : 'h-[22px] min-w-[22px] text-[12px]';
  const tileSizeClass = isCompact ? 'h-[19px] w-[19px]' : 'h-[22px] w-[22px]';
  const showCcTile = showCapabilityBadges || showSubtitlesBadge;

  return (
    <span className="inline-flex items-center gap-1.5 align-middle">
      <span
        aria-label={rating}
        className={`inline-flex ${boxSizeClass} items-center justify-center rounded-[3px] border border-white/90 px-1 font-extrabold leading-none tracking-tight shadow-sm ${style.bgClass} ${style.textClass}`}
      >
        {style.label}
      </span>

      {showCapabilityBadges && (
        <span
          aria-hidden="true"
          className={`inline-flex ${tileSizeClass} items-center justify-center rounded-[4px] bg-[#363940] text-white`}
        >
          <svg viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
            <path d="M9.35 1.5L3.6 9.1h3.9L6.65 14.5l5.75-7.6H8.5l.85-5.4z" />
          </svg>
        </span>
      )}

      {showCcTile && (
        <span
          aria-hidden="true"
          className={`inline-flex ${tileSizeClass} items-center justify-center rounded-[4px] bg-[#363940] text-white`}
        >
          <svg
            viewBox="0 0 18 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={isCompact ? 'h-3 w-3' : 'h-3.5 w-3.5'}
          >
            <rect x="1.5" y="1.5" width="15" height="11" rx="2" />
            <line x1="4.5" y1="8.8" x2="8.2" y2="8.8" />
            <line x1="10.3" y1="8.8" x2="13.5" y2="8.8" />
          </svg>
        </span>
      )}

      {showCapabilityBadges && (
        <span
          aria-hidden="true"
          className="inline-flex h-[22px] items-center justify-center gap-0.5 rounded-[4px] bg-[#363940] px-1.5 text-white"
        >
          <span className="text-[11px] font-black italic leading-none tracking-tighter">
            AD
          </span>
          <svg
            viewBox="0 0 10 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
            className="h-3 w-2.5"
          >
            <path d="M1.8 4.6a3.4 3.4 0 0 1 0 4.8" />
            <path d="M4.6 3a5.6 5.6 0 0 1 0 8" />
            <path d="M7.4 1.6a7.8 7.8 0 0 1 0 10.8" />
          </svg>
        </span>
      )}
    </span>
  );
}
