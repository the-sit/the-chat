import type { Chat, Member } from './types';

interface DemoReply {
  memberId: string;
  name: string;
  hue: number;
  text: string;
}

const GENERIC = [
  'Ha, fair enough 😄',
  'That works for me.',
  'Say less — I am on it.',
  'Ooh, I like that.',
  'Give me a few minutes and I will send it over.',
  'You always know what to say 🫶',
  'Perfect timing, I was just thinking about this.',
  'Adding it to the list now.',
];

const BY_CHAT: Record<string, string[]> = {
  neema: [
    'Yes! I just moved the button and it already feels calmer.',
    'Sending a Loom in a sec — watch the spring.',
    'The corner table is booked. I will be the one with too many printouts.',
    'Honestly? This is my favourite version yet.',
    'Give me ten minutes, finishing a call ☕',
  ],
  kariakoo: [
    'Count me in 🙋🏽‍♀️',
    'Mishkaki first. Non-negotiable.',
    'I will bring the speaker.',
    '10am, before the sun gets rude.',
    'Saving the location now 📍',
    'Who is bringing the camera?',
  ],
  jabari: [
    'Asante! Trying something new with the low end.',
    'Friday studio still works for me 🎧',
    'Listen to the second drop, it opens up.',
    'Bro. That bassline took me three days.',
    'I will send stems tonight.',
  ],
  zawadi: [
    'Client approved the glass direction 🎉',
    'Dropping the frames in Figma now.',
    'This is the vibe.',
    'Neema, can you check the contrast on the muted text?',
    'Two versions: deep blur and deeper blur.',
  ],
  amani: [
    'Golden hour is undefeated.',
    'I will print it tonight.',
    'The light at the harbour was unreal.',
    'Next shoot: Msasani jetty at 6pm.',
  ],
  mama: [
    'Sawa, mtoto. Call me when you are free.',
    'Have you eaten? Be honest.',
    'I am sending you a small something. Do not argue.',
    'God bless you. I am proud of you.',
  ],
  baraka: [
    'Invoices updated in the tracker ✅',
    'The backdrops arrive Thursday.',
    'I will bring the 50mm and the good tripod.',
    'Paid! Two left to chase.',
  ],
  halima: [
    'Kahawa at 9? The barista already knows my order.',
    'I will map the route and send it.',
    'Their cardamom buns are dangerous.',
  ],
  rehma: [
    'Market at 8, before the crowds.',
    'Bring the tote this time 🌿',
    'I found the candle stall you like.',
  ],
  daudi: [
    'Sound check at 9, then we run the set.',
    'I fixed the feedback from last night.',
    'Kesho asubuhi, sawa.',
  ],
  grace: [
    'That went even better than expected ✨',
    'Thank you, truly.',
    'Coffee next week? My treat.',
  ],
  sanaa: [
    'Applications close Friday — pass it on.',
    'We are reviewing submissions this weekend.',
    'Beautiful work coming in from the collective.',
  ],
};

const RULES: [RegExp, string[]][] = [
  [/\b(hi|hey|hello|mambo|habari|jambo|salama)\b/i, ['Hey! Good to hear from you 👋', 'Mambo! How are you?', 'Hello hello ☀️']],
  [/\b(thanks|thank you|asante|shukran)\b/i, ['Anytime 🙌', 'Of course. Asante you too.', 'Happy to help 🫶']],
  [/\b(love|beautiful|gorgeous|amazing|nice|cool)\b/i, ['Right? I am obsessed.', 'That means a lot 🥹', 'Wait until you see the next pass.']],
  [/\b(sorry|late|delay)\b/i, ['No stress at all.', 'Honestly, all good.', 'You are fine!']],
  [/\b(ok|okay|sawa|deal|agreed|yes)\b/i, ['Sawa sawa 👌', 'Deal.', 'Locked in.']],
  [/\b(tomorrow|today|tomorrow|morning|evening|weekend|saturday|friday)\b/i, ['Works for me.', 'I will put it in the calendar.', 'Same time as always?']],
  [/\?\s*$/, ['Good question — let me check and come back to you.', 'Yes, I think so. Give me a moment.', 'Hmm. What do you think?']],
];

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

const pick = <T,>(list: T[], seed: string): T => list[hash(seed) % list.length];

export function pickDemoReply(chat: Chat, incomingText: string, seed: string): DemoReply {
  let speaker: Member = { id: chat.id, name: chat.name, hue: chat.hue };

  if (chat.group) {
    const pool = chat.members?.filter((m) => m.id !== 'you') ?? [];
    if (pool.length) speaker = pick(pool, seed + incomingText);
  }

  let pool = BY_CHAT[chat.id];
  for (const [re, replies] of RULES) {
    if (re.test(incomingText)) {
      if (pool && hash(seed) % 100 < 45) break;
      pool = replies;
      break;
    }
  }
  const text = pick(pool ?? GENERIC, seed + incomingText);
  return { memberId: speaker.id, name: speaker.name, hue: speaker.hue, text };
}

export const REACTION_SET = ['❤️', '😂', '🔥', '👍', '🙌', '😮', '🥹', '💯'];
