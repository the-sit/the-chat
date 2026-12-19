import { Aperture, MessageCircle, Phone, Plus, Settings2 } from 'lucide-react';
import type { ScreenName } from '../lib/types';
import type { Profile } from '../lib/types';
import { Avatar } from './Avatar';
import { LogoMark } from './Brand';

const ITEMS: { key: ScreenName; label: string; Icon: typeof MessageCircle }[] = [
  { key: 'chats', label: 'Chats', Icon: MessageCircle },
  { key: 'updates', label: 'Updates', Icon: Aperture },
  { key: 'calls', label: 'Calls', Icon: Phone },
  { key: 'settings', label: 'Settings', Icon: Settings2 },
];

interface RailProps {
  screen: ScreenName;
  unread: number;
  profile: Profile;
  onNavigate: (screen: ScreenName) => void;
  onNewChat: () => void;
  onOpenProfile: () => void;
}

export function Rail({ screen, unread, profile, onNavigate, onNewChat, onOpenProfile }: RailProps) {
  return (
    <aside className="rail" aria-label="Primary">
      <div className="rail__brand">
        <LogoMark size={38} />
        <span className="rail__word">
          aura<span>.</span>
        </span>
      </div>

      <nav className="rail__nav">
        {ITEMS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            className="rail__item"
            data-active={screen === key}
            aria-current={screen === key ? 'page' : undefined}
            onClick={() => onNavigate(key)}
          >
            <span className="rail__icon">
              <Icon size={20} strokeWidth={1.9} />
              {key === 'chats' && unread > 0 && <i className="rail__dot" />}
            </span>
            <span className="rail__label">{label}</span>
          </button>
        ))}
      </nav>

      <div className="rail__spacer" />

      <button type="button" className="rail__new" onClick={onNewChat}>
        <Plus size={19} strokeWidth={2.1} />
        <span className="rail__label">New chat</span>
      </button>

      <button type="button" className="rail__me" onClick={onOpenProfile} aria-label="Your profile">
        <Avatar name={profile.name} hue={profile.hue} emoji={profile.emoji} size={36} />
        <span className="rail__label">
          <b>{profile.name}</b>
          <small>View profile</small>
        </span>
      </button>
    </aside>
  );
}

interface BottomNavProps {
  screen: ScreenName;
  unread: number;
  onNavigate: (screen: ScreenName) => void;
}

export function BottomNav({ screen, unread, onNavigate }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      {ITEMS.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          className="nav-item"
          data-active={screen === key}
          aria-label={label}
          aria-current={screen === key ? 'page' : undefined}
          onClick={() => onNavigate(key)}
        >
          <span className="nav-item__icon">
            <Icon size={21} strokeWidth={1.9} />
            {key === 'chats' && unread > 0 && screen !== 'chats' && <i className="nav-item__dot" />}
          </span>
          <span className="nav-item__label">{label}</span>
        </button>
      ))}
    </nav>
  );
}
