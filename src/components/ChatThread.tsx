import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Bell,
  BellOff,
  ChevronDown,
  Info,
  Lock,
  MoreVertical,
  Phone,
  Search,
  Star,
  Timer,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useClickOutside, useMediaQuery, useStickyScroll } from '../lib/hooks';
import { useStoreApi, useStoreState } from '../lib/store';
import { dayLabel, isSameDay, lastSeenLabel } from '../lib/time';
import type { Message } from '../lib/types';
import { Avatar } from './Avatar';
import { Composer } from './Composer';
import { MessageBubble } from './MessageBubble';
import { useToast } from './Toast';

interface ChatThreadProps {
  chatId: string;
  onBack: () => void;
  onOpenInfo: (chatId: string) => void;
  onStartCall: (chatId: string, kind: 'voice' | 'video') => void;
}

export function ChatThread({ chatId, onBack, onOpenInfo, onStartCall }: ChatThreadProps) {
  const state = useStoreState();
  const api = useStoreApi();
  const { toast } = useToast();
  const isDesktop = useMediaQuery('(min-width: 900px)');
  const chat = state.chats.find((item) => item.id === chatId);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [find, setFind] = useState('');
  const [media, setMedia] = useState<string | null>(null);
  const menuRef = useClickOutside<HTMLDivElement>(() => setMenuOpen(false));
  const searchInput = useRef<HTMLInputElement>(null);

  const messages = useMemo(
    () =>
      state.messages
        .filter((message) => message.chatId === chatId)
        .slice()
        .sort((a, b) => a.at - b.at),
    [state.messages, chatId],
  );

  const typing = state.typing[chatId];

  useEffect(() => {
    api.markRead(chatId);
    setReplyTo(null);
    setMenuOpen(false);
    setSearchOpen(false);
    setFind('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId]);

  useEffect(() => {
    api.markRead(chatId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!media) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMedia(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [media]);

  const scroll = useStickyScroll<HTMLDivElement>(messages.length + (typing ? 1 : 0));

  const visible = useMemo(() => {
    const q = find.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((message) => !message.deleted && message.text?.toLowerCase().includes(q));
  }, [messages, find]);

  if (!chat) return null;

  const status = typing
    ? chat.group
      ? `${typing.name.split(' ')[0]} is typing…`
      : 'typing…'
    : chat.group
      ? `${chat.members?.length ?? 0} members`
      : lastSeenLabel(chat.lastSeen, chat.presence);

  return (
    <div className={`thread wp-${chat.wallpaper}`}>
      <div className="thread-bg" aria-hidden="true" />

      <header className="thread-header">
        <button type="button" className="icon-btn thread-header__back" onClick={onBack} aria-label="Back to chats">
          <ArrowLeft size={20} />
        </button>

        <button type="button" className="thread-id" onClick={() => onOpenInfo(chat.id)}>
          <Avatar
            name={chat.name}
            hue={chat.hue}
            emoji={chat.emoji}
            photo={chat.photo}
            size={42}
            presence={chat.presence}
            showPresence={!chat.group}
          />
          <span className="thread-id__text">
            <span className="thread-id__name">{chat.name}</span>
            <span className={`thread-id__status ${typing ? 'is-typing' : ''}`}>
              {typing && <i className="typing-dot" />}
              {status}
            </span>
          </span>
        </button>

        <div className="thread-header__actions">
          <button
            type="button"
            className="icon-btn thread-header__search"
            aria-label="Search in conversation"
            onClick={() => setSearchOpen((value) => !value)}
          >
            <Search size={18} />
          </button>
          <button type="button" className="icon-btn" aria-label="Voice call" onClick={() => onStartCall(chat.id, 'voice')}>
            <Phone size={18} />
          </button>
          <button type="button" className="icon-btn" aria-label="Video call" onClick={() => onStartCall(chat.id, 'video')}>
            <Video size={19} />
          </button>
          <div className="thread-header__menu" ref={menuRef}>
            <button
              type="button"
              className="icon-btn"
              aria-label="Conversation options"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((value) => !value)}
            >
              <MoreVertical size={18} />
            </button>
            {menuOpen && (
              <div className="menu menu--right" role="menu">
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onOpenInfo(chat.id); }}>
                  <Info size={15} /> Chat info
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setSearchOpen(true); }}>
                  <Search size={15} /> Search messages
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    api.updateChat(chat.id, { muted: !chat.muted });
                    toast(chat.muted ? 'Notifications on' : 'Notifications muted');
                    setMenuOpen(false);
                  }}
                >
                  {chat.muted ? <Bell size={15} /> : <BellOff size={15} />}
                  {chat.muted ? 'Unmute notifications' : 'Mute notifications'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    api.updateChat(chat.id, { favorite: !chat.favorite });
                    toast(chat.favorite ? 'Removed from favourites' : 'Added to favourites');
                    setMenuOpen(false);
                  }}
                >
                  <Star size={15} /> {chat.favorite ? 'Remove favourite' : 'Add to favourites'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const next = chat.disappearing === '24h' ? 'off' : '24h';
                    api.updateChat(chat.id, { disappearing: next });
                    toast(next === 'off' ? 'Disappearing messages off' : 'Disappearing messages: 24 hours', 'info');
                    setMenuOpen(false);
                  }}
                >
                  <Timer size={15} /> Disappearing messages
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="menu__danger"
                  onClick={() => {
                    api.deleteChat(chat.id);
                    setMenuOpen(false);
                    toast('Conversation deleted', 'danger');
                    if (!isDesktop) onBack();
                  }}
                >
                  <Trash2 size={15} /> Delete chat
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {searchOpen && (
        <div className="thread-search">
          <Search size={15} />
          <input
            ref={searchInput}
            value={find}
            onChange={(event) => setFind(event.target.value)}
            placeholder="Search messages…"
            aria-label="Search messages in conversation"
          />
          <span className="thread-search__count">{visible.length}</span>
          <button type="button" className="icon-btn icon-btn--tiny" onClick={() => { setSearchOpen(false); setFind(''); }} aria-label="Close search">
            <X size={15} />
          </button>
        </div>
      )}

      <div className="thread-body" ref={scroll.ref}>
        <div className="thread-content">
          <div className="chat-note">
            <Lock size={12} />
            <span>
              Messages and calls are end-to-end encrypted.{' '}
              {chat.group ? 'Only members of this group can read them.' : `Only you and ${chat.name.split(' ')[0]} can read them.`}
            </span>
          </div>
          {chat.disappearing === '24h' && (
            <div className="chat-note chat-note--timer">
              <Timer size={12} />
              <span>Disappearing messages are on · 24 hours</span>
            </div>
          )}

          {find.trim() && visible.length === 0 && (
            <div className="chat-note">
              <Search size={12} />
              <span>No messages match “{find}”.</span>
            </div>
          )}

          {visible.length === 0 && messages.length === 0 && (
            <div className="thread-empty">
              <Avatar name={chat.name} hue={chat.hue} emoji={chat.emoji} size={78} />
              <h2>{chat.name}</h2>
              <p>
                This is the very beginning of your conversation with {chat.name.split(' ')[0]}. Say hello, share a photo,
                or send a voice note.
              </p>
            </div>
          )}

          {visible.map((message, index) => {
            const previous = visible[index - 1];
            const next = visible[index + 1];
            const showDay = !previous || !isSameDay(previous.at, message.at);
            const firstOfGroup =
              showDay || !previous || previous.authorId !== message.authorId || message.at - previous.at > 5 * 60_000;
            const lastOfGroup =
              !next ||
              !isSameDay(next.at, message.at) ||
              next.authorId !== message.authorId ||
              next.at - message.at > 5 * 60_000;
            return (
              <div key={message.id}>
                {showDay && (
                  <div className="day-sep">
                    <span>{dayLabel(message.at)}</span>
                  </div>
                )}
                <MessageBubble
                  message={message}
                  chat={chat}
                  firstOfGroup={firstOfGroup}
                  lastOfGroup={lastOfGroup}
                  showAvatar={chat.group && message.authorId !== 'you' && lastOfGroup}
                  onReply={(target) => setReplyTo(target)}
                  onViewMedia={(src) => setMedia(src)}
                  highlight={!!find && !!message.text?.toLowerCase().includes(find.toLowerCase())}
                />
              </div>
            );
          })}

          {typing && !find && (
            <div className="typing-row">
              {chat.group && <Avatar name={typing.name} hue={chat.hue} emoji={chat.emoji} size={26} />}
              <div className="typing-bubble" aria-label={`${typing.name} is typing`}>
                {chat.group && <span className="typing-bubble__name">{typing.name.split(' ')[0]}</span>}
                <span className="typing-bubble__dots">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {!scroll.atBottom && (
        <button type="button" className="scroll-down" onClick={scroll.jumpToBottom} aria-label="Scroll to latest messages">
          <ChevronDown size={18} />
          <span className="scroll-down__badge" />
        </button>
      )}

      <Composer chat={chat} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} />

      {media &&
        createPortal(
          <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo" onClick={() => setMedia(null)}>
            <button type="button" className="lightbox__close" aria-label="Close photo" onClick={() => setMedia(null)}>
              <X size={20} />
            </button>
            <img src={media} alt="" onClick={(event) => event.stopPropagation()} />
          </div>,
          document.body,
        )}
    </div>
  );
}
