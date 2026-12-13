import {motion, useReducedMotion} from 'motion/react';
import {useEffect, useId, useState} from 'react';
import {resolveAvatarSource} from '../lib/avatars';

interface ProfileAvatarProps {
  avatarUrl?: string | null;
  name?: string | null;
  email?: string | null;
  sizeClass?: string;
  roundedClass?: string;
  className?: string;
}

const RESTING_SMILE_PATH = 'M 42 56.5 Q 64 68.5 84.5 55';
const GLANCE_SMILE_PATH = 'M 43.5 57 Q 65 66.5 85.5 54.5';
const WINK_SMILE_PATH = 'M 39 55.5 Q 63 72.5 86.5 53';
const HOVER_SMILE_PATH = 'M 37.5 55 Q 62.5 73.5 87 52.5';

export function ProfileAvatar({
  avatarUrl,
  name,
  email,
  sizeClass = 'h-10 w-10',
  roundedClass = 'rounded-lg',
  className = '',
}: ProfileAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const resolved = !imgFailed ? resolveAvatarSource(avatarUrl) : null;
  const initialSource = (name?.trim() || email?.trim() || 'K').charAt(0).toUpperCase();

  const bgGradId = `kinoo-avatar-bg-${uid}`;
  const sheenGradId = `kinoo-avatar-sheen-${uid}`;

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative shrink-0 overflow-hidden bg-[#8D050C] select-none ${sizeClass} ${roundedClass} ${className}`}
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
              {/* Classic top-dark to bottom-lit crimson gradient matching reference composition */}
              <linearGradient id={bgGradId} x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#5C0106" />
                <stop offset="46%" stopColor="#B80610" />
                <stop offset="100%" stopColor="#E6525A" />
              </linearGradient>
              <radialGradient id={sheenGradId} cx="30%" cy="22%" r="70%">
                <stop offset="0%" stopColor="#FF7A80" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect width="100" height="100" fill={`url(#${bgGradId})`} />
            <rect width="100" height="100" fill={`url(#${sheenGradId})`} />

            {shouldReduceMotion ? (
              <g>
                <ellipse cx="21.5" cy="34" rx="7.2" ry="7.4" fill="#FFFFFF" />
                <ellipse cx="78.5" cy="34" rx="7.2" ry="7.4" fill="#FFFFFF" />
                <path
                  d={RESTING_SMILE_PATH}
                  stroke="#FFFFFF"
                  strokeWidth="5.8"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <>
                {/* Expressive Eyes: synchronized subtle glance + double blink + cheeky right-eye wink */}
                <motion.g
                  animate={
                    isHovered
                      ? {x: 0, y: -1}
                      : {x: [0, 0, 2.4, 2.4, -2.0, -2.0, 0], y: [0, 0, -0.4, -0.4, 0, 0, 0]}
                  }
                  transition={
                    isHovered
                      ? {duration: 0.25, ease: 'easeOut'}
                      : {
                          duration: 5.6,
                          repeat: Infinity,
                          times: [0, 0.28, 0.34, 0.48, 0.54, 0.66, 0.74],
                          ease: 'easeInOut',
                        }
                  }
                >
                  {/* Left Eye */}
                  <motion.ellipse
                    cx="21.5"
                    cy="34"
                    rx="7.2"
                    ry="7.4"
                    fill="#FFFFFF"
                    style={{transformBox: 'fill-box', transformOrigin: 'center'}}
                    animate={
                      isHovered
                        ? {scaleY: 1.06, scaleX: 1.04}
                        : {scaleY: [1, 1, 0.08, 1, 1]}
                    }
                    transition={
                      isHovered
                        ? {duration: 0.2}
                        : {
                            duration: 5.6,
                            repeat: Infinity,
                            times: [0, 0.14, 0.165, 0.19, 1],
                            ease: 'easeInOut',
                          }
                    }
                  />

                  {/* Right Eye */}
                  <motion.ellipse
                    cx="78.5"
                    cy="34"
                    rx="7.2"
                    ry="7.4"
                    fill="#FFFFFF"
                    style={{transformBox: 'fill-box', transformOrigin: 'center'}}
                    animate={
                      isHovered
                        ? {scaleY: [1, 0.08, 1]}
                        : {scaleY: [1, 1, 0.08, 1, 1, 0.08, 1, 1]}
                    }
                    transition={
                      isHovered
                        ? {duration: 0.36, times: [0, 0.45, 1], ease: 'easeInOut'}
                        : {
                            duration: 5.6,
                            repeat: Infinity,
                            times: [0, 0.14, 0.165, 0.19, 0.72, 0.75, 0.78, 1],
                            ease: 'easeInOut',
                          }
                    }
                  />
                </motion.g>

                {/* Expressive Offset Mouth: smooth Bezier morph synchronized with eye expressions */}
                <motion.path
                  stroke="#FFFFFF"
                  strokeWidth="5.8"
                  strokeLinecap="round"
                  initial={{d: RESTING_SMILE_PATH}}
                  animate={
                    isHovered
                      ? {d: HOVER_SMILE_PATH}
                      : {
                          d: [
                            RESTING_SMILE_PATH,
                            RESTING_SMILE_PATH,
                            GLANCE_SMILE_PATH,
                            GLANCE_SMILE_PATH,
                            WINK_SMILE_PATH,
                            WINK_SMILE_PATH,
                            RESTING_SMILE_PATH,
                          ],
                        }
                  }
                  transition={
                    isHovered
                      ? {duration: 0.25, ease: [0.22, 1, 0.36, 1]}
                      : {
                          duration: 5.6,
                          repeat: Infinity,
                          times: [0, 0.3, 0.36, 0.62, 0.72, 0.84, 0.92],
                          ease: 'easeInOut',
                        }
                  }
                />
              </>
            )}
          </svg>
          <span className="sr-only">{initialSource}</span>
        </>
      )}
    </div>
  );
}
