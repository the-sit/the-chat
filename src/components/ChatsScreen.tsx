import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BellOff,
  Bell,
  Check,
  MoreVertical,
  Pin,
  PinOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Avatar, Ticks } from './Avatar';
import { LogoMark } from './Brand';
import { useToast } from './Toast';
import { useClickOutside, useLongPress } from '../lib/hooks';
import { chatById, lastMessageOf, sortChats, unreadCount, useStoreApi, useStoreState } from '../lib/store';
import { durationLabel, listTime } from '../lib/time';
import type { Chat, FilterKey } from '../lib/types';

interface ChatsScreenProps {
  activeChatId: string | null;
  searchToken: number;
  onOpenChat: (id: string) => void;
  onOpenStory: (storyId: string) => void;
  onAddStory: () => void;
  onNewChat: () => void;
  onOpenProfile: () => void;
}

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'groups', label: 'Groups' },
  { key: 'pinned', label: 'Pinned' },
];

export function ChatsScreen({
  activeChatId,
  searchToken,
  onOpenChat,
  onOpenStory,
  onAddStory,
  onNewChat,
  onOpenProfile,
}: ChatsScreenProps) {
  const state = useStoreState();
  const api = useStoreApi();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchToken > 0) {
      setQuery('');
      searchRef.current?.focus();
    }
  }, [searchToken]);

  const chats = useMemo(() => sortChats(state), [state]);
  const archived = useMemo(() => {
    const all = state.chats.filter((c) => c.archived).slice();
    return all.sort((a, b) => (lastMessageOf(state, b.id)?.at ?? 0) - (lastMessageOf(state, a.id)?.at ?? 0));
  }, [state]);

  const counts = useMemo(
    () => ({
      all: chats.length,
      unread: chats.filter((c) => unreadCount(state, c) > 0).length,
      groups: chats.filter((c) => c.group).length,
      pinned: chats.filter((c) => c.pinned).length,
    }),
    [chats, state],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chats.filter((chat) => {
      if (filter === 'unread' && unreadCount(state, chat) === 0) return false;
      if (filter === 'groups' && !chat.group) return false;
      if (filter === 'pinned' && !chat.pinned) return false;
      if (!q) return true;
      if (chat.name.toLowerCase().includes(q)) return true;
      if (chat.members?.some((m) => m.name.toLowerCase().includes(q))) return true;
      return state.messages.some(
        (m) => m.chatId === chat.id && !m.deleted && m.text?.toLowerCase().includes(q),
      );
    });
  }, [chats, filter, query, state]);

  const pinnedRows = filtered.filter((chat) => chat.pinned);
  const otherRows = filtered.filter((chat) => !chat.pinned);
  const myStory = state.stories.find((story) => story.mine);
  const storyList = state.stories.filter((story) => !story.mine && story.items.length > 0);
  const unreadTotal = useMemo(() => chats.reduce((sum, chat) => sum + unreadCount(state, chat), 0), [chats, state]);
  const isSearching = query.trim().length > 0;

  return (
    <div className="chats-screen">
      <header className="list-header">
        <div className="brand-row">
          <div className="brand-lockup">
            <LogoMark size={32} />
            <div className="brand-text">
              <span className="brand-name">
                aura<span>.</span>
              </span>
              <span className="brand-sub">
                {unreadTotal > 0 ? `${unreadTotal} unread · stay close` : 'conversations in deep glass'}
              </span>
            </div>
          </div>
          <div className="brand-actions">
            <button type="button" className="icon-btn" onClick={onNewChat} aria-label="New chat">
              <Plus size={19} />
            </button>
            <button type="button" className="avatar-btn" onClick={onOpenProfile} aria-label="Your profile">
              <Avatar name={state.profile.name} hue={state.profile.hue} emoji={state.profile.emoji} size={34} />
            </button>
          </div>
        </div>

        <label className="search-field">
          <Search size={16} className="search-field__icon" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chats or messages…"
            aria-label="Search chats"
          />
          {query ? (
            <button type="button" className="search-field__clear" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={14} />
            </button>
          ) : (
            <kbd className="search-field__kbd">⌘K</kbd>
          )}
        </label>

        <div className="filter-row" role="tablist" aria-label="Chat filters">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className="chip"
              data-active={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
              <span className="chip__count">{counts[key]}</span>
            </button>
          ))}
        </div>
      </header>

      {!isSearching && (
        <div className="stories" aria-label="Stories">
          <button type="button" className="story-chip" onClick={myStory ? () => onOpenStory(myStory.id) : onAddStory}>
            <span className={`story-ring ${myStory ? 'is-unseen' : 'is-mine'}`}>
              <span className="story-ring__inner">
                <Avatar name={state.profile.name} hue={state.profile.hue} emoji={state.profile.emoji} size={54} />
              </span>
              {!myStory && (
                <span className="story-add">
                  <Plus size={13} strokeWidth={2.6} />
                </span>
              )}
            </span>
            <span className="story-chip__name">Your story</span>
          </button>
          {storyList.map((story) => {
            const seen = state.seenStories.includes(story.id);
            return (
              <button key={story.id} type="button" className="story-chip" onClick={() => onOpenStory(story.id)}>
                <span className={`story-ring ${seen ? 'is-seen' : 'is-unseen'}`}>
                  <span className="story-ring__inner">
                    <Avatar name={story.name} hue={story.hue} emoji={story.emoji} size={54} />
                  </span>
                </span>
                <span className="story-chip__name">{story.name.split(' ')[0]}</span>
              </button>
            );
          })}
          <button type="button" className="story-chip story-chip--more" onClick={onAddStory}>
            <span className="story-ring story-ring--ghost">
              <span className="story-ring__inner">
                <Sparkles size={22} />
              </span>
            </span>
            <span className="story-chip__name">Post</span>
          </button>
        </div>
      )}

      <div className="chat-list">
        {isSearching && (
          <div className="list-caption">
            {filtered.length} {filtered.length === 1 ? 'conversation' : 'conversations'} matching “{query}”
          </div>
        )}

        {pinnedRows.length > 0 && (
          <>
            <div className="section-label">
              <Pin size={11} />
              Pinned
            </div>
            {pinnedRows.map((chat) => (
              <ChatRow
                key={chat.id}
                chat={chat}
                active={activeChatId === chat.id}
                openMenu={menuFor === chat.id}
                onOpen={() => onOpenChat(chat.id)}
                onMenu={() => setMenuFor((current) => (current === chat.id ? null : chat.id))}
                onCloseMenu={() => setMenuFor(null)}
                onAction={(action) => {
                  setMenuFor(null);
                  if (action === 'pin') {
                    api.updateChat(chat.id, { pinned: !chat.pinned });
                    toast(chat.pinned ? 'Unpinned conversation' : 'Pinned conversation');
                  }
                  if (action === 'mute') {
                    api.updateChat(chat.id, { muted: !chat.muted });
                    toast(chat.muted ? 'Notifications on' : 'Notifications muted');
                  }
                  if (action === 'read') {
                    api.markRead(chat.id);
                    toast('Marked as read');
                  }
                  if (action === 'archive') {
                    api.updateChat(chat.id, { archived: true });
                    toast('Archived conversation', 'info');
                  }
                  if (action === 'delete') {
                    api.deleteChat(chat.id);
                    toast('Conversation deleted', 'danger');
                  }
                }}
              />
            ))}
          </>
        )}

        {otherRows.length > 0 && (
          <div className="section-label">
            <span className="section-label__dot" />
            {pinnedRows.length > 0 ? 'All chats' : isSearching ? 'Results' : 'Recent'}
          </div>
        )}

        {otherRows.map((chat) => (
          <ChatRow
            key={chat.id}
            chat={chat}
            active={activeChatId === chat.id}
            openMenu={menuFor === chat.id}
            onOpen={() => onOpenChat(chat.id)}
            onMenu={() => setMenuFor((current) => (current === chat.id ? null : chat.id))}
            onCloseMenu={() => setMenuFor(null)}
            onAction={(action) => {
              setMenuFor(null);
              if (action === 'pin') {
                api.updateChat(chat.id, { pinned: !chat.pinned });
                toast(chat.pinned ? 'Unpinned conversation' : 'Pinned conversation');
              }
              if (action === 'mute') {
                api.updateChat(chat.id, { muted: !chat.muted });
                toast(chat.muted ? 'Notifications on' : 'Notifications muted');
              }
              if (action === 'read') {
                api.markRead(chat.id);
                toast('Marked as read');
              }
              if (action === 'archive') {
                api.updateChat(chat.id, { archived: true });
                toast('Archived conversation', 'info');
              }
              if (action === 'delete') {
                api.deleteChat(chat.id);
                toast('Conversation deleted', 'danger');
              }
            }}
          />
        ))}

        {filtered.length === 0 && (
          <div className="empty-list">
            <span className="empty-list__orb">
              <Search size={22} />
            </span>
            <h3>Nothing here yet</h3>
            <p>
              {isSearching
                ? 'Try a different name, keyword, or filter.'
                : filter === 'unread'
                  ? 'You are all caught up. Enjoy the quiet.'
                  : 'Start a conversation and it will appear here.'}
            </p>
            <button type="button" className="button button--soft" onClick={onNewChat}>
              <Plus size={16} /> New chat
            </button>
          </div>
        )}

        {archived.length > 0 && (
          <div className="archived-block">
            <button type="button" className="archived-toggle" onClick={() => setShowArchived((v) => !v)}>
              <Archive size={15} />
              <span>Archived</span>
              <span className="archived-toggle__count">{archived.length}</span>
              <span className="archived-toggle__chev">{showArchived ? '−' : '+'}</span>
            </button>
            {showArchived &&
              archived.map((chat) => (
                <ChatRow
                  key={chat.id}
                  chat={chat}
                  active={activeChatId === chat.id}
                  openMenu={menuFor === chat.id}
                  onOpen={() => onOpenChat(chat.id)}
                  onMenu={() => setMenuFor((current) => (current === chat.id ? null : chat.id))}
                  onCloseMenu={() => setMenuFor(null)}
                  onAction={(action) => {
                    setMenuFor(null);
                    if (action === 'pin') {
                      api.updateChat(chat.id, { pinned: !chat.pinned });
                      toast(chat.pinned ? 'Unpinned conversation' : 'Pinned conversation');
                    }
                    if (action === 'mute') {
                      api.updateChat(chat.id, { muted: !chat.muted });
                      toast(chat.muted ? 'Notifications on' : 'Notifications muted');
                    }
                    if (action === 'read') {
                      api.markRead(chat.id);
                      toast('Marked as read');
                    }
                    if (action === 'archive') {
                      api.updateChat(chat.id, { archived: false });
                      toast('Moved back to chats');
                    }
                    if (action === 'delete') {
                      api.deleteChat(chat.id);
                      toast('Conversation deleted', 'danger');
                    }
                  }}
                />
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

type RowAction = 'pin' | 'mute' | 'read' | 'archive' | 'delete';

interface ChatRowProps {
  chat: Chat;
  active: boolean;
  openMenu: boolean;
  onOpen: () => void;
  onMenu: () => void;
  onCloseMenu: () => void;
  onAction: (action: RowAction) => void;
}

function ChatRow({ chat, active, openMenu, onOpen, onMenu, onCloseMenu, onAction }: ChatRowProps) {
  const state = useStoreState();
  const last = lastMessageOf(state, chat.id);
  const unread = unreadCount(state, chat);
  const typing = state.typing[chat.id];
  const menuRef = useClickOutside<HTMLDivElement>(onCloseMenu);
  const longPressFired = useRef(false);
  const longPress = useLongPress(() => {
    longPressFired.current = true;
    onMenu();
    window.setTimeout(() => {
      longPressFired.current = false;
    }, 700);
  }, 480);
  const isMine = last?.authorId === 'you';

  const preview = (() => {
    if (typing) return <span className="typing-text">typing…</span>;
    if (chat.draft) return <span className="draft-text">Draft: {chat.draft}</span>;
    if (!last) return <span className="muted">Say hello 👋</span>;
    if (last.deleted) return <span className="muted">Message deleted</span>;
    const prefix =
      chat.group && last.authorId !== 'you' && last.authorName ? `${last.authorName.split(' ')[0]}: ` : '';
    if (last.kind === 'image') return `${prefix}📷 Photo`;
    if (last.kind === 'voice') return `${prefix}🎙 Voice message · ${durationLabel(last.duration ?? 0)}`;
    if (last.kind === 'system') return last.text;
    return `${prefix}${last.text ?? ''}`;
  })();

  return (
    <div className="chat-row-wrap">
      <button
        type="button"
        className="chat-row"
        data-active={active}
        {...longPress}
        onClick={() => {
          if (longPressFired.current) {
            longPressFired.current = false;
            return;
          }
          onOpen();
        }}
        aria-label={`Open chat with ${chat.name}`}
      >
        <Avatar
          name={chat.name}
          hue={chat.hue}
          emoji={chat.emoji}
          photo={chat.photo}
          size={52}
          presence={chat.presence}
          showPresence={!chat.group}
        />
        <span className="chat-row__body">
          <span className="chat-row__top">
            <span className="chat-row__name">
              {chat.name}
              {chat.muted && <BellOff size={12} className="chat-row__muted" />}
            </span>
            <span className="chat-row__time">
              {last ? listTime(last.at) : ''}
            </span>
          </span>
          <span className="chat-row__bottom">
            <span className="chat-row__preview">
              {isMine && last && last.kind === 'text' && !typing && !chat.draft && (
                <span className="chat-row__ticks">
                  <Ticks status={last.status} />
                </span>
              )}
              <span className="chat-row__preview-text">{preview}</span>
            </span>
            {unread > 0 ? (
              <span className="unread-badge" aria-label={`${unread} unread`}>
                {unread > 99 ? '99+' : unread}
              </span>
            ) : chat.pinned ? (
              <Pin size={12} className="chat-row__pin" />
            ) : null}
          </span>
        </span>
      </button>

      <div className="chat-row__menu" ref={menuRef}>
        <button
          type="button"
          className="icon-btn icon-btn--tiny chat-row__menu-btn"
          aria-label={`Options for ${chat.name}`}
          aria-expanded={openMenu}
          onClick={onMenu}
        >
          <MoreVertical size={16} />
        </button>
        {openMenu && (
          <div className="menu" role="menu">
            <button type="button" role="menuitem" onClick={() => onAction('pin')}>
              {chat.pinned ? <PinOff size={15} /> : <Pin size={15} />}
              {chat.pinned ? 'Unpin' : 'Pin'}
            </button>
            <button type="button" role="menuitem" onClick={() => onAction('mute')}>
              {chat.muted ? <Bell size={15} /> : <BellOff size={15} />}
              {chat.muted ? 'Unmute' : 'Mute'}
            </button>
            <button type="button" role="menuitem" onClick={() => onAction('read')}>
              <Check size={15} /> Mark as read
            </button>
            <button type="button" role="menuitem" onClick={() => onAction('archive')}>
              {chat.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
              {chat.archived ? 'Unarchive' : 'Archive'}
            </button>
            <button type="button" role="menuitem" className="menu__danger" onClick={() => onAction('delete')}>
              <Trash2 size={15} /> Delete chat
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function useChatTitle(chatId: string | null): string {
  const state = useStoreState();
  return chatById(state, chatId)?.name ?? 'Aura';
}
