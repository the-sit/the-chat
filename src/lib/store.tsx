import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from 'react';
import { pickDemoReply, REACTION_SET } from './demo';
import { createSeedState } from './seed';
import { applyAppearance, watchSystemTheme } from './theme';
import type {
  AppState,
  CallRecord,
  Chat,
  Member,
  Message,
  MessageKind,
  MessageStatus,
  Profile,
  Settings,
  Story,
  StoryItem,
} from './types';

const STORAGE_KEY = 'aura.state.v1';

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function loadState(): AppState {
  const seed = createSeedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || parsed.version !== seed.version) return seed;
    return {
      ...seed,
      ...parsed,
      settings: { ...seed.settings, ...(parsed.settings ?? {}) },
      profile: { ...seed.profile, ...(parsed.profile ?? {}) },
      typing: {},
    };
  } catch {
    return seed;
  }
}

type Action =
  | { type: 'profile/update'; patch: Partial<Profile> }
  | { type: 'settings/update'; patch: Partial<Settings> }
  | { type: 'chat/update'; id: string; patch: Partial<Chat> }
  | { type: 'chat/read'; id: string; at: number }
  | { type: 'chat/create'; chat: Chat; message?: Message }
  | { type: 'chat/delete'; id: string }
  | { type: 'message/send'; message: Message }
  | { type: 'message/receive'; message: Message }
  | { type: 'message/status'; id: string; status: MessageStatus }
  | { type: 'message/update'; id: string; patch: Partial<Message> }
  | { type: 'message/delete'; id: string }
  | { type: 'message/react'; id: string; emoji: string; by: string }
  | { type: 'typing/set'; chatId: string; value: { memberId: string; name: string } | null }
  | { type: 'story/add'; story: Story }
  | { type: 'story/seen'; id: string }
  | { type: 'call/add'; call: CallRecord }
  | { type: 'state/reset' };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'profile/update':
      return { ...state, profile: { ...state.profile, ...action.patch } };

    case 'settings/update':
      return { ...state, settings: { ...state.settings, ...action.patch } };

    case 'chat/update':
      return {
        ...state,
        chats: state.chats.map((c) => (c.id === action.id ? { ...c, ...action.patch } : c)),
      };

    case 'chat/read':
      return {
        ...state,
        chats: state.chats.map((c) =>
          c.id === action.id ? { ...c, lastReadAt: Math.max(c.lastReadAt, action.at) } : c,
        ),
        messages: state.messages.map((m) =>
          m.chatId === action.id && m.authorId === 'you' && m.status !== 'read'
            ? { ...m, status: 'read' }
            : m,
        ),
      };

    case 'chat/create':
      return {
        ...state,
        chats: [action.chat, ...state.chats],
        messages: action.message ? [...state.messages, action.message] : state.messages,
      };

    case 'chat/delete':
      return {
        ...state,
        chats: state.chats.filter((c) => c.id !== action.id),
        messages: state.messages.filter((m) => m.chatId !== action.id),
        calls: state.calls.filter((c) => c.chatId !== action.id),
      };

    case 'message/send':
      return { ...state, messages: [...state.messages, action.message] };

    case 'message/receive':
      return { ...state, messages: [...state.messages, action.message] };

    case 'message/status':
      return {
        ...state,
        messages: state.messages.map((m) => (m.id === action.id ? { ...m, status: action.status } : m)),
      };

    case 'message/update':
      return {
        ...state,
        messages: state.messages.map((m) => (m.id === action.id ? { ...m, ...action.patch } : m)),
      };

    case 'message/delete':
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.id === action.id ? { ...m, deleted: true, text: undefined, media: undefined } : m,
        ),
      };

    case 'message/react':
      return {
        ...state,
        messages: state.messages.map((m) => {
          if (m.id !== action.id) return m;
          const existing = m.reactions ?? [];
          const mine = existing.find((r) => r.by === action.by);
          if (mine && mine.emoji === action.emoji) {
            return { ...m, reactions: existing.filter((r) => r.by !== action.by) };
          }
          if (mine) {
            return { ...m, reactions: existing.map((r) => (r.by === action.by ? { ...r, emoji: action.emoji } : r)) };
          }
          return { ...m, reactions: [...existing, { emoji: action.emoji, by: action.by }] };
        }),
      };

    case 'typing/set':
      if (action.value === null) {
        if (!(action.chatId in state.typing)) return state;
        const nextTyping = { ...state.typing };
        delete nextTyping[action.chatId];
        return { ...state, typing: nextTyping };
      }
      return { ...state, typing: { ...state.typing, [action.chatId]: action.value } };

    case 'story/add': {
      const exists = state.stories.some((s) => s.id === action.story.id);
      return {
        ...state,
        stories: exists
          ? state.stories.map((s) => (s.id === action.story.id ? action.story : s))
          : [action.story, ...state.stories],
      };
    }

    case 'story/seen':
      return state.seenStories.includes(action.id)
        ? state
        : { ...state, seenStories: [...state.seenStories, action.id] };

    case 'call/add':
      return { ...state, calls: [action.call, ...state.calls] };

    case 'state/reset':
      return createSeedState();

    default:
      return state;
  }
}

