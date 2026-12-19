import { useMemo, type CSSProperties } from 'react';

const initialsOf = (name: string) =>
  name
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('') || '?';

interface AvatarProps {
  name: string;
  hue: number;
  /** Kept in the data model for seed parity; the avatar itself renders a monogram. */
  emoji?: string;
  photo?: string;
  size?: number;
  presence?: 'online' | 'away' | 'offline';
  showPresence?: boolean;
  ring?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Avatar({
  name,
  hue,
  photo,
  size = 48,
  presence = 'offline',
  showPresence = false,
  ring = false,
  className = '',
  style,
}: AvatarProps) {
  const initials = useMemo(() => initialsOf(name), [name]);
  const background = `linear-gradient(145deg,
    hsl(${hue} 88% 68%) 0%,
    hsl(${(hue + 34) % 360} 78% 56%) 52%,
    hsl(${(hue + 72) % 360} 72% 44%) 100%)`;

  return (
    <span
      className={`avatar ${ring ? 'avatar--ring' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        background,
        fontSize: Math.max(11, size * 0.34),
        ...style,
      }}
      aria-hidden="true"
    >
      {photo ? (
        <img src={photo} alt="" loading="lazy" />
      ) : (
        <span className="avatar__initials">{initials}</span>
      )}
      <span className="avatar__sheen" />
      {showPresence && presence !== 'offline' && (
        <span className={`avatar__presence avatar__presence--${presence}`} style={{ width: size * 0.26, height: size * 0.26 }} />
      )}
    </span>
  );
}

export function Ticks({ status }: { status: 'sending' | 'sent' | 'delivered' | 'read' }) {
  if (status === 'sending') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" className="ticks" aria-label="Sending">
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.4" fill="none" opacity="0.6" />
        <path d="M8 8 L8 4.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg
      width={status === 'sent' ? 14 : 17}
      height="14"
      viewBox={status === 'sent' ? '0 0 16 16' : '0 0 20 16'}
      className={`ticks ${status === 'read' ? 'ticks--read' : ''}`}
      aria-label={status === 'read' ? 'Read' : status === 'delivered' ? 'Delivered' : 'Sent'}
    >
      <path
        d={status === 'sent' ? 'M3.2 8.6 6.4 11.8 12.8 5' : 'M1.6 8.4 4.6 11.4 10.8 5.2 M6.4 11.4 12.6 5.2'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
