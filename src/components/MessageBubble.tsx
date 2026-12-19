import { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Copy,
  CornerUpLeft,
  MoreHorizontal,
  Pause,
  Play,
  SmilePlus,
  Trash2,
} from 'lucide-react';
import { REACTION_SET } from '../lib/demo';
import { useClickOutside, useLongPress } from '../lib/hooks';
import { useStoreApi, useStoreState } from '../lib/store';
import { clock, durationLabel } from '../lib/time';
import type { Chat, Message } from '../lib/types';
import { Avatar, Ticks } from './Avatar';
import { Sheet } from './Sheet';
import { useToast } from './Toast';

interface MessageBubbleProps {
  message: Message;
  chat: Chat;
  firstOfGroup: boolean;
  lastOfGroup: boolean;
  showAvatar: boolean;
  onReply: (message: Message) => void;
  onViewMedia: (src: string) => void;
  highlight?: boolean;
}

const barsFor = (id: string, count = 26) => {
  let seed = 0;
  for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) | 0;
  return Array.from({ length: count }, (_, i) => {
    const value = Math.abs(Math.sin(seed + i * 1.7) * 1000) % 100;
    return 22 + Math.round((value / 100) * 78 * (0.55 + 0.45 * Math.sin((i / count) * Math.PI)));
  });
};