export const lastMessageOf = (state: AppState, chatId: string): Message | undefined => {
  let latest: Message | undefined;
  for (const m of state.messages) {
    if (m.chatId === chatId && (!latest || m.at >= latest.at)) latest = m;
  }
  return latest;
};

export const chatActivity = (state: AppState, chat: Chat): number => lastMessageOf(state, chat.id)?.at ?? 0;

export const unreadCount = (state: AppState, chat: Chat): number =>
  state.messages.filter((m) => m.chatId === chat.id && m.authorId !== 'you' && m.at > chat.lastReadAt).length;

export function sortChats(state: AppState, includeArchived = false): Chat[] {
  return state.chats
    .filter((c) => includeArchived || !c.archived)
    .slice()
    .sort((a, b) => {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return chatActivity(state, b) - chatActivity(state, a);
    });
}

export const chatById = (state: AppState, id: string | null): Chat | undefined =>
  id ? state.chats.find((c) => c.id === id) : undefined;

export const profileMember = (state: AppState): Member => ({
  id: 'you',
  name: state.profile.name,
  hue: state.profile.hue,
  emoji: state.profile.emoji,
});

export interface SendInput {
  text?: string;
  kind?: MessageKind;
  media?: string;
  duration?: number;
  replyTo?: string;
}

export interface NewChatInput {
  name: string;
  group: boolean;
  members?: Member[];
  hue: number;
  emoji?: string;
}

interface StoreApi {
  sendMessage: (chatId: string, input: SendInput) => string;
  markRead: (chatId: string) => void;
  setDraft: (chatId: string, draft: string) => void;
  react: (messageId: string, emoji: string) => void;
  deleteMessage: (messageId: string) => void;
  updateChat: (id: string, patch: Partial<Chat>) => void;
  deleteChat: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  createChat: (input: NewChatInput) => string;
  addStory: (item: StoryItem) => void;
  markStorySeen: (id: string) => void;
  logCall: (call: CallRecord) => void;
  resetDemo: () => void;
}

