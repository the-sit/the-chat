import { mediaUrl } from './assets';
import type { AppState, Chat, Member, Message, Settings, Story } from './types';

const MIN = 60_000;

const at = (minutesAgo: number) => Date.now() - minutesAgo * MIN;

const member = (id: string, name: string, hue: number, emoji?: string): Member => ({ id, name, hue, emoji });

export const PEOPLE: Record<string, Member> = {
  neema: member('neema', 'Neema Mushi', 322, '🌷'),
  jabari: member('jabari', 'Jabari Mtenga', 200, '🎧'),
  zawadi: member('zawadi', 'Zawadi Ndosi', 268, '🪩'),
  halima: member('halima', 'Halima Said', 96, '☕'),
  baraka: member('baraka', 'Baraka Mwenda', 188, '📸'),
  amani: member('amani', 'Amani Lyimo', 26, '🌅'),
  mama: member('mama', 'Mama', 342, '💐'),
  rehma: member('rehma', 'Rehema Kileo', 238, '🕯️'),
  daudi: member('daudi', 'Daudi Nyerere', 14, '🎸'),
  grace: member('grace', 'Grace Mwakalinga', 50, '✨'),
  sanaa: member('sanaa', 'Sanaa Collective', 300, '🎭'),
  you: member('you', 'You', 172, '🌊'),
};

const chat = (c: Partial<Chat> & Pick<Chat, 'id' | 'name' | 'hue'>): Chat => ({
  group: false,
  presence: 'offline',
  lastReadAt: 0,
  wallpaper: 0,
  disappearing: 'off',
  ...c,
});

const CHATS: Chat[] = [
  chat({
    id: 'neema',
    name: 'Neema Mushi',
    hue: 322,
    emoji: '🌷',
    presence: 'online',
    bio: 'Product designer · Dar es Salaam',
    phone: '+255 754 220 118',
    pinned: true,
    favorite: true,
    lastReadAt: at(26),
    wallpaper: 1,
    disappearing: '24h',
  }),
  chat({
    id: 'kariakoo',
    name: 'Kariakoo Crew',
    hue: 158,
    emoji: '🥁',
    group: true,
    presence: 'online',
    pinned: true,
    lastReadAt: at(40),
    wallpaper: 2,
    members: [PEOPLE.you, PEOPLE.neema, PEOPLE.jabari, PEOPLE.zawadi, PEOPLE.halima, PEOPLE.baraka],
    bio: 'Saturday plans, good food, better company.',
  }),
  chat({
    id: 'jabari',
    name: 'Jabari Mtenga',
    hue: 200,
    emoji: '🎧',
    presence: 'away',
    lastSeen: at(12),
    bio: 'Producer · Afro-house',
    phone: '+255 786 441 902',
    lastReadAt: at(50),
    wallpaper: 3,
  }),
  chat({
    id: 'zawadi',
    name: 'Zawadi & Co.',
    hue: 268,
    emoji: '🪩',
    group: true,
    presence: 'online',
    lastReadAt: at(180),
    wallpaper: 4,
    members: [PEOPLE.you, PEOPLE.zawadi, PEOPLE.amani, PEOPLE.neema],
    bio: 'Studio work — glass era.',
  }),
  chat({
    id: 'amani',
    name: 'Amani Lyimo',
    hue: 26,
    emoji: '🌅',
    presence: 'online',
    lastReadAt: at(320),
    wallpaper: 5,
    bio: 'Photographer',
    phone: '+255 762 118 430',
  }),
  chat({
    id: 'mama',
    name: 'Mama',
    hue: 342,
    emoji: '💐',
    presence: 'away',
    lastSeen: at(95),
    favorite: true,
    lastReadAt: at(420),
    wallpaper: 0,
  }),
  chat({
    id: 'baraka',
    name: 'Baraka Studio',
    hue: 188,
    emoji: '📸',
    group: true,
    presence: 'online',
    lastReadAt: at(700),
    wallpaper: 2,
    members: [PEOPLE.you, PEOPLE.baraka, PEOPLE.grace, PEOPLE.amani],
  }),
  chat({
    id: 'halima',
    name: 'Halima Said',
    hue: 96,
    emoji: '☕',
    presence: 'offline',
    lastSeen: at(240),
    lastReadAt: at(240),
    wallpaper: 1,
    bio: 'Coffee, maps, long walks.',
  }),
  chat({
    id: 'rehema',
    name: 'Rehema Kileo',
    hue: 238,
    emoji: '🕯️',
    presence: 'offline',
    lastSeen: at(600),
    lastReadAt: at(1400),
    wallpaper: 3,
  }),
  chat({
    id: 'daudi',
    name: 'Daudi Nyerere',
    hue: 14,
    emoji: '🎸',
    presence: 'offline',
    lastSeen: at(1500),
    lastReadAt: at(1600),
    wallpaper: 4,
  }),
  chat({
    id: 'grace',
    name: 'Grace Mwakalinga',
    hue: 50,
    emoji: '✨',
    presence: 'offline',
    lastSeen: at(2100),
    lastReadAt: at(2100),
    wallpaper: 5,
  }),
  chat({
    id: 'sanaa',
    name: 'Sanaa Collective',
    hue: 300,
    emoji: '🎭',
    group: true,
    archived: true,
    muted: true,
    presence: 'offline',
    lastReadAt: at(4000),
    wallpaper: 0,
    members: [PEOPLE.you, PEOPLE.rehma, PEOPLE.zawadi, PEOPLE.daudi, PEOPLE.grace],
  }),
];

