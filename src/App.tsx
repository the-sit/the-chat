import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Ambient } from './components/Ambient';
import { Avatar } from './components/Avatar';
import { LogoMark } from './components/Brand';
import { CallOverlay } from './components/CallOverlay';
import { CallsScreen } from './components/CallsScreen';
import { ChatInfoSheet } from './components/ChatInfoSheet';
import { ChatThread } from './components/ChatThread';
import { ChatsScreen } from './components/ChatsScreen';
import { BottomNav, Rail } from './components/Nav';
import { NewChatSheet } from './components/NewChatSheet';
import { ProfileSheet } from './components/ProfileSheet';
import { SettingsScreen } from './components/SettingsScreen';
import { StoryViewer } from './components/StoryViewer';
import { UpdatesScreen } from './components/UpdatesScreen';
import { useMediaQuery } from './lib/hooks';
import { useStoreApi, useStoreState, unreadCount } from './lib/store';
import type { ScreenName } from './lib/types';

type CallState = { chatId: string; kind: 'voice' | 'video' } | null;

export default function App() {
  const state = useStoreState();
  const api = useStoreApi();
  const isDesktop = useMediaQuery('(min-width: 900px)');
  const [screen, setScreen] = useState<ScreenName>('chats');
  const [threadId, setThreadId] = useState<string | null>(null);
  const [searchToken, setSearchToken] = useState(0);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [infoChatId, setInfoChatId] = useState<string | null>(null);
  const [call, setCall] = useState<CallState>(null);
  const [storyId, setStoryId] = useState<string | null>(null);

  const chat = state.chats.find((item) => item.id === threadId) ?? null;
  const callChat = call ? (state.chats.find((item) => item.id === call.chatId) ?? null) : null;
  const unreadTotal = useMemo(
    () => state.chats.filter((item) => !item.archived).reduce((sum, item) => sum + unreadCount(state, item), 0),
    [state],
  );

  const navigate = (next: ScreenName) => {
    setScreen(next);
    if (!isDesktop) setThreadId(null);
  };

  const openChat = (id: string) => {
    api.markRead(id);
    setScreen('chats');
    setThreadId(id);
  };

  const startCall = (chatId: string, kind: 'voice' | 'video') => {
    setInfoChatId(null);
    setCall({ chatId, kind });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setScreen('chats');
        if (!isDesktop) setThreadId(null);
        setSearchToken((token) => token + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDesktop]);

  useEffect(() => {
    document.title = 'Aura — conversations in deep glass';
  }, []);

  return (
    <div className="app">
      <Ambient />

      <div className={`shell ${threadId && screen === 'chats' ? 'thread-open' : ''}`}>
        <Rail
          screen={screen}
          unread={unreadTotal}
          profile={state.profile}
          onNavigate={navigate}
          onNewChat={() => setNewChatOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
        />

        <main className="workspace" data-screen={screen}>
          <section className="list-pane" aria-label={screen === 'chats' ? 'Chats' : screen}>
            {screen === 'chats' && (
              <ChatsScreen
                activeChatId={threadId}
                searchToken={searchToken}
                onOpenChat={openChat}
                onOpenStory={setStoryId}
                onAddStory={() => setScreen('updates')}
                onNewChat={() => setNewChatOpen(true)}
                onOpenProfile={() => setProfileOpen(true)}
              />
            )}
            {screen === 'updates' && <UpdatesScreen onOpenStory={setStoryId} />}
            {screen === 'calls' && <CallsScreen onStartCall={startCall} />}
            {screen === 'settings' && <SettingsScreen onOpenProfile={() => setProfileOpen(true)} />}
          </section>

          {screen === 'chats' &&
            (chat ? (
              <ChatThread
                chatId={chat.id}
                onBack={() => setThreadId(null)}
                onOpenInfo={setInfoChatId}
                onStartCall={startCall}
              />
            ) : isDesktop ? (
              <EmptyThread
                profileName={state.profile.name}
                profileHue={state.profile.hue}
                profileEmoji={state.profile.emoji}
                onNewChat={() => setNewChatOpen(true)}
                onBrowseStories={() => setScreen('updates')}
              />
            ) : null)}
        </main>

        <BottomNav screen={screen} unread={unreadTotal} onNavigate={navigate} />

        {screen === 'chats' && !threadId && (
          <button type="button" className="mobile-compose" onClick={() => setNewChatOpen(true)} aria-label="New chat">
            <Sparkles size={22} />
          </button>
        )}
      </div>

      <NewChatSheet open={newChatOpen} onClose={() => setNewChatOpen(false)} onOpenChat={openChat} />
      <ProfileSheet open={profileOpen} onClose={() => setProfileOpen(false)} />
      <ChatInfoSheet
        chatId={infoChatId}
        onClose={() => setInfoChatId(null)}
        onStartCall={startCall}
        onDeleted={() => setThreadId(null)}
      />
      {call && callChat && <CallOverlay chat={callChat} kind={call.kind} onClose={() => setCall(null)} />}
      {storyId && <StoryViewer storyId={storyId} onClose={() => setStoryId(null)} />}
    </div>
  );
}

function EmptyThread({
  profileName,
  profileHue,
  profileEmoji,
  onNewChat,
  onBrowseStories,
}: {
  profileName: string;
  profileHue: number;
  profileEmoji?: string;
  onNewChat: () => void;
  onBrowseStories: () => void;
}) {
  return (
    <div className="thread-placeholder">
      <div className="thread-placeholder__glow" aria-hidden="true" />
      <div className="thread-placeholder__inner">
        <div className="placeholder-top">
          <LogoMark size={54} />
          <span className="placeholder-badge">
            <span className="placeholder-badge__dot" /> Aura · v1.0
          </span>
        </div>

        <h1 className="placeholder-title">
          Conversations in
          <br />
          <em>deep glass.</em>
        </h1>
        <p className="placeholder-copy">
          Every message, story and call wrapped in a layer of blurred light. Pick a conversation on the left — or start
          something new.
        </p>

        <div className="placeholder-bubbles" aria-hidden="true">
          <span className="placeholder-bubble placeholder-bubble--in">Good morning ☀️</span>
          <span className="placeholder-bubble placeholder-bubble--out">Look at that blur ✨</span>
          <span className="placeholder-bubble placeholder-bubble--in">Soft. Deep. Yours.</span>
        </div>

        <div className="placeholder-actions">
          <button type="button" className="button button--primary" onClick={onNewChat}>
            <Sparkles size={16} /> Start a conversation
          </button>
          <button type="button" className="button button--soft" onClick={onBrowseStories}>
            Browse stories <ArrowRight size={15} />
          </button>
        </div>

        <div className="placeholder-user">
          <Avatar name={profileName} hue={profileHue} emoji={profileEmoji} size={30} />
          <span>
            Signed in as <b>{profileName}</b>
          </span>
          <span className="placeholder-user__hint">
            <kbd>⌘</kbd>
            <kbd>K</kbd> to search
          </span>
        </div>
      </div>
    </div>
  );
}
