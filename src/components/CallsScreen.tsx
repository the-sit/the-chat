import { useMemo, useState } from 'react';
import { Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, PhoneCall, Video } from 'lucide-react';
import { useStoreState } from '../lib/store';
import { dayLabel, durationLabel, isSameDay, listTime } from '../lib/time';
import { Avatar } from './Avatar';
import { Sheet } from './Sheet';
import type { Chat, CallRecord } from '../lib/types';

interface CallsScreenProps {
  onStartCall: (chatId: string, kind: 'voice' | 'video') => void;
}

export function CallsScreen({ onStartCall }: CallsScreenProps) {
  const state = useStoreState();
  const [pickerOpen, setPickerOpen] = useState(false);

  const chats = useMemo(
    () => state.chats.filter((chat) => !chat.archived).sort((a, b) => a.name.localeCompare(b.name)),
    [state.chats],
  );

  const sorted = useMemo(() => state.calls.slice().sort((a, b) => b.at - a.at), [state.calls]);
  const now = Date.now();

  const groups = useMemo(() => {
    const map: { label: string; calls: CallRecord[] }[] = [];
    for (const call of sorted) {
      const same = (t: number) => isSameDay(t, now);
      const label = same(call.at) ? 'Today' : isSameDay(call.at, now - 86_400_000) ? 'Yesterday' : 'Earlier';
      const last = map[map.length - 1];
      if (last && last.label === label) last.calls.push(call);
      else map.push({ label, calls: [call] });
    }
    return map;
  }, [sorted, now]);

  const chatOf = (id: string): Chat | undefined => state.chats.find((chat) => chat.id === id);

  return (
    <div className="screen calls-screen">
      <header className="screen-header">
        <div>
          <span className="screen-eyebrow">Calls</span>
          <h1 className="screen-title">Talk, softly</h1>
          <p className="screen-sub">Voice and video, wrapped in glass.</p>
        </div>
        <button type="button" className="button button--primary" onClick={() => setPickerOpen(true)}>
          <PhoneCall size={17} /> <span className="button__label">New call</span>
        </button>
      </header>

      <div className="calls-body">
        {groups.length === 0 && (
          <div className="empty-panel glass-card">
            <span className="empty-panel__icon"><Phone size={22} /></span>
            <h3>No calls yet</h3>
            <p>Start a voice or video call and it will show up here.</p>
            <button type="button" className="button button--soft" onClick={() => setPickerOpen(true)}>
              <PhoneCall size={16} /> Start a call
            </button>
          </div>
        )}

        {groups.map((group) => (
          <section key={group.label} className="call-group">
            <div className="section-label section-label--plain">{group.label === 'Today' ? dayLabel(now) : group.label}</div>
            <div className="call-list glass-card glass-card--flush">
              {group.calls.map((call) => {
                const chat = chatOf(call.chatId);
                if (!chat) return null;
                const missed = call.missed;
                const Icon = missed
                  ? PhoneMissed
                  : call.direction === 'in'
                    ? PhoneIncoming
                    : PhoneOutgoing;
                return (
                  <div key={call.id} className="call-row">
                    <Avatar name={chat.name} hue={chat.hue} emoji={chat.emoji} size={44} />
                    <button type="button" className="call-row__text" onClick={() => onStartCall(chat.id, call.kind)}>
                      <span className={`call-row__name ${missed ? 'is-missed' : ''}`}>{chat.name}</span>
                      <span className="call-row__meta">
                        <Icon size={13} className={missed ? 'icon-missed' : 'icon-call'} />
                        {missed ? 'Missed' : call.direction === 'in' ? 'Incoming' : 'Outgoing'} {call.kind} call
                        {call.durationSec > 0 && ` · ${durationLabel(call.durationSec)}`}
                      </span>
                    </button>
                    <span className="call-row__time">{listTime(call.at)}</span>
                    <span className="call-row__actions">
                      <button type="button" className="icon-btn icon-btn--tiny" aria-label={`Call ${chat.name}`} onClick={() => onStartCall(chat.id, 'voice')}>
                        <Phone size={16} />
                      </button>
                      <button type="button" className="icon-btn icon-btn--tiny" aria-label={`Video call ${chat.name}`} onClick={() => onStartCall(chat.id, 'video')}>
                        <Video size={17} />
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        <div className="updates-footnote">
          <Phone size={14} /> Calls are end-to-end encrypted. Your call history stays on this device.
        </div>
      </div>

      <Sheet open={pickerOpen} onClose={() => setPickerOpen(false)} title="New call" subtitle="Choose someone to call">
        <div className="picker-list">
          {chats.map((chat) => (
            <div key={chat.id} className="picker-row">
              <Avatar name={chat.name} hue={chat.hue} emoji={chat.emoji} size={42} presence={chat.presence} showPresence />
              <div className="picker-row__text">
                <b>{chat.name}</b>
                <small>{chat.group ? `${chat.members?.length ?? 0} members` : chat.presence === 'online' ? 'online' : 'offline'}</small>
              </div>
              <button
                type="button"
                className="icon-btn icon-btn--tiny"
                aria-label={`Voice call ${chat.name}`}
                onClick={() => { setPickerOpen(false); onStartCall(chat.id, 'voice'); }}
              >
                <Phone size={16} />
              </button>
              <button
                type="button"
                className="icon-btn icon-btn--tiny"
                aria-label={`Video call ${chat.name}`}
                onClick={() => { setPickerOpen(false); onStartCall(chat.id, 'video'); }}
              >
                <Video size={17} />
              </button>
            </div>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
