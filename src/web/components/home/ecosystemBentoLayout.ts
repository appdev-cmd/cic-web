export type EcosystemBentoVariant = 'feature' | 'compact' | 'wide';

export interface EcosystemBentoTileLayout {
  variant: EcosystemBentoVariant;
  colSpanClass: string;
  minHeightClass: string;
  paddingClass: string;
  showDescription: boolean;
}

/**
 * Computes responsive Bento grid span, height, padding, and description visibility
 * for the homepage Technology Ecosystem (`home.ecosystem`) 6-col desktop / 2-col mobile grid.
 *
 * - 7 items: Row 1 = [3, 3] (feature), Row 2 = [2, 2, 2], Row 3 = [2, 4] (last tile expands to fill).
 * - 8 items: Row 1 = [3, 3] (feature), Row 2 = [2, 2, 2], Row 3 = [2, 2, 2].
 * - 6 items: Row 1 = [3, 3] (feature), Row 2 = [3, 3], Row 3 = [3, 3].
 */
export function getEcosystemBentoTileLayout(
  index: number,
  total: number
): EcosystemBentoTileLayout {
  if (total <= 3) {
    return {
      variant: 'feature',
      colSpanClass:
        total === 2 ? 'col-span-2 lg:col-span-3' : 'col-span-2 lg:col-span-2',
      minHeightClass: 'min-h-[240px] sm:min-h-[282px] xl:min-h-[310px]',
      paddingClass: 'p-6 sm:p-7',
      showDescription: true,
    };
  }

  // First two spotlight tiles (e.g., AI & BIM)
  if (index < 2) {
    return {
      variant: 'feature',
      colSpanClass: 'col-span-2 lg:col-span-3',
      minHeightClass: 'min-h-[228px] sm:min-h-[282px] xl:min-h-[310px]',
      paddingClass: 'p-5 sm:p-7',
      showDescription: true,
    };
  }

  // Exact 6 items -> balanced 3 rows × 2 tiles
  if (total === 6) {
    return {
      variant: 'compact',
      colSpanClass: 'col-span-1 lg:col-span-3',
      minHeightClass: 'min-h-[190px] xl:min-h-[202px]',
      paddingClass: 'p-4 sm:p-6',
      showDescription: true,
    };
  }

  const remaining = total - 2;
  const isLast = index === total - 1;

  // Remaining count leaves 2 tiles on the final row (e.g., total = 4 or 7 or 10) -> last expands to span 4
  if (isLast && remaining % 3 === 2) {
    return {
      variant: 'wide',
      colSpanClass: 'col-span-2 lg:col-span-4',
      minHeightClass: 'min-h-[190px] xl:min-h-[202px]',
      paddingClass: 'p-5 sm:p-6',
      showDescription: true,
    };
  }

  // Remaining count leaves 1 orphan tile on the final row (e.g., total = 9) -> last spans full row
  if (isLast && total > 6 && remaining % 3 === 1) {
    return {
      variant: 'wide',
      colSpanClass: 'col-span-2 lg:col-span-6',
      minHeightClass: 'min-h-[190px] xl:min-h-[202px]',
      paddingClass: 'p-5 sm:p-6',
      showDescription: true,
    };
  }

  return {
    variant: 'compact',
    colSpanClass: 'col-span-1 lg:col-span-2',
    minHeightClass: 'min-h-[190px] xl:min-h-[202px]',
    paddingClass: 'p-4 sm:p-6',
    showDescription: false,
  };
}

/**
 * Semantic check for sustainability / Net Zero tiles to apply the subtle emerald photo scrim.
 */
export function isSustainabilityEcosystemItem(item: {
  id?: string;
  title?: string;
  badge?: string;
}): boolean {
  const id = (item.id ?? '').toLowerCase();
  if (id.includes('net-zero') || id.includes('sustain')) return true;
  const text = `${item.title ?? ''} ${item.badge ?? ''}`;
  return /bền vững|sustain|xanh|green|net\s*zero/i.test(text);
}