export function MessageBubble({
  message,
  chat,
  firstOfGroup,
  lastOfGroup,
  showAvatar,
  onReply,
  onViewMedia,
  highlight,
}: MessageBubbleProps) {
  const state = useStoreState();
  const api = useStoreApi();
  const { toast } = useToast();
  const [reactOpen, setReactOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const reactRef = useClickOutside<HTMLDivElement>(() => setReactOpen(false));
  const audioTimer = useRef<number | null>(null);

  const mine = message.authorId === 'you';
  const author = chat.members?.find((member) => member.id === message.authorId);
  const replyTarget = message.replyTo ? state.messages.find((m) => m.id === message.replyTo) : undefined;
  const toolRef = useRef<HTMLDivElement | null>(null);

  const longPress = useLongPress(() => setReactOpen(true));

  useEffect(() => {
    if (!playing) return;
    const duration = Math.max(1, message.duration ?? 1);
    audioTimer.current = window.setInterval(() => {
      setProgress((value) => {
        const next = value + 0.1 / duration;
        if (next >= 1) {
          setPlaying(false);
          return 0;
        }
        return next;
      });
    }, 100);
    return () => {
      if (audioTimer.current) window.clearInterval(audioTimer.current);
    };
  }, [playing, message.duration]);

  const reactions = message.reactions ?? [];
  const groupedReactions = Array.from(
    reactions.reduce((map, reaction) => {
      map.set(reaction.emoji, (map.get(reaction.emoji) ?? 0) + 1);
      return map;
    }, new Map<string, number>()),
  );

  const toggleReaction = (emoji: string) => {
    api.react(message.id, emoji);
    setReactOpen(false);
  };

  if (message.kind === 'system') {
    return (
      <div className="system-note">
        <span>{message.text}</span>
      </div>
    );
  }

  const bubbleClasses = [
    'msg',
    mine ? 'msg--mine' : 'msg--theirs',
    firstOfGroup ? 'is-first' : 'is-stacked',
    lastOfGroup ? 'is-last' : '',
    message.kind === 'image' ? 'msg--media' : '',
    message.kind === 'voice' ? 'msg--voice' : '',
    highlight ? 'is-highlight' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="msg-row" data-mine={mine}>
      {!mine && (
        <div className="msg-avatar">
          {showAvatar ? (
            <Avatar
              name={author?.name ?? chat.name}
              hue={author?.hue ?? chat.hue}
              emoji={author?.emoji ?? chat.emoji}
              size={28}
            />
          ) : (
            <span className="msg-avatar__spacer" />
          )}
        </div>
      )}

      <div className="msg-wrap" data-mine={mine}>
        <div
          className={bubbleClasses}
          data-author-hue={message.authorHue}
          {...longPress}
          onDoubleClick={() => toggleReaction('❤️')}
        >
          {chat.group && !mine && firstOfGroup && (
            <span className="msg__author" style={{ color: `hsl(${message.authorHue ?? chat.hue} 72% 72%)` }}>
              {message.authorName ?? chat.name}
            </span>
          )}

          {replyTarget && (
            <div className="msg__quote">
              <span className="msg__quote-author">{replyTarget.authorId === 'you' ? 'You' : replyTarget.authorName}</span>
              <span className="msg__quote-text">
                {replyTarget.deleted
                  ? 'Deleted message'
                  : replyTarget.kind === 'image'
                    ? '📷 Photo'
                    : replyTarget.kind === 'voice'
                      ? '🎙 Voice message'
                      : replyTarget.text}
              </span>
            </div>
          )}

          {message.deleted ? (
            <span className="msg__deleted">
              <Ban size={13} /> This message was deleted
            </span>
          ) : message.kind === 'image' && message.media ? (
            <div className="msg__media-wrap">
              <button type="button" className="msg__media" onClick={() => onViewMedia(message.media!)}>
                <img src={message.media} alt={message.text ?? 'Shared photo'} loading="lazy" />
              </button>
              {message.text && <p className="msg__caption">{message.text}</p>}
            </div>
          ) : message.kind === 'voice' ? (
            <div className="msg__voice">
              <button
                type="button"
                className="voice-play"
                onClick={() => setPlaying((value) => !value)}
                aria-label={playing ? 'Pause voice message' : 'Play voice message'}
              >
                {playing ? <Pause size={15} /> : <Play size={15} style={{ marginLeft: 1 }} />}
              </button>
              <div className="voice-wave" aria-hidden="true">
                {barsFor(message.id).map((height, index) => {
                  const active = index / 26 <= progress;
                  return (
                    <span
                      key={index}
                      className={active ? 'is-played' : ''}
                      style={{ height: `${height}%` }}
                    />
                  );
                })}
              </div>
              <span className="voice-time">{durationLabel(Math.max(0, Math.round((message.duration ?? 0) * (1 - progress))))}</span>
            </div>
          ) : (
            <span className="msg__text">{message.text}</span>
          )}

          <span className="msg__meta">
            {message.editedAt && <span className="msg__edited">edited</span>}
            <span>{clock(message.at)}</span>
            {mine && <Ticks status={message.status} />}
          </span>

          {reactOpen && (
            <div className={`reaction-pop ${mine ? 'reaction-pop--mine' : ''}`} ref={reactRef} role="group" aria-label="Add reaction">
              {REACTION_SET.slice(0, 6).map((emoji) => (
                <button key={emoji} type="button" onClick={() => toggleReaction(emoji)} aria-label={`React with ${emoji}`}>
                  {emoji}
                </button>
              ))}
              <button
                type="button"
                className="reaction-pop__more"
                onClick={() => {
                  setReactOpen(false);
                  setMenuOpen(true);
                }}
                aria-label="More actions"
              >
                <MoreHorizontal size={15} />
              </button>
            </div>
          )}
        </div>

        {groupedReactions.length > 0 && (
          <div className="msg-reactions" data-mine={mine}>
            {groupedReactions.map(([emoji, count]) => {
              const mineReacted = reactions.some((r) => r.by === 'you' && r.emoji === emoji);
              return (
                <button
                  key={emoji}
                  type="button"
                  className={`reaction-pill ${mineReacted ? 'is-mine' : ''}`}
                  onClick={() => api.react(message.id, emoji)}
                  aria-label={`${count} ${emoji} reactions`}
                >
                  <span>{emoji}</span>
                  {count > 1 && <b>{count}</b>}
                </button>
              );
            })}
            <button
              type="button"
              className="reaction-pill reaction-pill--add"
              onClick={() => setReactOpen(true)}
              aria-label="Add reaction"
            >
              <SmilePlus size={13} />
            </button>
          </div>
        )}

        <div className="msg-tools" ref={toolRef} data-mine={mine}>
          <button type="button" onClick={() => setReactOpen((v) => !v)} aria-label="React">
            <SmilePlus size={14} />
          </button>
          <button type="button" onClick={() => onReply(message)} aria-label="Reply">
            <CornerUpLeft size={14} />
          </button>
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Message options">
            <MoreHorizontal size={14} />
          </button>
        </div>
      </div>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title="Message" subtitle={chat.name}>
        <div className="emoji-strip" role="group" aria-label="React">
          {REACTION_SET.map((emoji) => (
            <button key={emoji} type="button" onClick={() => { api.react(message.id, emoji); setMenuOpen(false); }}>
              {emoji}
            </button>
          ))}
        </div>
        <div className="action-list">
          <button
            type="button"
            className="action-list__item"
            onClick={() => {
              onReply(message);
              setMenuOpen(false);
            }}
          >
            <CornerUpLeft size={17} /> Reply
          </button>
          <button
            type="button"
            className="action-list__item"
            onClick={async () => {
              try {
                await navigator.clipboard?.writeText(message.text ?? '');
                toast('Copied to clipboard');
              } catch {
                toast('Could not copy', 'danger');
              }
              setMenuOpen(false);
            }}
          >
            <Copy size={17} /> Copy text
          </button>
          {mine && (
            <button
              type="button"
              className="action-list__item action-list__item--danger"
              onClick={() => {
                api.deleteMessage(message.id);
                toast('Message deleted', 'danger');
                setMenuOpen(false);
              }}
            >
              <Trash2 size={17} /> Delete message
            </button>
          )}
        </div>
      </Sheet>
    </div>
  );
}
