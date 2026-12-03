import React, { useState } from 'react';

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: 'sm' | 'md' | 'lg';
  shape?: 'circle' | 'rounded';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-[11px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-20 h-20 text-xl',
};

const SHAPE_CLASSES: Record<NonNullable<UserAvatarProps['shape']>, string> = {
  circle: 'rounded-full',
  rounded: 'rounded-2xl',
};

function getInitials(name?: string | null): string {
  const cleaned = (name || '').trim();
  if (!cleaned) return 'AD';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  size = 'sm',
  shape = 'circle',
  className = '',
}) => {
  const trimmedSrc = (src || '').trim();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const canShowImage = Boolean(trimmedSrc) && failedSrc !== trimmedSrc;
  const shapeClass = SHAPE_CLASSES[shape];
  const sizeClass = SIZE_CLASSES[size];

  if (canShowImage) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={trimmedSrc}
        alt={name || 'Ảnh đại diện tài khoản'}
        onError={() => setFailedSrc(trimmedSrc)}
        className={`${sizeClass} ${shapeClass} object-cover border border-slate-200 dark:border-slate-700 shadow-xs ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name || 'Ảnh đại diện tài khoản'}
      className={`${sizeClass} ${shapeClass} inline-flex items-center justify-center font-bold bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70 select-none shadow-xs ${className}`}
    >
      {getInitials(name)}
    </div>
  );
};