let idSeq = 0;
const nextId = () => `seed-${++idSeq}`;

const msg = (
  chatId: string,
  authorId: string,
  atMinutes: number,
  text: string | undefined,
  extra: Partial<Message> = {},
): Message => {
  const person = PEOPLE[authorId];
  return {
    id: nextId(),
    chatId,
    authorId,
    authorName: authorId === 'you' ? 'You' : (person?.name ?? authorId),
    authorHue: authorId === 'you' ? 172 : (person?.hue ?? 200),
    kind: 'text',
    text,
    status: 'read',
    at: at(atMinutes),
    ...extra,
  };
};

const MESSAGES: Message[] = [
  // ── Neema ────────────────────────────────────────────────────────────────
  msg('neema', 'you', 1490, 'Morning! The motion pass you sent last night is unreal.'),
  msg('neema', 'neema', 1488, 'Right? I woke up at 2am with the easing curve in my head 😅'),
  msg('neema', 'neema', 1487, 'Tried a slower spring on the sheet — 0.42s, 12% overshoot.'),
  msg('neema', 'you', 1480, 'That is exactly the calm I wanted. Let us lock it.'),
  { ...msg('neema', 'neema', 1460, undefined, { kind: 'voice', duration: 34 }), status: 'read' },
  msg('neema', 'neema', 640, 'Morning! Did you get a chance to look at the new onboarding flow?'),
  msg('neema', 'you', 634, 'Yes — the glass cards are gorgeous. A little heavy on the blur though 😄'),
  msg('neema', 'neema', 633, 'Fair. I dialled it back to 28px on the inner panels.'),
  msg('neema', 'you', 628, 'Perfect. Ship it.'),
  msg('neema', 'you', 626, 'Are we still on for 4pm?'),
  msg('neema', 'neema', 8, 'Also… Mlimani City at 4? I booked the corner table ☕'),
  msg('neema', 'neema', 2, "I'll bring the printed mockups 📐"),

  // ── Kariakoo Crew ────────────────────────────────────────────────────────
  msg('kariakoo', 'jabari', 1600, "Saturday. Kariakoo. Who's in?"),
  msg('kariakoo', 'neema', 1590, 'Me 🙋🏽‍♀️'),
  msg('kariakoo', 'zawadi', 1588, 'Only if we start with mishkaki.'),
  msg('kariakoo', 'you', 1580, "I'm in. What time?"),
  msg('kariakoo', 'halima', 1570, '10am, before the heat.'),
  msg('kariakoo', 'you', 1560, 'Deal 🤝'),
  msg('kariakoo', 'baraka', 482, 'Bringing the camera 📸'),
  msg('kariakoo', 'halima', 14, "+1 for the camera. Also there's a new coffee spot on Msimbazi."),
  msg('kariakoo', 'zawadi', 9, "Say less. I'll map it.", { reactions: [{ emoji: '🔥', by: 'you' }] }),
  msg('kariakoo', 'jabari', 3, 'See you all Saturday 🥁'),

  // ── Jabari ───────────────────────────────────────────────────────────────
  msg('jabari', 'you', 1741, 'The mix sounds unreal 🔥'),
  { ...msg('jabari', 'jabari', 1740, undefined, { kind: 'voice', duration: 42 }) },
  msg('jabari', 'you', 1738, "The bass at 0:18? Chef's kiss."),
  msg('jabari', 'jabari', 1305, 'Asante! Studio session Friday if you are free.'),
  { ...msg('jabari', 'jabari', 47, undefined, { kind: 'voice', duration: 12 }) },

  // ── Zawadi & Co ──────────────────────────────────────────────────────────
  msg('zawadi', 'zawadi', 300, 'Client wants the dark glass direction. Shocking no one.'),
  msg('zawadi', 'you', 296, 'I have the component sheet ready.'),
  msg('zawadi', 'amani', 240, "Here's the shoot setup", {
    kind: 'image',
    media: mediaUrl('studio.jpg'),
  }),
  msg('zawadi', 'zawadi', 236, 'This is the vibe.'),
  msg('zawadi', 'neema', 200, 'Sending updated specs tonight 🫶'),
  msg('zawadi', 'you', 190, 'I will wire the tokens in the morning.'),

  // ── Amani ────────────────────────────────────────────────────────────────
  msg('amani', 'amani', 400, 'Caught the harbour at golden hour 🌅', {
    kind: 'image',
    media: mediaUrl('harbour.jpg'),
  }),
  msg('amani', 'amani', 398, 'No filter. Dar just does this.'),
  msg('amani', 'you', 360, 'Frame it. That is a print.'),
  msg('amani', 'amani', 340, 'Printing two. One is yours.'),

  // ── Mama ─────────────────────────────────────────────────────────────────
  msg('mama', 'mama', 500, 'Nimesikia umefanya kazi nzuri. Hongera, mtoto wangu.'),
  msg('mama', 'you', 470, 'Asante Mama ❤️'),
  msg('mama', 'mama', 430, 'Call me when you can. And eat something proper.'),

  // ── Baraka Studio ────────────────────────────────────────────────────────
  msg('baraka', 'grace', 760, 'Invoices sent ✅'),
  msg('baraka', 'baraka', 750, 'Three of five already paid.'),
  msg('baraka', 'you', 720, 'Beautiful. I will chase the rest tomorrow.'),
  msg('baraka', 'amani', 710, 'New backdrops arrive Thursday.'),

  // ── Halima ───────────────────────────────────────────────────────────────
  msg('halima', 'halima', 300, 'The coffee spot is called Kahawa. Saturday?'),
  msg('halima', 'you', 260, 'Saturday is Kariakoo with the crew 😄'),
  msg('halima', 'halima', 250, 'Perfect. Kahawa is two streets away.'),

  // ── Rehema ───────────────────────────────────────────────────────────────
  msg('rehema', 'rehema', 1500, 'See you at the market?'),
  msg('rehema', 'you', 1420, 'Yes — I will bring the tote this time.'),
  msg('rehema', 'rehema', 1400, 'Good. No more plastic. 🌿'),

  // ── Daudi ────────────────────────────────────────────────────────────────
  msg('daudi', 'daudi', 1700, 'Kesho asubuhi?'),
  msg('daudi', 'you', 1680, 'Sound check at 9?'),
  { ...msg('daudi', 'daudi', 1660, undefined, { kind: 'voice', duration: 8 }) },

  // ── Grace ────────────────────────────────────────────────────────────────
  msg('grace', 'grace', 2200, 'Thanks for the intro! The call went well.'),
  msg('grace', 'you', 2180, 'Knew it would. She is good people.'),
  msg('grace', 'grace', 2160, 'Sending you a small something soon ✨'),

  // ── Sanaa Collective ─────────────────────────────────────────────────────
  msg('sanaa', 'sanaa', 4200, 'Open call: spring residency applications close Friday.'),
  msg('sanaa', 'zawadi', 4180, 'Sharing with my team now.'),
  msg('sanaa', 'rehma', 4100, 'Submitted mine 🎭'),
];

