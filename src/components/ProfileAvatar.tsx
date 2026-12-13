import {useEffect, useId, useState} from 'react';
import {resolveAnimatedAvatarVariant, resolveAvatarSource} from '../lib/avatars';

interface ProfileAvatarProps {
  avatarUrl?: string | null;
  name?: string | null;
  email?: string | null;
  sizeClass?: string;
  roundedClass?: string;
  className?: string;
}

export function ProfileAvatar({
  avatarUrl,
  name,
  email,
  sizeClass = 'h-10 w-10',
  roundedClass = 'rounded-lg',
  className = '',
}: ProfileAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const resolved = !imgFailed ? resolveAvatarSource(avatarUrl) : null;
  const animatedVariant = resolveAnimatedAvatarVariant(avatarUrl);
  const initialSource = (name?.trim() || email?.trim() || 'K').charAt(0).toUpperCase();

  const bgGradId = `kinoo-avatar-bg-${uid}`;
  const sheenGradId = `kinoo-avatar-sheen-${uid}`;

  return (
    <div
      className={`kinoo-avatar-root relative shrink-0 overflow-hidden ${
        resolved ? 'bg-[#8D050C]' : `${animatedVariant.bgClass} ${animatedVariant.delayClass}`
      } select-none ${sizeClass} ${roundedClass} ${className}`}
    >
      {resolved ? (
        <img
          src={resolved.src}
          alt={name || email || 'Avatar'}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover ${resolved.zoomClass ?? ''}`}
        />
      ) : (
        <>
          <svg
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="h-full w-full block"
          >
            <defs>
              {/* Classic top-dark to bottom-lit gradient matching animated variant palette */}
              <linearGradient
                id={bgGradId}
                x1="50"
                y1="0"
                x2="50"
                y2="100"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={animatedVariant.stopTop} />
                <stop offset="46%" stopColor={animatedVariant.stopMid} />
                <stop offset="100%" stopColor={animatedVariant.stopBot} />
              </linearGradient>
              <radialGradient id={sheenGradId} cx="30%" cy="22%" r="70%">
                <stop offset="0%" stopColor={animatedVariant.sheen} stopOpacity="0.24" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect width="100" height="100" fill={`url(#${bgGradId})`} />
            <rect
              width="100"
              height="100"
              fill={`url(#${sheenGradId})`}
              className="kinoo-avatar-anim kinoo-avatar-sheen"
            />

            {/* Expressive Face: subtle tilt + happy bounce synchronized across eyes and mouth */}
            <g className="kinoo-avatar-anim kinoo-avatar-face">
              {/* Expressive Eyes: glance, double blink, alternating winks, and happy squint */}
              <g className="kinoo-avatar-anim kinoo-avatar-eyes">
                <ellipse
                  cx="21.5"
                  cy="34"
                  rx="7.2"
                  ry="7.4"
                  fill="#FFFFFF"
                  className="kinoo-avatar-anim kinoo-avatar-eye-left"
                />
                <ellipse
                  cx="78.5"
                  cy="34"
                  rx="7.2"
                  ry="7.4"
                  fill="#FFFFFF"
                  className="kinoo-avatar-anim kinoo-avatar-eye-right"
                />
              </g>

              {/* Expressive Compact Mouth: smooth morph + playful grin keeping rest proportions */}
              <g className="kinoo-avatar-anim kinoo-avatar-mouth">
                <path
                  d="M 44 56.5 Q 63.5 67.5 82 55"
                  stroke="#FFFFFF"
                  strokeWidth="5.4"
                  strokeLinecap="round"
                  className="kinoo-avatar-anim kinoo-avatar-mouth-path"
                />
              </g>
            </g>
          </svg>
          <span className="sr-only">{initialSource}</span>
        </>
      )}
    </div>
  );
}
