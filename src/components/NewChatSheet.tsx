import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Search, Users } from 'lucide-react';
import { PEOPLE } from '../lib/seed';
import { useStoreApi, useStoreState } from '../lib/store';
import type { Member } from '../lib/types';
import { Avatar } from './Avatar';
import { Sheet } from './Sheet';
import { useToast } from './Toast';

interface NewChatSheetProps {
  open: boolean;
  onClose: () => void;
  onOpenChat: (chatId: string) => void;
}

const hueFor = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash) % 360;
};

export function NewChatSheet({ open, onClose, onOpenChat }: NewChatSheetProps) {
  const state = useStoreState();
  const api = useStoreApi();
  const { toast } = useToast();
  const [mode, setMode] = useState<'contacts' | 'group'>('contacts');
  const [query, setQuery] = useState('');
  const [groupName, setGroupName] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setMode('contacts');
    setQuery('');
    setGroupName('');
    setSelected([]);
  }, [open]);

  const contacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(PEOPLE)
      .filter((person) => person.id !== 'you')
      .filter((person) => !q || person.name.toLowerCase().includes(q))
      .map((person) => ({
        ...person,
        existing: state.chats.find((chat) => !chat.group && (chat.id === person.id || chat.name === person.name)),
      }));
  }, [query, state.chats]);

  const groupMembers = useMemo(
    () => Object.values(PEOPLE).filter((person) => person.id !== 'you' && selected.includes(person.id)),
    [selected],
  );

  const openContact = (person: Member, existingId?: string) => {
    if (existingId) {
      onOpenChat(existingId);
      onClose();
      return;
    }
    const id = api.createChat({
      name: person.name,
      group: false,
      hue: person.hue,
      emoji: person.emoji,
    });
    toast(`New conversation with ${person.name.split(' ')[0]}`);
    onOpenChat(id);
    onClose();
  };

  const createGroup = () => {
    const name = groupName.trim();
    if (!name) {
      toast('Give the group a name', 'info');
      return;
    }
    if (groupMembers.length < 1) {
      toast('Pick at least one member', 'info');
      return;
    }
    const id = api.createChat({
      name,
      group: true,
      hue: hueFor(name),
      emoji: '✨',
      members: groupMembers,
    });
    toast(`Group “${name}” created`);
    onOpenChat(id);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={mode === 'contacts' ? 'New chat' : 'New group'}
      subtitle={mode === 'contacts' ? 'Start a conversation or gather your people.' : 'Name the group and pick who joins.'}
      footer={
        mode === 'group' ? (
          <button type="button" className="button button--primary button--wide" onClick={createGroup}>
            <Users size={16} /> Create group{groupMembers.length > 0 ? ` · ${groupMembers.length}` : ''}
          </button>
        ) : undefined
      }
    >
      {mode === 'contacts' ? (
        <>
          <label className="search-field search-field--in-sheet">
            <Search size={15} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search contacts…"
              aria-label="Search contacts"
            />
          </label>

          <button type="button" className="group-cta" onClick={() => setMode('group')}>
            <span className="group-cta__orb"><Users size={19} /></span>
            <span className="group-cta__text">
              <b>New group</b>
              <small>Up to 32 people, one glass room</small>
            </span>
          </button>

          <div className="picker-list">
            {contacts.map((person) => (
              <button
                key={person.id}
                type="button"
                className="picker-row picker-row--button"
                onClick={() => openContact(person, person.existing?.id)}
              >
                <Avatar name={person.name} hue={person.hue} emoji={person.emoji} size={42} />
                <span className="picker-row__text">
                  <b>{person.name}</b>
                  <small>{person.existing ? 'Open conversation' : 'New conversation'}</small>
                </span>
                {person.existing && <span className="pill-badge">Chat</span>}
              </button>
            ))}
            {contacts.length === 0 && <p className="picker-empty">No contacts match “{query}”.</p>}
          </div>
        </>
      ) : (
        <>
          <button type="button" className="back-link" onClick={() => setMode('contacts')}>
            <ArrowLeft size={15} /> Back to contacts
          </button>

          <label className="field">
            <span className="field__label">Group name</span>
            <input
              className="field__input"
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
              placeholder="Kariakoo weekend crew"
              maxLength={40}
            />
          </label>

          <div className="field">
            <span className="field__label">Members {groupMembers.length > 0 && `· ${groupMembers.length} selected`}</span>
            <div className="picker-list picker-list--compact">
              {Object.values(PEOPLE)
                .filter((person) => person.id !== 'you')
                .map((person) => {
                  const active = selected.includes(person.id);
                  return (
                    <button
                      key={person.id}
                      type="button"
                      className={`picker-row picker-row--button ${active ? 'is-selected' : ''}`}
                      onClick={() =>
                        setSelected((current) =>
                          current.includes(person.id)
                            ? current.filter((id) => id !== person.id)
                            : [...current, person.id],
                        )
                      }
                      aria-pressed={active}
                    >
                      <Avatar name={person.name} hue={person.hue} emoji={person.emoji} size={40} />
                      <span className="picker-row__text">
                        <b>{person.name}</b>
                        <small>{active ? 'Selected' : 'Tap to add'}</small>
                      </span>
                      <span className={`checkmark ${active ? 'is-on' : ''}`}>{active && <Check size={13} />}</span>
                    </button>
                  );
                })}
            </div>
          </div>
        </>
      )}
    </Sheet>
  );
}
