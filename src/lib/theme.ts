import type { AccentKey, Settings, ThemeMode } from './types';

export const ACCENTS: { key: AccentKey; label: string; from: string; to: string }[] = [
  { key: 'aurora', label: 'Aurora', from: '#22d3ee', to: '#7c5cff' },
  { key: 'emerald', label: 'Emerald', from: '#34d399', to: '#0ea5a4' },
  { key: 'sunset', label: 'Sunset', from: '#fb923c', to: '#f43f5e' },
  { key: 'rose', label: 'Rose', from: '#fb7185', to: '#a855f7' },
  { key: 'ice', label: 'Ice', from: '#93c5fd', to: '#38bdf8' },
  { key: 'violet', label: 'Violet', from: '#a78bfa', to: '#6d28d9' },
  { key: 'amber', label: 'Amber', from: '#fbbf24', to: '#f97316' },
];

export const WALLPAPERS: { label: string }[] = [
  { label: 'Aura' },
  { label: 'Lagoon' },
  { label: 'Dusk' },
  { label: 'Orchid' },
  { label: 'Ember' },
  { label: 'Graphite' },
];

export const resolveTheme = (mode: ThemeMode): 'dark' | 'light' => {
  if (mode === 'system') {
    return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return mode;
};

export function applyAppearance(settings: Settings) {
  const root = document.documentElement;
  const theme = resolveTheme(settings.theme);
  root.dataset.theme = theme;
  root.dataset.accent = settings.accent;
  root.dataset.motion = settings.reduceMotion ? 'reduced' : 'full';
  root.dataset.density = settings.compact ? 'compact' : 'cozy';
  const blur = Math.round(10 + (settings.glass / 100) * 34);
  root.style.setProperty('--glass-blur', `${blur}px`);
  root.style.setProperty('--glass-blur-strong', `${Math.round(blur * 1.55)}px`);
  const alpha = 0.03 + (settings.glass / 100) * 0.09;
  root.style.setProperty('--glass-alpha', alpha.toFixed(3));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#070811' : '#eef1fb');
}

export function watchSystemTheme(cb: () => void) {
  const mq = window.matchMedia?.('(prefers-color-scheme: light)');
  if (!mq) return () => {};
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}
