import { Bell, BellOff, Heart, ImageIcon, Lock, Phone, Star, Timer, Trash2, Video } from 'lucide-react';
import { useStoreApi, useStoreState, unreadCount } from '../lib/store';
import { lastSeenLabel } from '../lib/time';
import { Avatar } from './Avatar';
import { Sheet } from './Sheet';
import { useToast } from './Toast';

interface ChatInfoSheetProps {
  chatId: string | null;
  onClose: () => void;
  onStartCall: (chatId: string, kind: 'voice' | 'video') => void;
  onDeleted: () => void;
}

export function ChatInfoSheet({ chatId, onClose, onStartCall, onDeleted }: ChatInfoSheetProps) {
  const state = useStoreState();
  const api = useStoreApi();
  const { toast } = useToast();
  const chat = state.chats.find((item) => item.id === chatId);
  if (!chat) return null;

  const messages = state.messages.filter((message) => message.chatId === chat.id);
  const media = messages.filter((message) => message.kind === 'image' && message.media).map((message) => message.media!);
  const gallery = media.slice(0, 4);
  const members = (chat.members ?? []).filter((member) => member.id !== 'you');

  return (
    <Sheet
      open={!!chatId}
      onClose={onClose}
      title="Chat info"
      subtitle={chat.group ? 'Group details' : 'Contact details'}
      footer={
        <button
          type="button"
          className="button button--danger button--wide"
          onClick={() => {
            api.deleteChat(chat.id);
            toast('Conversation deleted', 'danger');
            onClose();
            onDeleted();
          }}
        >
          <Trash2 size={15} /> Delete conversation
        </button>
      }
    >
      <div className="chat-info">
        <div className="chat-info__hero">
          <Avatar name={chat.name} hue={chat.hue} emoji={chat.emoji} size={96} ring showPresence presence={chat.presence} />
          <h3>{chat.name}</h3>
          <p>{chat.group ? `${chat.members?.length ?? 0} members` : chat.phone ?? lastSeenLabel(chat.lastSeen, chat.presence)}</p>
          {chat.group && chat.bio && <span className="chat-info__bio">{chat.bio}</span>}
          {!chat.group && chat.bio && <span className="chat-info__bio">{chat.bio}</span>}
        </div>

        <div className="chat-info__actions">
          <button type="button" className="info-action" onClick={() => { onClose(); onStartCall(chat.id, 'voice'); }}>
            <span><Phone size={19} /></span>
            Voice
          </button>
          <button type="button" className="info-action" onClick={() => { onClose(); onStartCall(chat.id, 'video'); }}>
            <span><Video size={19} /></span>
            Video
          </button>
          <button
            type="button"
            className={`info-action ${chat.muted ? 'is-active' : ''}`}
            onClick={() => {
              api.updateChat(chat.id, { muted: !chat.muted });
              toast(chat.muted ? 'Notifications on' : 'Notifications muted');
            }}
          >
            <span>{chat.muted ? <BellOff size={19} /> : <Bell size={19} />}</span>
            {chat.muted ? 'Muted' : 'Mute'}
          </button>
          <button
            type="button"
            className={`info-action ${chat.favorite ? 'is-active' : ''}`}
            onClick={() => {
              api.updateChat(chat.id, { favorite: !chat.favorite });
              toast(chat.favorite ? 'Removed favourite' : 'Added to favourites');
            }}
          >
            <span>{chat.favorite ? <Heart size={19} fill="currentColor" /> : <Star size={19} />}</span>
            Favourite
          </button>
        </div>

        <div className="info-stats">
          <div>
            <b>{messages.length}</b>
            <small>messages</small>
          </div>
          <div>
            <b>{media.length}</b>
            <small>photos</small>
          </div>
          <div>
            <b>{unreadCount(state, chat)}</b>
            <small>unread</small>
          </div>
        </div>

        {chat.group && members.length > 0 && (
          <section className="info-section">
            <div className="info-section__head">Members</div>
            <div className="member-list">
              {members.map((member) => (
                <div key={member.id} className="member-row">
                  <Avatar name={member.name} hue={member.hue} emoji={member.emoji} size={36} />
                  <div className="member-row__text">
                    <b>{member.name}</b>
                    <small>member</small>
                  </div>
                </div>
              ))}
              <div className="member-row member-row--me">
                <Avatar name={state.profile.name} hue={state.profile.hue} emoji={state.profile.emoji} size={36} />
                <div className="member-row__text">
                  <b>You</b>
                  <small>group creator</small>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="info-section">
          <div className="info-section__head">
            <ImageIcon size={13} /> Shared media
          </div>
          {gallery.length > 0 ? (
            <div className="media-grid">
              {gallery.map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  className="media-grid__item"
                  onClick={() => toast('Open the chat to view media', 'info')}
                >
                  <img src={src} alt="Shared media" loading="lazy" />
                </button>
              ))}
            </div>
          ) : (
            <p className="info-empty">Photos and files will collect here.</p>
          )}
        </section>

        <div className="info-rows">
          <div className="info-row">
            <Timer size={16} />
            <span>Disappearing messages</span>
            <b>{chat.disappearing === '24h' ? '24 hours' : 'Off'}</b>
          </div>
          <div className="info-row">
            <Lock size={16} />
            <span>Encryption</span>
            <b>End-to-end</b>
          </div>
        </div>

      </div>
    </Sheet>
  );
}
