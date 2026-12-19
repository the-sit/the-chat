import { useId } from 'react';

export function LogoMark({ size = 34 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" aria-hidden="true" className="logo-mark">
      <defs>
        <linearGradient id={`${id}-g`} x1="12" y1="8" x2="116" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#38e8ff" />
          <stop offset="0.55" stopColor="#6d7bff" />
          <stop offset="1" stopColor="#a855f7" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.3" cy="0.2" r="0.9">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-blur`}>
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <rect width="128" height="128" rx="34" fill="#0a0b16" />
      <rect x="4" y="4" width="120" height="120" rx="31" fill={`url(#${id}-g)`} />
      <circle cx="42" cy="38" r="34" fill={`url(#${id}-glow)`} filter={`url(#${id}-blur)`} />
      <path
        d="M64 34c-18.2 0-33 11.9-33 26.5 0 8.2 4.6 15.5 11.8 20.4l-2.3 11.6 12.9-6.4c3.4.9 7 .1 10.6.1 18.2 0 33-11.9 33-26.5S82.2 34 64 34Z"
        fill="#0a0b16"
        fillOpacity="0.9"
      />
      <circle cx="49" cy="61" r="3.6" fill="#5df0d6" />
      <circle cx="64" cy="61" r="3.6" fill="#9bb4ff" />
      <circle cx="79" cy="61" r="3.6" fill="#e0aaff" />
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="wordmark" aria-label="Aura">
      aura<span className="wordmark__dot">.</span>
      {!compact && <span className="wordmark__tag">messenger</span>}
    </span>
  );
}
