import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Heart, MoreHorizontal, Send, X } from 'lucide-react';
import { useStoreApi, useStoreState } from '../lib/store';
import { listTime } from '../lib/time';
import { Avatar } from './Avatar';
import { useToast } from './Toast';

interface StoryViewerProps {
  storyId: string;
  onClose: () => void;
}

export function StoryViewer({ storyId, onClose }: StoryViewerProps) {
  const state = useStoreState();
  const api = useStoreApi();
  const { toast } = useToast();
  const story = state.stories.find((item) => item.id === storyId);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reply, setReply] = useState('');
  const [liked, setLiked] = useState(false);
  const progressRef = useRef(0);
  const authorHue = story?.hue ?? 200;
  const item = story?.items[index];
  const duration = item?.kind === 'text' ? 6500 : 5200;

  const setP = useCallback((value: number) => {
    progressRef.current = value;
    setProgress(value);
  }, []);

  useEffect(() => {
    api.markStorySeen(storyId);
    setIndex(0);
    setP(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyId]);

  const advance = useCallback(
    (direction = 1) => {
      setIndex((current) => {
        const next = current + direction;
        if (!story || next >= story.items.length) {
          onClose();
          return current;
        }
        if (next < 0) return 0;
        return next;
      });
      setP(0);
    },
    [onClose, setP, story],
  );

  useEffect(() => {
    if (paused || !item) return;
    const start = performance.now();
    const from = progressRef.current;
    let raf = 0;
    const tick = (time: number) => {
      const next = from + (time - start) / duration;
      if (next >= 1) {
        advance(1);
        return;
      }
      setP(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, index, duration, item, advance, setP]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') advance(1);
      if (event.key === 'ArrowLeft') advance(-1);
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [advance, onClose]);

  if (!story || !item) return null;

  return createPortal(
    <div className="story-view" role="dialog" aria-modal="true" aria-label={`${story.name}'s story`}>
      <div className="story-view__stage">
        <div className="story-view__backdrop" aria-hidden="true">
          {item.media ? (
            <img src={item.media} alt="" />
          ) : (
            <div
              className="story-view__gradient"
              style={{ background: `linear-gradient(150deg, hsl(${item.hue} 72% 48%), hsl(${(item.hue + 70) % 360} 66% 26%))` }}
            />
          )}
        </div>
        {item.media && <img className="story-view__media" src={item.media} alt={item.caption ?? ''} />}
        {!item.media && (
          <div className="story-view__text-card">
            <span className="story-view__text-eyebrow">{story.name.split(' ')[0]} · story</span>
            <p>{item.text}</p>
            <span className="story-view__text-mark">aura.</span>
          </div>
        )}
        <div className="story-view__scrim" aria-hidden="true" />

        <div
          className="story-view__tap"
          onClick={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            const ratio = (event.clientX - bounds.left) / bounds.width;
            if (ratio > 0.35) advance(1);
            else advance(-1);
          }}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        />

        <header className="story-view__header">
          <div className="story-view__progress">
            {story.items.map((entry, entryIndex) => (
              <span key={entry.id}>
                <b
                  style={{
                    width: entryIndex < index ? '100%' : entryIndex === index ? `${Math.min(progress, 1) * 100}%` : '0%',
                  }}
                />
              </span>
            ))}
          </div>
          <div className="story-view__author">
            <Avatar name={story.name} hue={story.hue} emoji={story.emoji} size={34} />
            <div>
              <b>{story.name}</b>
              <small>{listTime(item.at)}</small>
            </div>
            <button type="button" className="story-view__icon" onClick={onClose} aria-label="Close story">
              <X size={20} />
            </button>
          </div>
        </header>

        {item.media && item.caption && (
          <div className="story-view__caption">
            <p>{item.caption}</p>
          </div>
        )}

        <footer className="story-view__footer">
          <input
            value={reply}
            onChange={(event) => setReply(event.target.value)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                if (!reply.trim()) return;
                toast(`Reply sent to ${story.name.split(' ')[0]}`);
                setReply('');
                setPaused(false);
              }
            }}
            placeholder={`Reply to ${story.name.split(' ')[0]}…`}
            aria-label={`Reply to ${story.name}`}
            style={{ borderColor: `hsl(${authorHue} 70% 60% / .35)` }}
          />
          <button
            type="button"
            className={`story-view__icon ${liked ? 'is-liked' : ''}`}
            aria-label="Like story"
            onClick={() => {
              setLiked((value) => !value);
              toast(liked ? 'Like removed' : 'Story liked ❤️', 'info');
            }}
          >
            <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className="story-view__icon"
            aria-label="Send reply"
            onClick={() => {
              if (!reply.trim()) {
                toast('Write something first', 'info');
                return;
              }
              toast(`Reply sent to ${story.name.split(' ')[0]}`);
              setReply('');
            }}
          >
            <Send size={19} />
          </button>
          <button type="button" className="story-view__icon story-view__icon--muted" aria-label="More options" onClick={() => toast('Story options are coming soon', 'info')}>
            <MoreHorizontal size={19} />
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
