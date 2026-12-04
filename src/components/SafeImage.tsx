import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackIcon = 'event',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-light-primary-container via-light-surface-secondary to-light-secondary-container dark:from-dark-surface-elevated dark:via-dark-surface-card dark:to-dark-secondary-container/40 text-light-on-surface-secondary dark:text-dark-on-surface-secondary p-4 text-center`}
      >
        <span className="material-symbols-outlined text-headline-md text-light-primary dark:text-dark-primary" aria-hidden="true">
          {fallbackIcon}
        </span>
        <span className="font-label text-label-sm line-clamp-2 max-w-[20ch]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
