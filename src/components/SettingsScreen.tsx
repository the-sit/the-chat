import {
  Bell,
  Database,
  Keyboard,
  Layers,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { SettingRow, Segmented, Toggle } from './Controls';
import { Avatar } from './Avatar';
import { useToast } from './Toast';
import { useStoreApi, useStoreState } from '../lib/store';
import { ACCENTS, WALLPAPERS } from '../lib/theme';

interface SettingsScreenProps {
  onOpenProfile: () => void;
}

export function SettingsScreen({ onOpenProfile }: SettingsScreenProps) {
  const state = useStoreState();
  const api = useStoreApi();
  const { toast } = useToast();
  const { settings, profile } = state;

  return (
    <div className="screen settings-screen">
      <header className="screen-header">
        <div>
          <span className="screen-eyebrow">Settings</span>
          <h1 className="screen-title">Make it yours</h1>
          <p className="screen-sub">Deep glass, tuned to your taste.</p>
        </div>
      </header>

      <div className="settings-body">
        <button type="button" className="profile-card glass-card" onClick={onOpenProfile}>
          <Avatar name={profile.name} hue={profile.hue} emoji={profile.emoji} size={64} />
          <span className="profile-card__text">
            <b>{profile.name}</b>
            <small>{profile.about}</small>
            <span className="profile-card__phone">{profile.phone}</span>
          </span>
          <span className="profile-card__cta">Edit</span>
        </button>

        <section className="settings-section">
          <div className="section-label section-label--plain">
            <Palette size={12} /> Appearance
          </div>
          <div className="glass-card settings-card">
            <SettingRow title="Theme" description="Dark is the native glow. Light softens the glass." icon={<Moon size={17} />}>
              <Segmented
                ariaLabel="Theme"
                value={settings.theme}
                onChange={(theme) => api.updateSettings({ theme })}
                options={[
                  { value: 'dark', label: 'Dark', icon: <Moon size={14} /> },
                  { value: 'light', label: 'Light', icon: <Sun size={14} /> },
                  { value: 'system', label: 'Auto', icon: <Monitor size={14} /> },
                ]}
              />
            </SettingRow>

            <div className="setting-row setting-row--stack">
              <div className="setting-row__head">
                <span className="setting-row__icon"><Sparkles size={17} /></span>
                <div className="setting-row__text">
                  <span className="setting-row__title">Accent</span>
                  <span className="setting-row__desc">Tints bubbles, badges and the active nav pill.</span>
                </div>
              </div>
              <div className="accent-row">
                {ACCENTS.map((accent) => (
                  <button
                    key={accent.key}
                    type="button"
                    className={`accent-swatch ${settings.accent === accent.key ? 'is-active' : ''}`}
                    aria-label={accent.label}
                    aria-pressed={settings.accent === accent.key}
                    onClick={() => api.updateSettings({ accent: accent.key })}
                    style={{ background: `linear-gradient(140deg, ${accent.from}, ${accent.to})` }}
                  >
                    <span>{accent.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="setting-row setting-row--stack">
              <div className="setting-row__head">
                <span className="setting-row__icon"><Layers size={17} /></span>
                <div className="setting-row__text">
                  <span className="setting-row__title">Glass depth</span>
                  <span className="setting-row__desc">Deep blur behind every panel, bubble and sheet.</span>
                </div>
                <span className="setting-row__value">{settings.glass}%</span>
              </div>
              <div className="slider-row">
                <span>Soft</span>
                <input
                  className="slider"
                  type="range"
                  min={0}
                  max={100}
                  value={settings.glass}
                  aria-label="Glass depth"
                  onChange={(event) => api.updateSettings({ glass: Number(event.target.value) })}
                />
                <span>Deep</span>
              </div>
              <div className="glass-preview">
                <span className="glass-preview__bubble glass-preview__bubble--in">Hello from the other side</span>
                <span className="glass-preview__bubble glass-preview__bubble--out">This is deep glass ✨</span>
              </div>
            </div>

            <div className="setting-row setting-row--stack">
              <div className="setting-row__head">
                <span className="setting-row__icon"><Palette size={17} /></span>
                <div className="setting-row__text">
                  <span className="setting-row__title">Chat wallpaper</span>
                  <span className="setting-row__desc">Applies to new conversations. Each chat keeps its own.</span>
                </div>
              </div>
              <div className="wallpaper-row">
                {WALLPAPERS.map((wallpaper, index) => (
                  <button
                    key={wallpaper.label}
                    type="button"
                    className={`wallpaper-swatch wp-preview--${index} ${settings.wallpaper === index ? 'is-active' : ''}`}
                    aria-label={wallpaper.label}
                    aria-pressed={settings.wallpaper === index}
                    onClick={() => api.updateSettings({ wallpaper: index })}
                  >
                    <span>{wallpaper.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <SettingRow title="Reduce motion" description="Calm the ambient drift and transitions." icon={<Sparkles size={17} />}>
              <Toggle label="Reduce motion" checked={settings.reduceMotion} onChange={(value) => api.updateSettings({ reduceMotion: value })} />
            </SettingRow>
            <SettingRow title="Compact density" description="Tighter rows for long conversation lists." icon={<Layers size={17} />}>
              <Toggle label="Compact density" checked={settings.compact} onChange={(value) => api.updateSettings({ compact: value })} />
            </SettingRow>
          </div>
        </section>

        <section className="settings-section">
          <div className="section-label section-label--plain">
            <Bell size={12} /> Conversations
          </div>
          <div className="glass-card settings-card">
            <SettingRow title="Read receipts" description="Send blue-ish ticks when you have read a message." icon={<ShieldCheck size={17} />}>
              <Toggle label="Read receipts" checked={settings.readReceipts} onChange={(value) => api.updateSettings({ readReceipts: value })} />
            </SettingRow>
            <SettingRow title="Typing indicators" description="Let people see when you are writing." icon={<Keyboard size={17} />}>
              <Toggle label="Typing indicators" checked={settings.typingIndicators} onChange={(value) => api.updateSettings({ typingIndicators: value })} />
            </SettingRow>
            <SettingRow title="Message sounds" description="A soft chime for incoming messages." icon={<Bell size={17} />}>
              <Toggle label="Message sounds" checked={settings.sounds} onChange={(value) => api.updateSettings({ sounds: value })} />
            </SettingRow>
            <SettingRow title="Demo replies" description="Let the contacts answer automatically while you explore." icon={<Sparkles size={17} />}>
              <Toggle label="Demo replies" checked={settings.autoReplies} onChange={(value) => api.updateSettings({ autoReplies: value })} />
            </SettingRow>
          </div>
        </section>

        <section className="settings-section">
          <div className="section-label section-label--plain">
            <Database size={12} /> Data & about
          </div>
          <div className="glass-card settings-card">
            <SettingRow title="Stored on this device" description="Everything you see lives in local storage. Nothing leaves the browser.">
              <span className="pill-badge">{state.messages.length} messages</span>
            </SettingRow>
            <SettingRow title="Reset demo data" description="Restore the original conversations, stories and settings.">
              <button
                type="button"
                className="button button--danger button--small"
                onClick={() => {
                  api.resetDemo();
                  toast('Demo data restored', 'info');
                }}
              >
                <RotateCcw size={14} /> Reset
              </button>
            </SettingRow>
            <div className="about-row">
              <span className="about-mark">aura<span>.</span></span>
              <span className="about-version">v1.0 · conversations in deep glass</span>
              <span className="about-links">Built with React, Vite & a lot of backdrop-filter.</span>
            </div>
          </div>
        </section>

        <div className="settings-foot">
          <Sparkles size={14} /> Aura is a design-first messenger. Respect the blur.
        </div>
      </div>
    </div>
  );
}