const STORIES: Story[] = [
  {
    id: 'st-neema',
    name: 'Neema Mushi',
    hue: 322,
    emoji: '🌷',
    items: [
      { id: 'st-neema-1', kind: 'text', text: 'Studio day. Headphones on, notifications off.', hue: 322, at: at(90) },
      { id: 'st-neema-2', kind: 'photo', media: mediaUrl('studio.jpg'), caption: 'the glass era ✨', hue: 280, at: at(80) },
      { id: 'st-neema-3', kind: 'text', text: 'Shipping something soft and blurry next week.', hue: 200, at: at(70) },
    ],
  },
  {
    id: 'st-jabari',
    name: 'Jabari Mtenga',
    hue: 200,
    emoji: '🎧',
    items: [
      { id: 'st-jabari-1', kind: 'photo', media: mediaUrl('harbour.jpg'), caption: 'Dar sunsets never miss 🌅', hue: 26, at: at(200) },
      { id: 'st-jabari-2', kind: 'text', text: 'New track drops Friday. Bassline is a problem.', hue: 200, at: at(190) },
    ],
  },
  {
    id: 'st-amani',
    name: 'Amani Lyimo',
    hue: 26,
    emoji: '🌅',
    items: [
      { id: 'st-amani-1', kind: 'photo', media: mediaUrl('harbour.jpg'), caption: 'golden hour, no filter', hue: 26, at: at(320) },
      { id: 'st-amani-2', kind: 'photo', media: mediaUrl('coffee.jpg'), caption: 'and then coffee ☕', hue: 30, at: at(310) },
    ],
  },
  {
    id: 'st-halima',
    name: 'Halima Said',
    hue: 96,
    emoji: '☕',
    items: [
      { id: 'st-halima-1', kind: 'text', text: 'Found a tiny coffee place on Msimbazi. Kahawa. Go before it gets famous.', hue: 96, at: at(260) },
    ],
  },
  {
    id: 'st-zawadi',
    name: 'Zawadi Ndosi',
    hue: 268,
    emoji: '🪩',
    items: [{ id: 'st-zawadi-1', kind: 'text', text: 'Reminder: rest is part of the work.', hue: 268, at: at(140) }],
  },
];

