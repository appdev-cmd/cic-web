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
  tabActiveBorder: string;
  timelineCircle: string;
}

export const SERVICE_THEME_PALETTES: Record<ServiceThemeAccent, ServiceThemePalette> = {
  orange: {
    heroBg: 'bg-[#0b1b36]',
    heroStyleBg: '#0b1b36',
    heroEyebrow: 'text-orange-300',
    heroAccentText: 'text-orange-400',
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
    darkAccentText: 'text-orange-300',
    tabActiveBorder: 'border-b-orange-600',
    timelineCircle: 'bg-orange-50 border-orange-200 text-orange-700',
  },
  green: {
    heroBg: 'bg-[#092e2a]',
    heroStyleBg: 'radial-gradient(ellipse at 80% 30%, #16513f 0%, transparent 55%), #092e2a',
    heroEyebrow: 'text-emerald-200',
    heroAccentText: 'text-emerald-300',
    eyebrow: 'text-[#177c5f]',
    accentText: 'text-[#177c5f]',
    accentTextHover: 'hover:text-[#12614a]',
    accentBg: 'bg-[#177c5f]',
    accentBgHover: 'hover:bg-[#12614a]',
    accentSoftBg: 'bg-[#eff5f1]',
    accentBorder: 'border-[#d5e6db]',
    accentBorderTop: 'border-t-[#177c5f]',
    accentBorderLeft: 'border-l-[#177c5f]',
    accentLinkBorder: 'border-b-[#177c5f]',
    bulletDot: 'bg-[#177c5f]',
    bulletSquareBorder: 'border-[#177c5f]',
    darkAccentText: 'text-emerald-300',
    tabActiveBorder: 'border-b-[#177c5f]',
    timelineCircle: 'bg-[#e2eee6] border-[#b7d6c3] text-[#177c5f]',
  },
  teal: {
    heroBg: 'bg-[#0b1b36]',
    heroStyleBg: 'radial-gradient(ellipse at 80% 30%, #114454 0%, transparent 55%), #0b1b36',
    heroEyebrow: 'text-cyan-200',
    heroAccentText: 'text-cyan-300',
    eyebrow: 'text-[#157e91]',
    accentText: 'text-[#157e91]',
    accentTextHover: 'hover:text-[#106373]',
    accentBg: 'bg-[#157e91]',
    accentBgHover: 'hover:bg-[#106373]',
    accentSoftBg: 'bg-[#eaf4f5]',
    accentBorder: 'border-[#c8dfe3]',
    accentBorderTop: 'border-t-[#157e91]',
    accentBorderLeft: 'border-l-[#157e91]',
    accentLinkBorder: 'border-b-[#157e91]',
    bulletDot: 'bg-[#157e91]',
    bulletSquareBorder: 'border-[#157e91]',
    darkAccentText: 'text-cyan-300',
    tabActiveBorder: 'border-b-[#157e91]',
    timelineCircle: 'bg-[#e2eef0] border-[#b7d3d8] text-[#157e91]',
  },
};

export function getServiceSurfaceClasses(
  surface: ServiceBlockSurface,
  accent: ServiceThemeAccent,
): string {
  if (surface === 'dark') {
    if (accent === 'green') return 'bg-[#092e2a] text-white';
    return 'bg-[#0b1b36] text-white';
  }
  if (surface === 'soft') {
    if (accent === 'green') return 'bg-[#eff5f1] text-slate-900 border-t border-[#d5e6db]/80';
    return 'bg-slate-50 text-slate-900 border-t border-slate-200/70';
  }
  return 'bg-white text-slate-900';
}
