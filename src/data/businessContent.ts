/**
 * SASX GAMING — CENTRALIZED GAMING CENTRE CONTENT & CONSOLE INVENTORY
 * ---------------------------------------------------------------------------
 * Default starter lineup matches: 1 Simulator, 2 PS4 consoles, and 1 PS2 console.
 * All stations, hourly rates, availability, timers, and new consoles are editable
 * live inside the Admin Page when signed in as sasxgaming6@gmail.com.
 */

export type ConsoleModel =
  | 'Simulator'
  | 'PS4'
  | 'PS4 Pro'
  | 'PS4 Slim'
  | 'PS2'
  | 'PS5'
  | 'Other';

export type ConsoleLiveStatus = 'available' | 'occupied' | 'maintenance';

export const CONSOLE_MODELS: ConsoleModel[] = [
  'Simulator',
  'PS4',
  'PS4 Pro',
  'PS4 Slim',
  'PS2',
  'PS5',
  'Other',
];

export interface PlayStationConsole {
  id: string;
  name: string;
  model: ConsoleModel;
  displaySpec: string;
  hourlyRateSolo: number;
  hourlyRateDuo: number;
  extraControllerRate: number;
  maxPlayers: number;
  liveStatus: ConsoleLiveStatus;
  featuredGames: string;
  sortOrder: number;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: 'PS Stations' | 'Multiplayer Arena' | 'Venue Interior';
  caption: string;
  imageSrc: string;
}

export interface ExperiencePillar {
  index: string;
  title: string;
  description: string;
  accent: 'blue' | 'purple' | 'green';
}

export const BUSINESS_INFO = {
  name: 'Sasx Gaming',
  category: 'Console & Simulator Gaming Centre · Alanganallur',
  phoneDisplay: '8300941843',
  phoneInternational: '+91 8300941843',
  telHref: 'tel:+918300941843',
  whatsappNumber: '918300941843',
  whatsappBaseUrl: 'https://wa.me/918300941843',
  whatsappDefaultMessage:
    'Hello Sasx Gaming! I would like to check Simulator / PS4 / PS2 availability and book a session in Alanganallur.',
  location: {
    town: 'Alanganallur',
    district: 'Madurai',
    state: 'Tamil Nadu',
    country: 'India',
    fullLocation: 'Alanganallur, Madurai, Tamil Nadu, India',
    streetPlaceholder:
      'Street address & nearby landmark — Editable placeholder (add confirmed door no. & road)',
    hoursPlaceholder:
      'Daily Session Hours: 10:00 AM – 10:00 PM (Confirm exact timings on 8300941843)',
    googleMapsEmbedUrl:
      'https://maps.google.com/maps?q=Alanganallur,Madurai,Tamil+Nadu,India&t=&z=14&ie=UTF8&iwloc=&output=embed',
    googleMapsSearchUrl:
      'https://www.google.com/maps/search/?api=1&query=Alanganallur+Madurai+Tamil+Nadu+India',
  },
} as const;

export const BOOKING_HOURS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21] as const;

export function formatHourLabel(hour: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const normalized = hour % 12 === 0 ? 12 : hour % 12;
  return `${normalized}:00 ${period}`;
}

