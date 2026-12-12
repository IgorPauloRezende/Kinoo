import {useEffect, useState} from 'react';
import {resolveAvatarSource} from '../lib/avatars';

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

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const resolved = !imgFailed ? resolveAvatarSource(avatarUrl) : null;

  const initialSource = (name?.trim() || email?.trim() || 'K').charAt(0).toUpperCase();

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-gradient-to-br from-[#E50914] via-[#B80610] to-[#590207] select-none ${sizeClass} ${roundedClass} ${className}`}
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
        <div className="flex h-full w-full items-center justify-center">
          {/* Minimalist Netflix-inspired smiling character fallback when no custom photo is set */}
          <svg
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="h-[68%] w-[68%] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
          >
            <circle cx="21" cy="24" r="4.2" fill="currentColor" />
            <circle cx="43" cy="24" r="4.2" fill="currentColor" />
            <path
              d="M21 38.5C24.5 43.2 28.5 45 32 45C35.5 45 39.5 43.2 43 38.5"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
          <span className="sr-only">{initialSource}</span>
        </div>
      )}
    </div>
  );
}
