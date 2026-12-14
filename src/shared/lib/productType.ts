/**
 * Canonical classification of CIC public products by `cic_products_types.id`,
 * bilingual type label, or fallback product name keywords.
 */
export const PRODUCT_TYPE_IDS = {
  software: 1,
  equipment: 2,
  integratedSolution: 5,
  other: 6,
} as const;

function normalizeClassificationText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

const EQUIPMENT_TYPE_KEYWORDS = [
  'thiet bi',
  'device',
  'devices',
  'equipment',
  'hardware',
];

const EQUIPMENT_NAME_KEYWORDS = [
  'ro bot',
  'robot',
  'thiet bi',
  'may',
  'cam bien',
  'sensor',
  'scanner',
  'device',
  'equipment',
  'chum',
  'pet',
];

export function isEquipmentProduct(product: {
  productTypeId?: number | null;
  productType?: string | null;
  name?: string | null;
}): boolean {
  if (product.productTypeId != null && Number.isFinite(Number(product.productTypeId))) {
    return Number(product.productTypeId) === PRODUCT_TYPE_IDS.equipment;
  }

  const rawType = product.productType?.trim();
  if (rawType) {
    const normalizedType = normalizeClassificationText(rawType);
    return EQUIPMENT_TYPE_KEYWORDS.some((kw) => normalizedType.includes(kw));
  }

  const normalizedName = normalizeClassificationText(product.name ?? '');
  if (!normalizedName) return false;
  return EQUIPMENT_NAME_KEYWORDS.some((kw) => normalizedName.includes(kw));
}
