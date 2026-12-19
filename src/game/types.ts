export type GamePhase =
  | 'title'
  | 'cutscene'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'defeat';

export type GameMode = 'story' | 'free_roam';

export type OutfitId = 'white_gold' | 'beige_royal' | 'obsidian_vip';

export type VehicleType = 'royal_bike' | 'supercar' | 'convertible' | 'auto';

export type TouchMode = 'auto' | 'on' | 'off';

export interface OutfitConfig {
  id: OutfitId;
  nameHi: string;
  descHi: string;
  suitColor: number;
  accentColor: number;
  shirtColor: number;
  tieColor: number;
  swatchHex: string;
  cost: number;
}

export interface VehicleSpec {
  type: VehicleType;
  nameHi: string;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
  color: number;
  radius: number;
  enterDist: number;
  seatY: number;
}

export interface StorySlide {
  id: number;
  chapterLabel: string;
  titleHi: string;
  speakerHi: string;
  dialogueHi: string;
  image: string;
  camPos: [number, number, number];
  camLook: [number, number, number];
}

export interface RadarPoint {
  x: number;
  z: number;
  kind: 'vehicle' | 'guard' | 'boss' | 'objective' | 'dollar' | 'mansion' | 'family';
  label?: string;
}

export interface FloatingCallout {
  id: number;
  text: string;
  color: string;
  xPercent: number;
  yPercent: number;
}

export interface ActiveDialogue {
  speaker: string;
  text: string;
  tone: 'hero' | 'villain' | 'family' | 'dollar';
  portrait: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  dollars: number;
  sessionDollars: number;
  score: number;
  comboCount: number;
  chapter: 1 | 2 | 3 | 4; // 4 = free roam / defeated boss
  chapterTitleHi: string;
  objectiveHi: string;
  objectiveDistM: number;
  enemiesAlive: number;
  enemiesTotal: number;
  bossHp: number;
  bossMaxHp: number;
  bossNameHi: string;
  bossPhase: 1 | 2;
  bossAlertHi: string;
  bossVisible: boolean;
  inVehicle: VehicleType | null;
  vehicleNameHi: string;
  speedKmh: number;
  nearbyVehicleNameHi: string | null;
  nearbyVehicleType: VehicleType | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  elapsedSec: number;
  dialogue: ActiveDialogue | null;
  radarPoints: RadarPoint[];
  callouts: FloatingCallout[];
  webglError: string | null;
  outfitId: OutfitId;
  hasCrown: boolean;
  hasGlasses: boolean;
}

export interface SaveData {
  totalDollars: number;
  highScore: number;
  bestTimeSec: number | null;
  unlockedOutfits: OutfitId[];
  selectedOutfit: OutfitId;
  hasCrown: boolean;
  hasGlasses: boolean;
  freeRoamUnlocked: boolean;
  muted: boolean;
  voiceEnabled: boolean;
  touchMode: TouchMode;
}

export const ASSETS = {
  sheruMansion: '/assets/aistudio/IMG_b3d10e9f-94b8-4527-a41a-ab6f1565a4d9_14cc0500.jpg',
  familyRide3d: '/assets/aistudio/Screenshot_20261214_201632_CapCut_ac714359.jpg',
  familyPoster: '/assets/aistudio/Untitled_design_20261214_203823_0000_2c0c407d.png',
  wifePortrait: '/assets/aistudio/IMG_2608118d-3f81-4c15-a567-1e4a91bf5ae6_d42e1b87.jpg',
  doomsdayPortrait: '/assets/aistudio/file_0000000079b08211979a43bd7bb88be7_c66022b3.png',
} as const;