const CALLS = [
  { id: 'c1', chatId: 'neema', kind: 'voice' as const, direction: 'out' as const, at: at(120), durationSec: 762 },
  { id: 'c2', chatId: 'jabari', kind: 'video' as const, direction: 'in' as const, at: at(1500), durationSec: 318 },
  { id: 'c3', chatId: 'kariakoo', kind: 'voice' as const, direction: 'in' as const, missed: true, at: at(1560), durationSec: 0 },
  { id: 'c4', chatId: 'mama', kind: 'voice' as const, direction: 'in' as const, at: at(2900), durationSec: 1044 },
  { id: 'c5', chatId: 'halima', kind: 'video' as const, direction: 'out' as const, missed: true, at: at(3700), durationSec: 0 },
  { id: 'c6', chatId: 'zawadi', kind: 'video' as const, direction: 'out' as const, at: at(4400), durationSec: 1805 },
];

const SETTINGS: Settings = {
  theme: 'dark',
  accent: 'aurora',
  glass: 64,
  wallpaper: 0,
  sounds: true,
  readReceipts: true,
  typingIndicators: true,
  autoReplies: true,
  reduceMotion: false,
  compact: false,
};

export function createSeedState(): AppState {
  return {
    version: 1,
    onboarded: true,
    profile: {
      id: 'you',
      name: 'Zuri Mwangi',
      about: 'Designing calm interfaces.',
      hue: 172,
      emoji: '🌊',
      phone: '+255 712 000 000',
    },
    chats: CHATS,
    messages: MESSAGES,
    stories: STORIES,
    calls: CALLS,
    settings: SETTINGS,
    seenStories: ['st-halima'],
    typing: {},
  };
}
