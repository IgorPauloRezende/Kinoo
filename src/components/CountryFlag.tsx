import type {Language} from '../i18n';

interface CountryFlagProps {
  code: Language;
  className?: string;
}

export function CountryFlag({code, className = 'h-4 w-6'}: CountryFlagProps) {
  if (code === 'pt') {
    return (
      <svg
        viewBox="0 0 28 20"
        aria-hidden="true"
        className={`${className} shrink-0 overflow-hidden rounded-[3px] ring-1 ring-white/20`}
      >
        <rect width="28" height="20" fill="#009B3A" />
        <polygon points="14,2.6 25.2,10 14,17.4 2.8,10" fill="#FEDF00" />
        <circle cx="14" cy="10" r="4.4" fill="#002776" />
        <path
          d="M9.9 9.2c2.8-1 5.6-.8 8.3.9"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (code === 'en') {
    return (
      <svg
        viewBox="0 0 28 20"
        aria-hidden="true"
        className={`${className} shrink-0 overflow-hidden rounded-[3px] ring-1 ring-white/20`}
      >
        <rect width="28" height="20" fill="#B22234" />
        <rect y="2" width="28" height="2" fill="#FFFFFF" />
        <rect y="6" width="28" height="2" fill="#FFFFFF" />
        <rect y="10" width="28" height="2" fill="#FFFFFF" />
        <rect y="14" width="28" height="2" fill="#FFFFFF" />
        <rect y="18" width="28" height="2" fill="#FFFFFF" />
        <rect width="12.5" height="10.8" fill="#3C3B6E" />
        <g fill="#FFFFFF">
          <circle cx="2.3" cy="2" r="0.65" />
          <circle cx="5.1" cy="2" r="0.65" />
          <circle cx="7.9" cy="2" r="0.65" />
          <circle cx="10.6" cy="2" r="0.65" />
          <circle cx="3.7" cy="4.2" r="0.65" />
          <circle cx="6.5" cy="4.2" r="0.65" />
          <circle cx="9.3" cy="4.2" r="0.65" />
          <circle cx="2.3" cy="6.4" r="0.65" />
          <circle cx="5.1" cy="6.4" r="0.65" />
          <circle cx="7.9" cy="6.4" r="0.65" />
          <circle cx="10.6" cy="6.4" r="0.65" />
          <circle cx="3.7" cy="8.6" r="0.65" />
          <circle cx="6.5" cy="8.6" r="0.65" />
          <circle cx="9.3" cy="8.6" r="0.65" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 28 20"
      aria-hidden="true"
      className={`${className} shrink-0 overflow-hidden rounded-[3px] ring-1 ring-white/20`}
    >
      <rect width="28" height="20" fill="#AA151B" />
      <rect y="5" width="28" height="10" fill="#F1BF00" />
      <rect x="6.5" y="7.4" width="3.2" height="5.2" rx="1.2" fill="#AA151B" />
      <rect x="7.1" y="8" width="2" height="2.4" fill="#F1BF00" />
      <rect x="6.9" y="6.6" width="2.4" height="0.9" rx="0.3" fill="#C60B1E" />
    </svg>
  );
}
