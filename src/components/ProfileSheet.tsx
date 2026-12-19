import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useStoreApi, useStoreState } from '../lib/store';
import { Avatar } from './Avatar';
import { Sheet } from './Sheet';
import { useToast } from './Toast';

interface ProfileSheetProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileSheet({ open, onClose }: ProfileSheetProps) {
  const state = useStoreState();
  const api = useStoreApi();
  const { toast } = useToast();
  const [name, setName] = useState(state.profile.name);
  const [about, setAbout] = useState(state.profile.about);
  const [phone, setPhone] = useState(state.profile.phone);
  const [hue, setHue] = useState(state.profile.hue);

  useEffect(() => {
    if (!open) return;
    setName(state.profile.name);
    setAbout(state.profile.about);
    setPhone(state.profile.phone);
    setHue(state.profile.hue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast('Add a name first', 'info');
      return;
    }
    api.updateProfile({ name: trimmed, about: about.trim(), phone: phone.trim(), hue });
    toast('Profile updated');
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Your profile"
      subtitle="This is how you appear in conversations."
      footer={
        <button type="button" className="button button--primary button--wide" onClick={save}>
          <Check size={16} /> Save profile
        </button>
      }
    >
      <div className="profile-editor">
        <div className="profile-editor__avatar">
          <Avatar name={name || 'You'} hue={hue} size={92} ring />
        </div>

        <label className="field">
          <span className="field__label">Name</span>
          <input className="field__input" value={name} onChange={(event) => setName(event.target.value)} maxLength={40} />
        </label>

        <label className="field">
          <span className="field__label">About</span>
          <input className="field__input" value={about} onChange={(event) => setAbout(event.target.value)} maxLength={80} placeholder="A little something about you" />
        </label>

        <label className="field">
          <span className="field__label">Phone</span>
          <input className="field__input" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={24} />
        </label>


        <div className="field">
          <span className="field__label">Avatar glow</span>
          <div className="slider-row">
            <span
              className="hue-dot"
              style={{ background: `linear-gradient(140deg, hsl(${hue} 88% 68%), hsl(${(hue + 60) % 360} 78% 50%))` }}
            />
            <input
              className="slider slider--hue"
              type="range"
              min={0}
              max={359}
              value={hue}
              aria-label="Avatar hue"
              onChange={(event) => setHue(Number(event.target.value))}
            />
          </div>
        </div>
      </div>
    </Sheet>
  );
}
