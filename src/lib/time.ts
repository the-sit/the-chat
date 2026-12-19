const DAY = 86_400_000;

export const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const isSameDay = (a: number, b: number) => startOfDay(a) === startOfDay(b);

export const clock = (t: number) =>
  new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });

export const shortClock = (t: number) => {
  const d = new Date(t);
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m} ${ampm}`;
};

export const listTime = (t: number) => {
  const now = Date.now();
  if (isSameDay(t, now)) return clock(t);
  if (isSameDay(t, now - DAY)) return 'Yesterday';
  if (now - t < 6 * DAY) return new Date(t).toLocaleDateString(undefined, { weekday: 'short' });
  return new Date(t).toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: '2-digit' });
};

export const dayLabel = (t: number) => {
  const now = Date.now();
  if (isSameDay(t, now)) return 'Today';
  if (isSameDay(t, now - DAY)) return 'Yesterday';
  if (now - t < 6 * DAY) return new Date(t).toLocaleDateString(undefined, { weekday: 'long' });
  return new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long' });
};

export const lastSeenLabel = (t?: number, presence: 'online' | 'away' | 'offline' = 'offline') => {
  if (presence === 'online') return 'online';
  if (!t) return 'offline';
  const diff = Date.now() - t;
  if (diff < 60_000) return 'last seen just now';
  if (diff < 3_600_000) return `last seen ${Math.round(diff / 60_000)} min ago`;
  if (isSameDay(t, Date.now())) return `last seen today at ${clock(t)}`;
  if (diff < 2 * DAY) return `last seen yesterday at ${clock(t)}`;
  return `last seen ${listTime(t)}`;
};

export const durationLabel = (sec: number) => {
  if (sec < 60) return `0:${sec.toString().padStart(2, '0')}`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m < 60) return `${m}:${s.toString().padStart(2, '0')}`;
  return `${Math.floor(m / 60)}:${(m % 60).toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};
