interface PrimeRatingBadgeProps {
  rating: string;
  size?: 'sm' | 'md';
}

interface ResolvedRatingStyle {
  label: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

function resolveClassIndStyle(rawRating: string): ResolvedRatingStyle {
  const normalized = rawRating.trim().toUpperCase();
  const compact = normalized.replace(/\+/g, '').trim();

  if (compact === 'L' || compact === 'LIVRE' || compact === 'G' || compact === 'TV-G' || compact === 'TV-Y') {
    return {
      label: compact === 'LIVRE' ? 'L' : compact,
      bgClass: 'bg-[#1F942B]',
      textClass: 'text-white',
      borderClass: 'border-transparent',
    };
  }
  if (compact === '10' || compact === 'TV-Y7') {
    return {
      label: '10',
      bgClass: 'bg-[#56A2C4]',
      textClass: 'text-white',
      borderClass: 'border-transparent',
    };
  }
  if (compact === '12' || compact === 'PG' || compact === 'PG-13' || compact === 'TV-PG') {
    return {
      label: compact === '12' ? '12' : compact,
      bgClass: 'bg-[#F8B624]',
      textClass: 'text-white',
      borderClass: 'border-transparent',
    };
  }
  if (compact === '14' || compact === 'TV-14') {
    return {
      label: '14',
      bgClass: 'bg-[#EB7721]',
      textClass: 'text-white',
      borderClass: 'border-transparent',
    };
  }
  if (compact === '16' || compact === 'R') {
    return {
      label: compact === '16' ? '16' : compact,
      bgClass: 'bg-[#E22E24]',
      textClass: 'text-white',
      borderClass: 'border-transparent',
    };
  }
  if (compact === '18' || compact === 'NC-17' || compact === 'TV-MA') {
    return {
      label: compact === '18' ? '18' : compact,
      bgClass: 'bg-[#0C0C0C]',
      textClass: 'text-white',
      borderClass: 'border-white/85',
    };
  }

  return {
    label: compact || rawRating.trim(),
    bgClass: 'bg-[#363940]',
    textClass: 'text-white',
    borderClass: 'border-white/25',
  };
}

export function PrimeRatingBadge({rating, size = 'md'}: PrimeRatingBadgeProps) {
  const trimmed = rating.trim();
  if (!trimmed) return null;

  const style = resolveClassIndStyle(trimmed);
  const isCompact = size === 'sm';
  const boxSizeClass = isCompact
    ? 'h-[19px] min-w-[19px] text-[11px]'
    : 'h-[22px] min-w-[22px] text-[12px]';

  return (
    <span className="inline-flex items-center align-middle">
      <span
        aria-label={trimmed}
        className={`inline-flex ${boxSizeClass} items-center justify-center rounded-[4px] border px-1 font-extrabold leading-none tracking-tight shadow-sm ${style.bgClass} ${style.textClass} ${style.borderClass}`}
      >
        {style.label}
      </span>
    </span>
  );
}
