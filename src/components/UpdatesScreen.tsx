import { useState } from 'react';
import { Camera, ChevronRight, Pencil, Plus, Sparkles } from 'lucide-react';
import { useStoreApi, useStoreState } from '../lib/store';
import { listTime } from '../lib/time';
import { Avatar } from './Avatar';
import { Sheet } from './Sheet';
import { useToast } from './Toast';

interface UpdatesScreenProps {
  onOpenStory: (storyId: string) => void;
}

const STATUS_HUES = [172, 322, 268, 26, 96, 220];

export function UpdatesScreen({ onOpenStory }: UpdatesScreenProps) {
  const state = useStoreState();
  const api = useStoreApi();
  const { toast } = useToast();
  const [composerOpen, setComposerOpen] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [hue, setHue] = useState(STATUS_HUES[0]);

  const mine = state.stories.find((story) => story.mine);
  const others = state.stories.filter((story) => !story.mine);
  const unseen = others.filter((story) => !state.seenStories.includes(story.id));
  const seen = others.filter((story) => state.seenStories.includes(story.id));

  const publish = () => {
    const text = statusText.trim();
    if (!text) {
      toast('Write something for your status', 'info');
      return;
    }
    api.addStory({ id: `story-${Date.now()}`, kind: 'text', text, hue, at: Date.now() });
    const storyId = mine?.id ?? 'st-mine';
    setStatusText('');
    setComposerOpen(false);
    toast('Status published · visible for 24 hours');
    onOpenStory(storyId);
  };

  return (
    <div className="screen updates-screen">
      <header className="screen-header">
        <div>
          <span className="screen-eyebrow">Updates</span>
          <h1 className="screen-title">Stories</h1>
          <p className="screen-sub">Little moments that fade in 24 hours.</p>
        </div>
        <button type="button" className="button button--primary" onClick={() => setComposerOpen(true)}>
          <Pencil size={16} /> <span className="button__label">New status</span>
        </button>
      </header>

      <div className="updates-body">
        <button
          type="button"
          className="my-status glass-card"
          onClick={() => (mine ? onOpenStory(mine.id) : setComposerOpen(true))}
        >
          <span className="my-status__avatar">
            <Avatar name={state.profile.name} hue={state.profile.hue} emoji={state.profile.emoji} size={56} />
            <span className="my-status__plus">{mine ? <Sparkles size={13} /> : <Plus size={13} />}</span>
          </span>
          <span className="my-status__text">
            <b>My status</b>
            <small>{mine ? `${mine.items.length} update${mine.items.length > 1 ? 's' : ''} · tap to view` : 'Tap to add a text status'}</small>
          </span>
          <span className="my-status__cta">{mine ? 'View' : 'Add'} <ChevronRight size={15} /></span>
        </button>

        {unseen.length > 0 && (
          <section>
            <div className="section-label section-label--plain">
              <span className="section-label__dot" /> Recent updates
            </div>
            <div className="story-cards">
              {unseen.map((story) => {
                const first = story.items[0];
                return (
                  <button
                    key={story.id}
                    type="button"
                    className="story-card"
                    onClick={() => onOpenStory(story.id)}
                    style={{ ['--story-hue' as string]: story.hue }}
                  >
                    <span className="story-card__media">
                      {first.media ? (
                        <img src={first.media} alt="" loading="lazy" />
                      ) : (
                        <span
                          className="story-card__gradient"
                          style={{
                            background: `linear-gradient(150deg, hsl(${first.hue} 74% 52%), hsl(${(first.hue + 65) % 360} 66% 28%))`,
                          }}
                        />
                      )}
                      <span className="story-card__glow" />
                    </span>
                    <span className="story-card__ring">
                      <Avatar name={story.name} hue={story.hue} emoji={story.emoji} size={30} />
                    </span>
                    <span className="story-card__label">
                      <b>{story.name.split(' ')[0]}</b>
                      <small>{listTime(first.at)}</small>
                    </span>
                    <span className="story-card__preview">
                      {first.kind === 'text' ? first.text : (first.caption ?? 'Photo')}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {seen.length > 0 && (
          <section>
            <div className="section-label section-label--plain">Viewed</div>
            <div className="story-cards story-cards--seen">
              {seen.map((story) => {
                const first = story.items[0];
                return (
                  <button
                    key={story.id}
                    type="button"
                    className="story-card is-seen"
                    onClick={() => onOpenStory(story.id)}
                  >
                    <span className="story-card__media">
                      {first.media ? (
                        <img src={first.media} alt="" loading="lazy" />
                      ) : (
                        <span
                          className="story-card__gradient"
                          style={{
                            background: `linear-gradient(150deg, hsl(${first.hue} 60% 42%), hsl(${(first.hue + 65) % 360} 50% 24%))`,
                          }}
                        />
                      )}
                    </span>
                    <span className="story-card__ring">
                      <Avatar name={story.name} hue={story.hue} emoji={story.emoji} size={30} />
                    </span>
                    <span className="story-card__label">
                      <b>{story.name.split(' ')[0]}</b>
                      <small>{listTime(first.at)}</small>
                    </span>
                    <span className="story-card__preview">{first.kind === 'text' ? first.text : (first.caption ?? 'Photo')}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {others.length === 0 && (
          <div className="empty-panel glass-card">
            <span className="empty-panel__icon"><Camera size={22} /></span>
            <h3>No updates yet</h3>
            <p>When people you follow share a status, it appears here for 24 hours.</p>
          </div>
        )}

        <div className="updates-footnote">
          <Sparkles size={14} /> Stories are end-to-end encrypted and disappear after 24 hours.
        </div>
      </div>

      <Sheet
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        title="New status"
        subtitle="Write something that will fade in 24 hours."
        footer={
          <button type="button" className="button button--primary button--wide" onClick={publish}>
            Publish status
          </button>
        }
      >
        <div
          className="status-preview"
          style={{ background: `linear-gradient(150deg, hsl(${hue} 72% 48%), hsl(${(hue + 70) % 360} 64% 26%))` }}
        >
          <span className="status-preview__mark">aura.</span>
          <p>{statusText || 'Your status appears here…'}</p>
        </div>
        <label className="field">
          <span className="field__label">Status text</span>
          <textarea
            rows={3}
            className="field__input"
            value={statusText}
            onChange={(event) => setStatusText(event.target.value)}
            placeholder="Today feels like a soft blur…"
            maxLength={180}
          />
          <span className="field__hint">{statusText.length}/180</span>
        </label>
        <div className="field">
          <span className="field__label">Background</span>
          <div className="hue-row">
            {STATUS_HUES.map((option) => (
              <button
                key={option}
                type="button"
                aria-label={`Background ${option}`}
                className={`hue-swatch ${hue === option ? 'is-active' : ''}`}
                style={{ background: `linear-gradient(150deg, hsl(${option} 72% 52%), hsl(${(option + 70) % 360} 64% 30%))` }}
                onClick={() => setHue(option)}
              />
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
