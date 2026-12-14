export type NewsCategoryGroup =
  | 'company'
  | 'specialty'
  | 'international'
  | 'recruitment'
  | 'promotion'
  | 'shareholder'
  | 'other';

function normalizeToken(value: string | null | undefined): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const SHAREHOLDER_ALIASES = new Set([
  'shareholder',
  'quan-he-co-dong',
  'thong-bao-co-dong',
  'bao-cao-thuong-nien',
  'dieu-le-cong-ty',
  'bao-cao-tai-chinh',
  'investor-relations',
  'notices-investor',
  'annual-report',
  'charter-of-company',
  'financial-statements',
  '11',
  '12',
  '13',
  '14',
  '15',
]);

/** Maps real PostgreSQL news category aliases/IDs/names and legacy keys to canonical groups. */
export function resolveNewsCategoryGroup(
  categoryOrAlias?: string | null,
  categoryName?: string | null
): NewsCategoryGroup {
  const alias = normalizeToken(categoryOrAlias);
  const name = normalizeToken(categoryName);

  if (
    SHAREHOLDER_ALIASES.has(alias) ||
    alias.includes('co-dong') ||
    alias.includes('bao-cao') ||
    alias.includes('dieu-le') ||
    alias.includes('shareholder') ||
    alias.includes('investor') ||
    name.includes('co dong') ||
    name.includes('bao cao') ||
    name.includes('dieu le') ||
    name.includes('investor')
  ) {
    return 'shareholder';
  }
  if (alias === 'company' || alias === 'tin-cong-ty' || alias === '7') {
    return 'company';
  }
  if (alias === 'specialty' || alias === 'tin-chuyen-nganh' || alias === '8') {
    return 'specialty';
  }
  if (alias === 'promotion' || alias === 'tin-khuyen-mai' || alias === '9') {
    return 'promotion';
  }
  if (alias === 'recruitment' || alias === 'tin-tuyen-dung' || alias === '10') {
    return 'recruitment';
  }
  if (alias === 'international' || alias === 'tin-quoc-te' || alias.includes('quoc-te')) {
    return 'international';
  }
  return 'other';
}

export function isShareholderCategory(
  categoryOrAlias?: string | null,
  categoryName?: string | null
): boolean {
  return resolveNewsCategoryGroup(categoryOrAlias, categoryName) === 'shareholder';
}
