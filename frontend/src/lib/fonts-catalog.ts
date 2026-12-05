/**
 * Curated Google Fonts catalog self-hosted via `next/font/google`.
 * All fonts in this list are loaded in RootLayout so switching fonts works
 * 100% offline in the PWA with zero external requests or layout shift.
 */

export const FONT_OPTIONS = [
  'Lato',
  'Quicksand',
  'Montserrat',
  'Poppins',
  'Inter',
  'Nunito',
  'Open Sans',
  'Merriweather',
  'Playfair Display',
  'Roboto Slab',
] as const;

export type FontOption = (typeof FONT_OPTIONS)[number];

export const DEFAULT_FONT_DISPLAY: FontOption = 'Lato';
export const DEFAULT_FONT_BODY: FontOption = 'Quicksand';

const FONT_CSS_MAP: Record<FontOption, { cssVar: string; fallback: 'sans-serif' | 'serif' }> = {
  Lato: { cssVar: '--font-lato', fallback: 'sans-serif' },
  Quicksand: { cssVar: '--font-quicksand', fallback: 'sans-serif' },
  Montserrat: { cssVar: '--font-montserrat', fallback: 'sans-serif' },
  Poppins: { cssVar: '--font-poppins', fallback: 'sans-serif' },
  Inter: { cssVar: '--font-inter', fallback: 'sans-serif' },
  Nunito: { cssVar: '--font-nunito', fallback: 'sans-serif' },
  'Open Sans': { cssVar: '--font-open-sans', fallback: 'sans-serif' },
  Merriweather: { cssVar: '--font-merriweather', fallback: 'serif' },
  'Playfair Display': { cssVar: '--font-playfair-display', fallback: 'serif' },
  'Roboto Slab': { cssVar: '--font-roboto-slab', fallback: 'serif' },
};

export function resolveFontOption(value: string | undefined | null, fallback: FontOption): FontOption {
  if (!value) return fallback;
  const trimmed = value.trim();
  return (FONT_OPTIONS as readonly string[]).includes(trimmed) ? (trimmed as FontOption) : fallback;
}

export function getFontCssFamily(value: string | undefined | null, fallback: FontOption = DEFAULT_FONT_DISPLAY): string {
  const option = resolveFontOption(value, fallback);
  const entry = FONT_CSS_MAP[option];
  return `var(${entry.cssVar}), ${entry.fallback}`;
}

export function generateTypographyCSS(fontDisplay?: string | null, fontBody?: string | null): string {
  const displayFamily = getFontCssFamily(fontDisplay, DEFAULT_FONT_DISPLAY);
  const bodyFamily = getFontCssFamily(fontBody, DEFAULT_FONT_BODY);
  return `:root{--font-display:${displayFamily};--font-slab:${displayFamily};--font-body:${bodyFamily};}`;
}
