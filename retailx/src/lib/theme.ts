import { Platform } from 'react-native';

export const C = {
  bg: '#F5F6FA',
  // Cards must be OPAQUE: on Android a translucent fill + elevation lets the elevation shadow show through as a grey box.
  card: '#FFFFFF',
  cardBorder: '#FFFFFF',
  surface: '#FFFFFF',
  fill: '#EEF0F6',
  line: '#E6E8F0',
  ink: '#151728',
  soft: '#454960',
  faint: '#787D94',
  primary: '#4632C4',
  primary2: '#33249A',
  accent: '#6A57DD',
  tint: 'rgba(70,50,196,0.08)',
  tintStrong: 'rgba(70,50,196,0.16)',
  deep: '#1F1760',
  danger: '#D92D44',
  success: '#0E9F6E',
  warning: '#D9820F',
  white: '#FFFFFF',
};

/** Corner radius scale: small controls, inputs/buttons, cards. */
export const RADIUS = { sm: 8, md: 10, lg: 14 };

/** Deep indigo used by headers, summary cards, buttons and the lock screen. */
export const GRAD = {
  header: ['#2E2282', '#241B68'] as [string, string],
  button: ['#4A36CB', '#4231B8'] as [string, string],
  hero: ['#3A2AA6', '#251B6E'] as [string, string],
  lock: ['#2E2282', '#161040'] as [string, string],
};

export const STATUS_COLORS: Record<string, { fg: string; bg: string }> = {
  neutral: { fg: '#2A0E8F', bg: 'rgba(91,43,224,0.10)' },
  new: { fg: '#5B2BE0', bg: 'rgba(91,43,224,0.12)' },
  ok: { fg: '#0E9F6E', bg: 'rgba(20,196,139,0.13)' },
  warn: { fg: '#B86200', bg: 'rgba(255,159,67,0.16)' },
  bad: { fg: '#E0243A', bg: 'rgba(255,71,87,0.12)' },
  // aliases used by apps
  ready: { fg: '#0E9F6E', bg: 'rgba(20,196,139,0.13)' },
  completed: { fg: '#0E9F6E', bg: 'rgba(20,196,139,0.13)' },
  refunded: { fg: '#B86200', bg: 'rgba(255,159,67,0.16)' },
  cancelled: { fg: '#E0243A', bg: 'rgba(255,71,87,0.12)' },
  low: { fg: '#B86200', bg: 'rgba(255,159,67,0.16)' },
  out: { fg: '#E0243A', bg: 'rgba(255,71,87,0.12)' },
};

export const TONES = {
  blue: { bg: 'rgba(70,50,196,0.10)', fg: C.primary },
  violet: { bg: 'rgba(106,87,221,0.12)', fg: C.accent },
  green: { bg: 'rgba(20,196,139,0.14)', fg: C.success },
  orange: { bg: 'rgba(255,159,67,0.14)', fg: C.warning },
  red: { bg: 'rgba(255,71,87,0.12)', fg: C.danger },
};

export const FONT_UR = 'NotoNastaliqUrdu_400Regular';
export const FONT_UR_BOLD = 'NotoNastaliqUrdu_700Bold';

// Soft shadow. Only ever put it on views with an opaque background.
export const shadow = Platform.select({
  android: { shadowColor: '#2A1A78', elevation: 2 },
  default: { shadowColor: '#2A1A78', shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
}) as { shadowColor: string; elevation?: number; shadowOpacity?: number; shadowRadius?: number; shadowOffset?: { width: number; height: number } };
export const shadowSm = Platform.select({
  android: { shadowColor: '#2A1A78', elevation: 0 },
  default: { shadowColor: '#2A1A78', shadowOpacity: 0.07, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
}) as typeof shadow;