const StateContext = createContext<AppState | null>(null);
const DispatchContext = createContext<Dispatch<Action> | null>(null);
const ApiContext = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const timers = useRef<number[]>([]);

  const later = (fn: () => void, ms: number) => {
    const t = window.setTimeout(fn, ms);
    timers.current.push(t);
    return t;
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, typing: {} }));
      } catch {
        /* storage full or unavailable — the app still works in-memory */
      }
    }, 220);
    return () => window.clearTimeout(t);
  }, [state]);

  useEffect(() => {
    applyAppearance(state.settings);
  }, [state.settings]);

  useEffect(() => watchSystemTheme(() => applyAppearance(stateRef.current.settings)), []);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  const api = useMemo<StoreApi>(() => {
    const markRead = (chatId: string) => dispatch({ type: 'chat/read', id: chatId, at: Date.now() });

    const sendMessage = (chatId: string, input: SendInput) => {
      const message: Message = {
        id: uid(),
        chatId,
        authorId: 'you',
        authorName: stateRef.current.profile.name,
        authorHue: stateRef.current.profile.hue,
        kind: input.kind ?? 'text',
        text: input.text,
        media: input.media,
        duration: input.duration,
        status: 'sending',
        at: Date.now(),
        replyTo: input.replyTo,
      };
      dispatch({ type: 'message/send', message });
      dispatch({ type: 'chat/update', id: chatId, patch: { draft: '' } });
      const chat = stateRef.current.chats.find((c) => c.id === chatId);

      if (input.text !== undefined) {
        later(() => dispatch({ type: 'message/status', id: message.id, status: 'sent' }), 420);
        later(() => dispatch({ type: 'message/status', id: message.id, status: 'delivered' }), 1100);
      }

      const prompt = input.text ?? (input.kind === 'voice' ? 'voice note' : 'photo');
      if (chat && stateRef.current.settings.autoReplies && prompt.trim()) {
        const reply = pickDemoReply(chat, prompt, message.id);
        const typist = { memberId: reply.memberId, name: reply.name };
        later(() => {
          if (stateRef.current.settings.typingIndicators) {
            dispatch({ type: 'typing/set', chatId, value: typist });
          }
        }, 1300);
        later(() => {
          dispatch({ type: 'typing/set', chatId, value: null });
          const incoming: Message = {
            id: uid(),
            chatId,
            authorId: reply.memberId,
            authorName: reply.name,
            authorHue: reply.hue,
            kind: 'text',
            text: reply.text,
            status: 'read',
            at: Date.now(),
          };
          dispatch({ type: 'message/receive', message: incoming });
          dispatch({ type: 'message/status', id: message.id, status: 'read' });
          if (chat.group && Math.random() > 0.55) {
            const emoji = REACTION_SET[Math.floor(Math.random() * REACTION_SET.length)];
            later(
              () => dispatch({ type: 'message/react', id: incoming.id, emoji, by: reply.memberId }),
              1500,
            );
          }
        }, 2900 + Math.random() * 1600);
      }

      return message.id;
    };

    return {
      sendMessage,
      markRead,
      setDraft: (chatId, draft) => dispatch({ type: 'chat/update', id: chatId, patch: { draft } }),
      react: (messageId, emoji) =>
        dispatch({ type: 'message/react', id: messageId, emoji, by: 'you' }),
      deleteMessage: (messageId) => dispatch({ type: 'message/delete', id: messageId }),
      updateChat: (id, patch) => dispatch({ type: 'chat/update', id, patch }),
      deleteChat: (id) => dispatch({ type: 'chat/delete', id }),
      updateSettings: (patch) => dispatch({ type: 'settings/update', patch }),
      updateProfile: (patch) => dispatch({ type: 'profile/update', patch }),
      createChat: ({ name, group, members = [], hue, emoji }: NewChatInput) => {
        const id = uid();
        const chat: Chat = {
          id,
          name,
          hue,
          emoji,
          group,
          members: group ? [profileMember(stateRef.current), ...members] : undefined,
          presence: 'offline',
          lastReadAt: Date.now(),
          wallpaper: stateRef.current.settings.wallpaper,
          disappearing: 'off',
        };
        const system: Message | undefined = group
          ? {
              id: uid(),
              chatId: id,
              authorId: 'system',
              kind: 'system',
              text: `You created “${name}”`,
              status: 'read',
              at: Date.now(),
            }
          : undefined;
        dispatch({ type: 'chat/create', chat, message: system });
        return id;
      },
      addStory: (item) => {
        const profile = stateRef.current.profile;
        const existing = stateRef.current.stories.find((s) => s.mine);
        const story: Story = {
          id: existing?.id ?? 'st-mine',
          name: 'My story',
          hue: profile.hue,
          emoji: profile.emoji,
          mine: true,
          items: [...(existing?.items ?? []), item],
        };
        dispatch({ type: 'story/add', story });
      },
      markStorySeen: (id) => dispatch({ type: 'story/seen', id }),
      logCall: (call) => dispatch({ type: 'call/add', call }),
      resetDemo: () => {
        localStorage.removeItem(STORAGE_KEY);
        timers.current.forEach((t) => window.clearTimeout(t));
        timers.current = [];
        dispatch({ type: 'state/reset' });
      },
    };
  }, []);

  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        <ApiContext.Provider value={api}>{children}</ApiContext.Provider>
      </DispatchContext.Provider>
    </StateContext.Provider>
  );
}

export function useStoreState(): AppState {
  const state = useContext(StateContext);
  if (!state) throw new Error('useStoreState must be used inside StoreProvider');
  return state;
}

export function useStoreApi(): StoreApi {
  const api = useContext(ApiContext);
  if (!api) throw new Error('useStoreApi must be used inside StoreProvider');
  return api;
}

export function useDispatch() {
  const dispatch = useContext(DispatchContext);
  if (!dispatch) throw new Error('useDispatch must be used inside StoreProvider');
  return dispatch;
}
