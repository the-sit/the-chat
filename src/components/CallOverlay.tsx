import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Mic, MicOff, PhoneOff, Speaker, Video, VideoOff, Volume2 } from 'lucide-react';
import { useStoreApi, useStoreState } from '../lib/store';
import { durationLabel } from '../lib/time';
import type { Chat } from '../lib/types';
import { Avatar } from './Avatar';

interface CallOverlayProps {
  chat: Chat;
  kind: 'voice' | 'video';
  onClose: () => void;
}

export function CallOverlay({ chat, kind, onClose }: CallOverlayProps) {
  const state = useStoreState();
  const api = useStoreApi();
  const [status, setStatus] = useState<'ringing' | 'connected'>('ringing');
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [video, setVideo] = useState(kind === 'video');
  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    const connect = window.setTimeout(() => setStatus('connected'), 2800);
    return () => window.clearTimeout(connect);
  }, []);

  useEffect(() => {
    if (status !== 'connected') return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const end = () => {
    api.logCall({
      id: `call-${Date.now()}`,
      chatId: chat.id,
      kind,
      direction: 'out',
      missed: statusRef.current === 'ringing',
      at: Date.now(),
      durationSec: statusRef.current === 'connected' ? seconds : 0,
    });
    onClose();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') end();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  return createPortal(
    <div className="call-overlay" role="dialog" aria-modal="true" aria-label={`${kind} call with ${chat.name}`}>
      <div className="call-overlay__ambient" aria-hidden="true">
        <div style={{ background: `hsl(${chat.hue} 80% 50%)` }} />
        <div style={{ background: `hsl(${(chat.hue + 80) % 360} 80% 45%)` }} />
      </div>

      <div className="call-overlay__top">
        <span className="call-pill">
          <span className="call-pill__dot" />
          {kind === 'video' ? 'Aura video call' : 'Aura voice call'}
        </span>
      </div>

      <div className="call-overlay__stage">
        {video ? (
          <div className="call-video">
            <div className="call-video__scene" style={{ background: `linear-gradient(150deg, hsl(${chat.hue} 55% 22%), hsl(${(chat.hue + 70) % 360} 50% 10%))` }}>
              <div className="call-video__grid" />
              <Avatar name={chat.name} hue={chat.hue} emoji={chat.emoji} size={96} />
              <span className="call-video__hint">{status === 'ringing' ? 'Connecting camera…' : 'You are on camera'}</span>
            </div>
            <div className="call-video__self">
              <div className="call-video__self-feed" />
              <span>You</span>
            </div>
          </div>
        ) : (
          <div className="call-avatar">
            <span className="call-avatar__ring" />
            <span className="call-avatar__ring call-avatar__ring--delay" />
            <Avatar name={chat.name} hue={chat.hue} emoji={chat.emoji} size={132} />
            <div className="call-eq" aria-hidden="true">
              {Array.from({ length: 24 }).map((_, index) => (
                <span key={index} style={{ animationDelay: `${index * 70}ms` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="call-overlay__info">
        <h2>{chat.name}</h2>
        <p>
          {status === 'ringing' ? (
            <span className="call-status">
              Calling
              <span className="call-status__dots"><i /><i /><i /></span>
            </span>
          ) : (
            <span className="call-timer">{durationLabel(seconds)}</span>
          )}
        </p>
        <small>{status === 'connected' ? 'End-to-end encrypted · crystal clear' : `Ringing ${chat.name.split(' ')[0]}…`}</small>
      </div>

      <div className="call-overlay__controls">
        <button type="button" className={`call-btn ${muted ? 'is-active' : ''}`} onClick={() => setMuted((v) => !v)} aria-label={muted ? 'Unmute' : 'Mute'}>
          {muted ? <MicOff size={21} /> : <Mic size={21} />}
          <span>{muted ? 'Unmute' : 'Mute'}</span>
        </button>
        <button type="button" className={`call-btn ${speaker ? 'is-active' : ''}`} onClick={() => setSpeaker((v) => !v)} aria-label="Speaker">
          {speaker ? <Volume2 size={21} /> : <Speaker size={21} />}
          <span>Speaker</span>
        </button>
        <button type="button" className={`call-btn ${video ? 'is-active' : ''}`} onClick={() => setVideo((v) => !v)} aria-label={video ? 'Turn camera off' : 'Turn camera on'}>
          {video ? <Video size={21} /> : <VideoOff size={21} />}
          <span>Camera</span>
        </button>
        <button type="button" className="call-btn call-btn--end" onClick={end} aria-label="End call">
          <PhoneOff size={22} />
          <span>End</span>
        </button>
      </div>

      <div className="call-overlay__foot">Calling as {state.profile.name}</div>
    </div>,
    document.body,
  );
}
