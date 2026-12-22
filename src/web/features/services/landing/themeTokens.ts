import type {
  ServiceBlockSurface,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';

export interface ServiceThemePalette {
  heroBg: string;
  heroStyleBg: string;
  heroEyebrow: string;
  heroAccentText: string;
  eyebrow: string;
  accentText: string;
  accentTextHover: string;
  accentBg: string;
  accentBgHover: string;
  accentSoftBg: string;
  accentBorder: string;
  accentBorderTop: string;
  accentBorderLeft: string;
  accentLinkBorder: string;
  bulletDot: string;
  bulletSquareBorder: string;
  darkAccentText: string;
  darkBorderLeft: string;
  darkBulletDot: string;
  darkBulletSquareBorder: string;
  tabActiveBorder: string;
  timelineCircle: string;
}

const CIC_BRAND_SERVICE_PALETTE: ServiceThemePalette = {
  heroBg: 'bg-[#0b1b36]',
  heroStyleBg: '#0b1b36',
  heroEyebrow: 'text-orange-400',
  heroAccentText: 'text-orange-600',
  eyebrow: 'text-orange-600',
  accentText: 'text-orange-600',
  accentTextHover: 'hover:text-orange-700',
  accentBg: 'bg-orange-600',
  accentBgHover: 'hover:bg-orange-700',
  accentSoftBg: 'bg-orange-50',
  accentBorder: 'border-orange-200',
  accentBorderTop: 'border-t-orange-600',
  accentBorderLeft: 'border-l-orange-600',
  accentLinkBorder: 'border-b-orange-600',
  bulletDot: 'bg-orange-600',
  bulletSquareBorder: 'border-orange-600',
  darkAccentText: 'text-orange-400',
  darkBorderLeft: 'border-l-orange-500',
  darkBulletDot: 'bg-orange-500',
  darkBulletSquareBorder: 'border-orange-500',
  tabActiveBorder: 'border-b-orange-600',
  timelineCircle: 'bg-orange-50 border-orange-200 text-orange-700',
};

export const SERVICE_THEME_PALETTES: Record<ServiceThemeAccent, ServiceThemePalette> = {
  orange: CIC_BRAND_SERVICE_PALETTE,
  green: CIC_BRAND_SERVICE_PALETTE,
  teal: CIC_BRAND_SERVICE_PALETTE,
};

export function getServiceSurfaceClasses(
  surface: ServiceBlockSurface,
  _accent?: ServiceThemeAccent,
): string {
  void _accent;
  if (surface === 'dark') {
    return 'bg-[#0b1b36] text-white';
  }
  if (surface === 'soft') {
    return 'bg-slate-50 text-slate-900 border-t border-slate-200/70';
  }
  return 'bg-white text-slate-900';
}
