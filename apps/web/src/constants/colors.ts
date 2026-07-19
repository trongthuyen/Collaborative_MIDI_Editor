// All the colors and gradients used across the app.
// Import from here - no hardcoded hex/rgba values in components.
// RGBA helpers (defined first - used by constants below)
export const rgbaPurple = (a: number) => `rgba(168,85,247,${a})`;
export const rgbaWhite = (a: number) => `rgba(255,255,255,${a})`;

// Background
export const BG_DARK = '#06060F';
export const BG_SURFACE = '#0E0E24';
export const BG_SURFACE_ALT = '#0A0A1E';
export const BG_DEEP = '#080818';
export const BG_CARD = '#12122E';
export const BG_AUTH = '#0A0A2E';

// Border
export const BORDER = '#1E1E4A';
export const BORDER_PURPLE = rgbaPurple(0.2);
export const BORDER_PURPLE_LIGHT = rgbaPurple(0.15);
export const BORDER_CYAN = 'rgba(0,229,255,0.15)';

// Text
export const TEXT = '#F0E6FF';
export const TEXT_MUTED = '#7B7BA6';

// Accent
export const PINK = '#FF2D95';
export const CYAN = '#00E5FF';
export const PURPLE = '#A855F7';
export const YELLOW = '#FFD700';
export const GREEN = '#39FF14';
export const ORANGE = '#FF6B35';
export const MAGENTA = '#E040FB';
export const GREEN_ALT = '#00E676';
export const WHITE = '#FFFFFF';
export const RED = '#EF4444';

// Track
export const TRACK_NEON_COLORS: readonly string[] = [PINK, CYAN, PURPLE, YELLOW, GREEN, ORANGE, MAGENTA, GREEN_ALT];

// Low-opacity track surface fills
export const TRACK_SURFACE_COLORS: readonly string[] = [
  'rgba(255,45,149,0.15)',
  'rgba(0,229,255,0.12)',
  'rgba(168,85,247,0.15)',
  'rgba(255,215,0,0.10)',
  'rgba(57,255,20,0.10)',
  'rgba(255,107,53,0.12)',
  'rgba(224,64,251,0.12)',
  'rgba(0,230,118,0.10)',
];

// Note
export const NOTE_COLOR_DEFAULT = '#FF6B6B';

export const NOTE_COLORS: readonly string[] = [
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#96CEB4',
  '#FFEAA7',
  '#DDA0DD',
  '#98D8C8',
  '#F7DC6F',
  '#BB8FCE',
  '#85C1E9',
];

// Shadows
export const SHADOW_PURPLE_GLOW = `0 0 40px ${rgbaPurple(0.1)}, 0 8px 32px rgba(0,0,0,0.5)`;
export const SHADOW_PURPLE_BTN = `0 4px 14px ${rgbaPurple(0.35)}`;
export const SHADOW_PURPLE_DIALOG = `0 0 40px ${rgbaPurple(0.15)}, 0 8px 32px rgba(0,0,0,0.6)`;
export const SHADOW_PANEL = '-4px 0 20px rgba(0,0,0,0.3)';

// Gradients
export const GRADIENT_BG = `linear-gradient(180deg, ${BG_SURFACE} 0%, ${BG_DARK} 50%, ${BG_SURFACE_ALT} 100%)`;
export const GRADIENT_AUTH_BG = `linear-gradient(180deg, ${BG_AUTH} 0%, ${BG_DARK} 40%, ${BG_SURFACE_ALT} 100%)`;
export const GRADIENT_CANVAS_BG = `linear-gradient(180deg, ${BG_SURFACE_ALT} 0%, ${BG_DARK} 100%)`;
export const GRADIENT_HEADER = `linear-gradient(180deg, rgba(18,18,46,0.98) 0%, rgba(14,14,36,0.95) 100%)`;
export const GRADIENT_BOTTOM = `linear-gradient(180deg, rgba(14,14,36,0.95) 0%, rgba(10,10,30,0.98) 100%)`;
export const GRADIENT_PANEL = `linear-gradient(180deg, rgba(14,14,36,0.98) 0%, rgba(10,10,30,0.95) 100%)`;
export const GRADIENT_DIALOG = `linear-gradient(160deg, rgba(18,18,46,0.98) 0%, rgba(14,14,36,0.99) 100%)`;
export const GRADIENT_NEON = `linear-gradient(90deg, ${PINK}, ${PURPLE}, ${CYAN})`;
export const GRADIENT_NEON_FULL = `linear-gradient(90deg, ${PINK}, ${PURPLE}, ${CYAN}, ${YELLOW})`;
export const GRADIENT_CTA = `linear-gradient(135deg, ${PURPLE}, ${PINK})`;
export const GRADIENT_PLAY = `linear-gradient(135deg, ${PURPLE}, ${CYAN})`;
export const GRADIENT_DANGER = `linear-gradient(135deg, ${ORANGE}, ${PINK})`;
export const GRADIENT_DIVIDER = `linear-gradient(90deg, transparent, ${rgbaPurple(0.3)}, transparent)`;