export const OUTFITS: OutfitConfig[] = [
  {
    id: 'white_gold',
    nameHi: 'शाही सफेद-गोल्डन सूट',
    descHi: 'रॉयल बाइक राइड का आइकॉनिक अंदाज़',
    suitColor: 0xf8fafc,
    accentColor: 0xf5b82e,
    shirtColor: 0xffffff,
    tieColor: 0xd97706,
    swatchHex: '#f8fafc',
    cost: 0,
  },
  {
    id: 'beige_royal',
    nameHi: 'बेज बिलियनर सूट',
    descHi: 'गोल्डन टाई और हवेली वाला क्लासिक लुक',
    suitColor: 0xd6bfa2,
    accentColor: 0xc89328,
    shirtColor: 0xf8fafc,
    tieColor: 0xd4a017,
    swatchHex: '#d6bfa2',
    cost: 0,
  },
  {
    id: 'obsidian_vip',
    nameHi: 'ब्लैक गोल्ड VIP सूट',
    descHi: 'डूम्सडे से महायुद्ध के लिए ख़ास कवच लुक',
    suitColor: 0x1e293b,
    accentColor: 0xf5b82e,
    shirtColor: 0xe2e8f0,
    tieColor: 0xef4444,
    swatchHex: '#1e293b',
    cost: 15,
  },
];

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  royal_bike: {
    type: 'royal_bike',
    nameHi: 'नीली रॉयल बाइक',
    maxSpeed: 31,
    accel: 24,
    turnSpeed: 2.7,
    color: 0x1d4ed8,
    radius: 1.5,
    enterDist: 4.5,
    seatY: 0.95,
  },
  supercar: {
    type: 'supercar',
    nameHi: 'पीली सुपरकार',
    maxSpeed: 38,
    accel: 26,
    turnSpeed: 2.25,
    color: 0xfacc15,
    radius: 2.4,
    enterDist: 5.2,
    seatY: 0.8,
  },
  convertible: {
    type: 'convertible',
    nameHi: 'सफेद कन्वर्टिबल',
    maxSpeed: 33,
    accel: 21,
    turnSpeed: 2.1,
    color: 0xf8fafc,
    radius: 2.5,
    enterDist: 5.2,
    seatY: 0.9,
  },
  auto: {
    type: 'auto',
    nameHi: 'देसी ऑटो-रिक्शा',
    maxSpeed: 22,
    accel: 18,
    turnSpeed: 2.85,
    color: 0x16a34a,
    radius: 1.85,
    enterDist: 4.8,
    seatY: 0.9,
  },
};

export const STORY_SLIDES: StorySlide[] = [
  {
    id: 0,
    chapterLabel: 'शुरुआत · शेरू हवेली',
    titleHi: 'शाही परिवार की मस्त सवारी',
    speakerHi: 'शेरू भाई',
    dialogueHi: 'अरे वाह! एक डॉलर, एक डॉलर! आज अपनी पत्नी और बेटे के साथ रॉयल बाइक पर शहर की सैर होगी!',
    image: ASSETS.familyPoster,
    camPos: [-16, 7.5, -52],
    camLook: [0, 2.2, -74],
  },
  {
    id: 1,
    chapterLabel: 'अचानक मोड़ · डूम्सडे की एंट्री',
    titleHi: 'हरे हुड वाले डूम्सडे की चुनौती',
    speakerHi: 'डूम्सडे',
    dialogueHi: 'रुक जा शेरू! तेरी दौलत और एक डॉलर का घमंड यहीं खत्म! अब मैं तेरे और तेरी पत्नी के बीच दीवार बनकर खड़ा हूँ — हिम्मत है तो मेरे अड्डे तक आ!',
    image: ASSETS.doomsdayPortrait,
    camPos: [92, 11, 22],
    camLook: [108, 6.5, 0],
  },
  {
    id: 2,
    chapterLabel: 'मिशन शुरू · बदला और बचाव',
    titleHi: 'एक डॉलर का हिसाब पूरा होगा!',
    speakerHi: 'शेरू भाई',
    dialogueHi: 'ओए डूम्सडे! तूने मेरे परिवार के बीच आने की गलती कर दी। अपनी रॉयल बाइक उठाता हूँ — आज तुझे ढूंढकर ही दम लूंगा!',
    image: ASSETS.sheruMansion,
    camPos: [10, 4.8, -62],
    camLook: [0, 2.0, -78],
  },
];

export const SHERU_DOLLAR_LINES: string[] = [
  'एक डॉलर! अरे वाह भाई एक डॉलर!',
  'एक डॉलर, एक डॉलर — शेरू भाई की शान!',
  'गिन लो भाई, एक डॉलर और जुड़ गया!',
  'बिलियनर शेरू की जेब में फिर एक डॉलर!',
];

export const SHERU_COMBAT_LINES: string[] = [
  'ले पकड़ शेरू भाई का गोल्डन मुक्का!',
  'एक डॉलर भी नहीं छोड़ूंगा, और तुझे भी नहीं!',
  'रास्ता छोड़ो, मैं डूम्सडे को ढूंढ रहा हूँ!',
  'अरे ओ चमचे, जरा साइड में हट!',
];

export const DOOMSDAY_LINES: string[] = [
  'तेरा एक डॉलर मेरी ताकत के आगे कुछ नहीं!',
  'शेरू भाई, आज इस एरिना से बचकर नहीं जाएगा!',
  'देखा मेरा ग्रीन शॉकवेव? अब तेरी बारी!',
];