export function formatSlotRange(startHour: number, durationHours: number): string {
  return `${formatHourLabel(startHour)} – ${formatHourLabel(startHour + durationHours)}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getHourlyRateForPlayers(
  station: Pick<PlayStationConsole, 'hourlyRateSolo' | 'hourlyRateDuo' | 'extraControllerRate'>,
  players: number
): number {
  if (players <= 1) return station.hourlyRateSolo;
  if (players === 2) return station.hourlyRateDuo;
  return station.hourlyRateDuo + (players - 2) * station.extraControllerRate;
}

export function calculateSessionCost(
  station: Pick<PlayStationConsole, 'hourlyRateSolo' | 'hourlyRateDuo' | 'extraControllerRate'>,
  players: number,
  durationHours: number
): number {
  const hourly = getHourlyRateForPlayers(station, players);
  return Math.max(0, Math.round(hourly * durationHours));
}

export function buildWhatsAppUrl(
  message: string = BUSINESS_INFO.whatsappDefaultMessage
): string {
  return `${BUSINESS_INFO.whatsappBaseUrl}?text=${encodeURIComponent(message)}`;
}

export const HERO_CONTENT = {
  locationLine: 'Alanganallur, Madurai · Tamil Nadu',
  headline: 'PlayStation & Racing Simulator Gaming Centre in Alanganallur',
  subheadline:
    'Sasx Gaming brings a dedicated Racing Simulator, PS4 stations, and classic PS2 gaming to Alanganallur, Madurai. Check real-time console availability, view hourly rates for each station, and book your slot online.',
  heroImage: '/src/assets/images/hero_gaming_arena_1796306163685.jpg',
  heroImageAlt: 'Dark gaming lounge interior with neon blue, purple, and electric green accent lighting',
};

export const ABOUT_CONTENT = {
  heading: 'Simulator, PS4 & PS2 Gaming Under One Roof',
  lead:
    'Sasx Gaming is a dedicated console and simulator entertainment hub serving players, friends, and families across Alanganallur and Madurai.',
  paragraphs: [
    'Starting with a focused floor featuring a Racing Simulator rig, two PlayStation 4 stations, and a classic PlayStation 2 station, every setup is tuned for fun solo sessions and competitive local multiplayer.',
    'Check live station availability directly on the website, compare exact hourly pricing per console, and lock your time slot before you arrive.',
  ],
  imageSrc: '/src/assets/images/gallery_centre_interior_1796306167152.jpg',
  imageAlt: 'Sasx Gaming reception counter and player hangout lounge',
  highlights: [
    { label: 'Core Setup', value: '1 Simulator · 2 PS4 · 1 PS2' },
    { label: 'Location', value: 'Alanganallur, Madurai' },
    { label: 'Direct Phone & WhatsApp', value: '8300941843' },
    { label: 'Booking & Availability', value: 'Live Slot Check & Online Lock' },
  ],
};

/**
 * DEFAULT STARTER INVENTORY: 1 Simulator + 2 PS4 + 1 PS2
 * Editable, addable, and removable directly from the Admin Page.
 */
export const DEFAULT_CONSOLES: PlayStationConsole[] = [
  {
    id: 'simulator-1',
    name: 'Racing Simulator 01',
    model: 'Simulator',
    displaySpec: 'Steering Wheel, Pedals & Bucket Seat Rig',
    hourlyRateSolo: 150,
    hourlyRateDuo: 150,
    extraControllerRate: 0,
    maxPlayers: 1,
    liveStatus: 'available',
    featuredGames: 'Gran Turismo, Forza, F1 Racing, Assetto Corsa',
    sortOrder: 1,
  },
  {
    id: 'ps4-station-1',
    name: 'PS4 Station 01',
    model: 'PS4',
    displaySpec: '43" Full HD Display · DualShock 4 Controllers',
    hourlyRateSolo: 80,
    hourlyRateDuo: 120,
    extraControllerRate: 40,
    maxPlayers: 4,
    liveStatus: 'available',
    featuredGames: 'FC 24 / FIFA, GTA V, WWE 2K, Tekken 7',
    sortOrder: 2,
  },
  {
    id: 'ps4-station-2',
    name: 'PS4 Station 02',
    model: 'PS4',
    displaySpec: '43" Full HD Display · DualShock 4 Controllers',
    hourlyRateSolo: 80,
    hourlyRateDuo: 120,
    extraControllerRate: 40,
    maxPlayers: 4,
    liveStatus: 'available',
    featuredGames: 'Cricket 24, Mortal Kombat 11, Red Dead 2, Spider-Man',
    sortOrder: 3,
  },
  {
    id: 'ps2-station-1',
    name: 'PS2 Classic Station',
    model: 'PS2',
    displaySpec: 'Classic PlayStation 2 · DualShock 2 Controllers',
    hourlyRateSolo: 50,
    hourlyRateDuo: 80,
    extraControllerRate: 0,
    maxPlayers: 2,
    liveStatus: 'available',
    featuredGames: 'GTA San Andreas, SmackDown Here Comes the Pain, God of War II',
    sortOrder: 4,
  },
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'ps-pod',
    title: 'Console Station Preview',
    category: 'PS Stations',
    caption: 'Dedicated big-screen PlayStation console station with wireless controllers',
    imageSrc: '/src/assets/images/ps5_gaming_station_1796307079301.jpg',
  },
  {
    id: 'ps-coop-row',
    title: 'Multiplayer Console Row',
    category: 'Multiplayer Arena',
    caption: 'Side-by-side console setups for friendly matchups and group sessions',
    imageSrc: '/src/assets/images/ps_coop_arena_1796307080157.jpg',
  },
  {
    id: 'ps-lounge-booth',
    title: 'Couch Co-op Lounge',
    category: 'PS Stations',
    caption: 'Relaxed seating and dual controllers for head-to-head gaming',
    imageSrc: '/src/assets/images/gallery_console_lounge_1796306164895.jpg',
  },
  {
    id: 'social-reception',
    title: 'Reception & Hangout Lounge',
    category: 'Venue Interior',
    caption: 'Welcoming check-in desk and lounge hangout corner at Sasx Gaming',
    imageSrc: '/src/assets/images/gallery_centre_interior_1796306167152.jpg',
  },
  {
    id: 'arena-wide',
    title: 'Evening Gaming Atmosphere',
    category: 'Venue Interior',
    caption: 'Dark acoustic walls with neon blue, purple, and electric green ambiance',
    imageSrc: '/src/assets/images/hero_gaming_arena_1796306163685.jpg',
  },
];

export const WHY_CHOOSE_US: ExperiencePillar[] = [
  {
    index: '01',
    title: 'Simulator + PlayStation Variety',
    description:
      'From a dedicated steering-wheel Racing Simulator to PS4 multiplayer and classic PS2 favorites, every player finds their style.',
    accent: 'blue',
  },
  {
    index: '02',
    title: 'Live Availability Before You Travel',
    description:
      'Check which Simulator, PS4, or PS2 station is open right now or reserve an hourly slot online before leaving home.',
    accent: 'green',
  },
  {
    index: '03',
    title: 'Transparent Per-Console Pricing',
    description:
      'Clear hourly rates for 1 player and multiplayer listed upfront for every console — zero guesswork when visiting with friends.',
    accent: 'purple',
  },
  {
    index: '04',
    title: 'Instant Booking & WhatsApp Support',
    description:
      'Lock your time slot online or contact 8300941843 directly on WhatsApp for group sessions and directions in Alanganallur.',
    accent: 'blue',
  },
];
