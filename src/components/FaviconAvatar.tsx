import { useState } from 'react';
import { Globe, User } from 'lucide-react';
import type { ResultKind } from '../shared/types';

interface FaviconAvatarProps {
  src: string | null;
  alt: string;
  monogram: string;
  accentColor: string;
  kind: ResultKind;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { box: string; text: string; icon: number }> = {
  sm: { box: 'w-5 h-5', text: 'text-[9px]', icon: 11 },
  md: { box: 'w-7 h-7', text: 'text-[11px]', icon: 14 },
  lg: { box: 'w-14 h-14', text: 'text-lg', icon: 24 },
};

export function FaviconAvatar({
  src,
  alt,
  monogram,
  accentColor,
  kind,
  size = 'md',
}: FaviconAvatarProps) {
  const [failed, setFailed] = useState(false);
  const spec = SIZE_CLASSES[size];
  const shapeClass = kind === 'profile' ? 'rounded-full' : 'rounded-md';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${spec.box} ${shapeClass} shrink-0 object-cover border border-[#E8EAED] dark:border-[#292D35] bg-[#F7F8FA] dark:bg-[#171A20]`}
      />
    );
  }

  const label = monogram.trim().slice(0, 2);

  return (
    <span
      aria-hidden="true"
      className={`${spec.box} ${shapeClass} shrink-0 inline-flex items-center justify-center font-semibold tracking-tight select-none border border-[#E8EAED] dark:border-[#292D35] text-[#17191F] dark:text-[#F3F4F6] bg-[#F7F8FA] dark:bg-[#171A20]`}
      style={
        kind === 'profile'
          ? {
              color: accentColor,
            }
          : undefined
      }
    >
      {label ? (
        <span
          className={`${spec.text} leading-none font-semibold`}
          style={kind === 'website' ? { color: accentColor } : undefined}
        >
          {label}
        </span>
      ) : kind === 'profile' ? (
        <User size={spec.icon} strokeWidth={1.75} />
      ) : (
        <Globe size={spec.icon} strokeWidth={1.75} />
      )}
    </span>
  );
}
