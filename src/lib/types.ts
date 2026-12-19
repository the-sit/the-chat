export type Presence = 'online' | 'away' | 'offline';

export type MessageKind = 'text' | 'image' | 'voice' | 'system' | 'sticker' | 'file';

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';

export interface Member {
  id: string;
  name: string;
  hue: number;
  emoji?: string;
}

export interface Chat {
  id: string;
  name: string;
  hue: number;
  emoji?: string;
  photo?: string;
  group: boolean;
  members?: Member[];
  presence: Presence;
  lastSeen?: number;
  bio?: string;
  phone?: string;
  pinned?: boolean;
  muted?: boolean;
  archived?: boolean;
  favorite?: boolean;
  lastReadAt: number;
  wallpaper: number;
  draft?: string;
  disappearing?: 'off' | '24h' | '7d' | '90d';
}

export interface Reaction {
  emoji: string;
  by: string;
}

export interface Message {
  id: string;
  chatId: string;
  authorId: string;
  authorName?: string;
  authorHue?: number;
  kind: MessageKind;
  text?: string;
  media?: string;
  duration?: number;
  status: MessageStatus;
  at: number;
  replyTo?: string;
  reactions?: Reaction[];
  editedAt?: number;
  deleted?: boolean;
}

export interface StoryItem {
  id: string;
  kind: 'text' | 'photo';
  text?: string;
  media?: string;
  hue: number;
  at: number;
  caption?: string;
}

export interface Story {
  id: string;
  name: string;
  hue: number;
  emoji?: string;
  mine?: boolean;
  items: StoryItem[];
}

export interface CallRecord {
  id: string;
  chatId: string;
  kind: 'voice' | 'video';
  direction: 'in' | 'out';
  missed?: boolean;
  at: number;
  durationSec: number;
}

export type ThemeMode = 'dark' | 'light' | 'system';

export type AccentKey = 'aurora' | 'emerald' | 'sunset' | 'rose' | 'ice' | 'violet' | 'amber';

export interface Settings {
  theme: ThemeMode;
  accent: AccentKey;
  glass: number;
  wallpaper: number;
  sounds: boolean;
  readReceipts: boolean;
  typingIndicators: boolean;
  autoReplies: boolean;
  reduceMotion: boolean;
  compact: boolean;
}

export interface Profile {
  id: string;
  name: string;
  about: string;
  hue: number;
  emoji?: string;
  phone: string;
}

export interface AppState {
  version: number;
  onboarded: boolean;
  profile: Profile;
  chats: Chat[];
  messages: Message[];
  stories: Story[];
  calls: CallRecord[];
  settings: Settings;
  seenStories: string[];
  typing: Record<string, { memberId: string; name: string } | null>;
}

export type ScreenName = 'chats' | 'updates' | 'calls' | 'settings';

export type FilterKey = 'all' | 'unread' | 'groups' | 'pinned';
