import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  Camera,
  FileText,
  ImageIcon,
  MapPin,
  Mic,
  Plus,
  Send,
  Smile,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { mediaUrl } from '../lib/assets';
import { useClickOutside } from '../lib/hooks';
import { useStoreApi } from '../lib/store';
import { durationLabel } from '../lib/time';
import type { Chat, Message } from '../lib/types';
import { useToast } from './Toast';

const EMOJIS = [
  '😀', '😄', '😅', '😂', '🥹', '😊', '😍', '😘',
  '😎', '🤩', '🤔', '😴', '🙃', '😇', '🥳', '😭',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
  '🔥', '✨', '🌊', '🌸', '🌈', '☀️', '🌙', '⭐',
  '👍', '👏', '🙌', '🤝', '🙏', '💪', '👀', '🫶',
  '🎉', '🎧', '📸', '☕', '🍲', '🥁', '✈️', '💌',
];

const PHOTOS = [mediaUrl('harbour.jpg'), mediaUrl('studio.jpg'), mediaUrl('coffee.jpg'), mediaUrl('beach.jpg')];

interface ComposerProps {
  chat: Chat;
  replyTo: Message | null;
  onCancelReply: () => void;
  onFocusInput?: () => void;
}

export function Composer({ chat, replyTo, onCancelReply, onFocusInput }: ComposerProps) {
  const api = useStoreApi();
  const { toast } = useToast();
  const [text, setText] = useState(chat.draft ?? '');
  const [panel, setPanel] = useState<'emoji' | 'attach' | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const rootRef = useClickOutside<HTMLDivElement>(() => setPanel(null));
  const photoIndex = useRef(0);
  const draftTimer = useRef<number | null>(null);
  const currentChat = useRef(chat.id);

  useEffect(() => {
    if (currentChat.current !== chat.id) {
      currentChat.current = chat.id;
      setText(chat.draft ?? '');
      setPanel(null);
      setRecording(false);
    }
  }, [chat.id, chat.draft]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [text]);

  useEffect(() => {
    if (draftTimer.current) window.clearTimeout(draftTimer.current);
    draftTimer.current = window.setTimeout(() => {
      if (text !== chat.draft) api.setDraft(chat.id, text);
    }, 600);
    return () => {
      if (draftTimer.current) window.clearTimeout(draftTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, chat.id]);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    if (recording) textareaRef.current?.blur();
  }, [recording]);

  const sendText = () => {
    const value = text.trim();
    if (!value) return;
    api.sendMessage(chat.id, { text: value, replyTo: replyTo?.id });
    setText('');
    onCancelReply();
    setPanel(null);
    requestAnimationFrame(() => textareaRef.current?.focus());
    onFocusInput?.();
  };

  const sendPhoto = () => {
    const media = PHOTOS[photoIndex.current % PHOTOS.length];
    photoIndex.current += 1;
    api.sendMessage(chat.id, { kind: 'image', media, replyTo: replyTo?.id });
    onCancelReply();
    setPanel(null);
    toast('Photo shared');
  };

  const finishRecording = (send: boolean) => {
    if (send) {
      api.sendMessage(chat.id, { kind: 'voice', duration: Math.max(1, seconds), replyTo: replyTo?.id });
      toast(`Voice note sent · ${durationLabel(Math.max(1, seconds))}`);
      onCancelReply();
    }
    setRecording(false);
    setSeconds(0);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendText();
    }
    if (event.key === 'Escape' && replyTo) onCancelReply();
  };

  return (
    <div className="composer" ref={rootRef}>
      {replyTo && (
        <div className="reply-banner">
          <div className="reply-banner__line" />
          <div className="reply-banner__body">
            <span className="reply-banner__author">
              Replying to {replyTo.authorId === 'you' ? 'yourself' : (replyTo.authorName ?? chat.name)}
            </span>
            <span className="reply-banner__text">
              {replyTo.kind === 'image' ? '📷 Photo' : replyTo.kind === 'voice' ? '🎙 Voice message' : replyTo.text}
            </span>
          </div>
          <button type="button" className="icon-btn icon-btn--tiny" onClick={onCancelReply} aria-label="Cancel reply">
            <X size={15} />
          </button>
        </div>
      )}

      {panel === 'emoji' && (
        <div className="composer-panel emoji-panel" role="dialog" aria-label="Emoji picker">
          <div className="emoji-panel__grid">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  setText((value) => value + emoji);
                  textareaRef.current?.focus();
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {panel === 'attach' && (
        <div className="composer-panel attach-panel" role="dialog" aria-label="Attach">
          <button type="button" className="attach-item" onClick={sendPhoto}>
            <span className="attach-item__orb attach-item__orb--photo"><ImageIcon size={20} /></span>
            <span>Photos</span>
          </button>
          <button type="button" className="attach-item" onClick={() => toast('Camera is not available in the demo', 'info')}>
            <span className="attach-item__orb attach-item__orb--camera"><Camera size={20} /></span>
            <span>Camera</span>
          </button>
          <button type="button" className="attach-item" onClick={() => toast('Documents are coming soon', 'info')}>
            <span className="attach-item__orb attach-item__orb--doc"><FileText size={20} /></span>
            <span>Document</span>
          </button>
          <button type="button" className="attach-item" onClick={() => toast('Location sharing is coming soon', 'info')}>
            <span className="attach-item__orb attach-item__orb--map"><MapPin size={20} /></span>
            <span>Location</span>
          </button>
          <button type="button" className="attach-item" onClick={() => toast('Contact cards are coming soon', 'info')}>
            <span className="attach-item__orb attach-item__orb--contact"><UserRound size={20} /></span>
            <span>Contact</span>
          </button>
          <button type="button" className="attach-item" onClick={() => { setRecording(true); setPanel(null); }}>
            <span className="attach-item__orb attach-item__orb--voice"><Mic size={20} /></span>
            <span>Voice note</span>
          </button>
        </div>
      )}

      <div className={`composer__inner ${recording ? 'is-recording' : ''}`}>
        <button
          type="button"
          className={`icon-btn composer__action ${panel === 'attach' ? 'is-active' : ''}`}
          aria-label="Attach"
          aria-expanded={panel === 'attach'}
          onClick={() => setPanel((current) => (current === 'attach' ? null : 'attach'))}
        >
          <Plus size={20} className={panel === 'attach' ? 'rotate-45' : ''} />
        </button>

        {recording ? (
          <div className="recorder">
            <span className="recorder__dot" />
            <span className="recorder__time">{durationLabel(seconds)}</span>
            <div className="recorder__wave" aria-hidden="true">
              {Array.from({ length: 22 }).map((_, index) => (
                <span key={index} style={{ animationDelay: `${index * 60}ms` }} />
              ))}
            </div>
            <span className="recorder__hint">Recording voice note</span>
            <button type="button" className="icon-btn icon-btn--tiny" onClick={() => finishRecording(false)} aria-label="Cancel recording">
              <Trash2 size={17} />
            </button>
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            className="composer__input"
            rows={1}
            value={text}
            placeholder={`Message ${chat.name.split(' ')[0]}…`}
            aria-label={`Message ${chat.name}`}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={onKeyDown}
          />
        )}

        <button
          type="button"
          className={`icon-btn composer__action ${panel === 'emoji' ? 'is-active' : ''}`}
          aria-label="Emoji"
          aria-expanded={panel === 'emoji'}
          onClick={() => setPanel((current) => (current === 'emoji' ? null : 'emoji'))}
        >
          <Smile size={20} />
        </button>

        {text.trim() ? (
          <button type="button" className="send-btn" onClick={sendText} aria-label="Send message">
            <Send size={18} />
          </button>
        ) : recording ? (
          <button type="button" className="send-btn" onClick={() => finishRecording(true)} aria-label="Send voice note">
            <Send size={18} />
          </button>
        ) : (
          <button
            type="button"
            className="send-btn send-btn--ghost"
            onClick={() => {
              setPanel(null);
              setRecording(true);
              setSeconds(0);
            }}
            aria-label="Record voice note"
          >
            <Mic size={19} />
          </button>
        )}
      </div>
    </div>
  );
}
