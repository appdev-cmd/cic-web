import { isEquipmentProduct } from './productType';

export interface ProductDownloadDocument {
  id: string;
  name: string;
  size?: string;
  url: string;
}

export interface PublicProductDocumentRef {
  id: string;
  name: string;
  size?: string;
}

const DANGEROUS_PROTOCOL_RE = /^(?:javascript|data|vbscript):/i;
const CIC_LOCAL_URL_RE = /^https?:\/\/cic\.local(?:[:/]|$)/i;
const PHP_EXTENSION_RE = /\.php(?:[?#]|$)/i;
const CIC_LEGACY_IMAGE_URL_RE = /^https?:\/\/(?:www\.)?cic\.com\.vn(\/images\/.*)$/i;
const INTERNAL_STATIC_PREFIX_RE = /^\/?(images|uploads|upload_images)\/(.*)$/i;
const PROTOCOL_LESS_DOMAIN_RE = /^(?:(w{3,}\.[a-z0-9.-]+\.[a-z]{2,})|([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?=\/)))(:\d+)?(\/.*)?$/i;
const KNOWN_FILE_EXT_TLD_RE = /\.(?:pdf|doc|docx|xls|xlsx|ppt|pptx|zip|rar|7z|png|jpe?g|webp|gif|svg|exe|msi|php|txt|csv|html?)$/i;

/**
 * Normalizes a product document/installer URL from legacy DB rows or CMS input.
 * Returns `''` for empty, unsafe, legacy `cic.local`, `.php`, or bare un-uploaded filenames.
 */
export function normalizeProductDownloadUrl(value: unknown): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (DANGEROUS_PROTOCOL_RE.test(raw) || CIC_LOCAL_URL_RE.test(raw)) return '';
  if (PHP_EXTENSION_RE.test(raw)) return '';

  let normalized = raw;

  if (normalized.startsWith('//')) {
    normalized = `https:${normalized}`;
  }

  const cicImageMatch = normalized.match(CIC_LEGACY_IMAGE_URL_RE);
  if (cicImageMatch) {
    normalized = cicImageMatch[1];
  } else if (normalized.startsWith('/api/media/') || normalized.startsWith('api/media/')) {
    normalized = normalized.startsWith('/') ? normalized : `/${normalized}`;
  } else {
    const internalMatch = normalized.match(INTERNAL_STATIC_PREFIX_RE);
    if (internalMatch) {
      normalized = `/${internalMatch[1].toLowerCase()}/${internalMatch[2].replace(/^\/+/, '')}`;
    } else if (!/^https?:\/\//i.test(normalized) && !normalized.startsWith('/')) {
      const domainMatch = normalized.match(PROTOCOL_LESS_DOMAIN_RE);
      const rawHost = domainMatch?.[1] || domainMatch?.[2] || '';
      if (!domainMatch || !rawHost || KNOWN_FILE_EXT_TLD_RE.test(rawHost)) {
        return '';
      }
      const fixedHost = rawHost.toLowerCase().replace(/^w{4,}\./, 'www.');
      const port = domainMatch[3] ?? '';
      const rest = domainMatch[4] ?? '';
      normalized = `https://${fixedHost}${port}${rest}`;
    }
  }

  if (PHP_EXTENSION_RE.test(normalized)) return '';

  if (normalized.startsWith('/')) {
    if (
      normalized.startsWith('/images/') ||
      normalized.startsWith('/uploads/') ||
      normalized.startsWith('/upload_images/') ||
      normalized.startsWith('/api/media/')
    ) {
      return normalized;
    }
    return '';
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    if (parsed.hostname.toLowerCase() === 'cic.local') return '';
    if (PHP_EXTENSION_RE.test(parsed.pathname)) return '';
    parsed.hostname = parsed.hostname.toLowerCase().replace(/^w{4,}\./, 'www.');
    return parsed.toString();
  } catch {
    return '';
  }
}

export function isInternalDownloadUrl(url: string): boolean {
  return /^\/(?:api\/media|images|uploads)\//.test(url);
}

/**
 * Returns a download-ready URL: appends `download=1` on internal `/api/media/`,
 * `/images/`, and `/uploads/` paths while leaving external URLs intact.
 */
export function buildProductDownloadHref(url: string): string {
  const normalized = normalizeProductDownloadUrl(url);
  if (!normalized) return '';
  if (!isInternalDownloadUrl(normalized)) return normalized;

  const [basePart, hashPart] = normalized.split('#');
  const [pathname, queryString] = basePart.split('?');
  const params = new URLSearchParams(queryString ?? '');
  params.set('download', '1');
  const rebuilt = `${pathname}?${params.toString()}`;
  return hashPart ? `${rebuilt}#${hashPart}` : rebuilt;
}

/**
 * Builds the Level 2 gated product download endpoint URL using only product ID & document slot ID.
 */
export function buildProductDownloadApiUrl(productId: number | string, docId: string): string {
  return `/api/products/${encodeURIComponent(String(productId).trim())}/download?doc=${encodeURIComponent(docId.trim())}`;
}

function firstNonEmptyUrl(...candidates: unknown[]): string {
  for (const candidate of candidates) {
    const normalized = normalizeProductDownloadUrl(candidate);
    if (normalized) return normalized;
  }
  return '';
}

/**
 * Extracts normalized, deduplicated downloadable documents with deterministic slot IDs
 * from a `cic_products` DB or CMS preview row.
 */
export function extractProductDownloadDocuments(
  row: Record<string, unknown>,
  locale: 'vi' | 'en' = 'vi',
): ProductDownloadDocument[] {
  const documents: ProductDownloadDocument[] = [];
  const seen = new Set<string>();

  const pushDocument = (id: string, name: string, url: string) => {
    const cleanName = name.trim();
    const cleanUrl = normalizeProductDownloadUrl(url);
    if (!cleanName || !cleanUrl) return;
    const dedupeKey = `${cleanName.toLowerCase()}::${cleanUrl}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    documents.push({ id, name: cleanName, url: cleanUrl });
  };

  const catalogueUrl = firstNonEmptyUrl(row.link_catalogue, row.file_price);
  if (catalogueUrl) {
    const catalogueName =
      String(row.file_catalogue ?? '').trim() ||
      (locale === 'en' ? 'Price list & Catalogue' : 'Báo giá & Catalogue');
    pushDocument('catalogue', catalogueName, catalogueUrl);
  }

  const driverUrl = firstNonEmptyUrl(row.link_driver, row.file_driver);
  if (driverUrl) {
    const driverName =
      String(row.file_driver_name ?? '').trim() ||
      (locale === 'en' ? 'Driver & Dongle' : 'Bộ cài Driver / Khóa cứng');
    pushDocument('driver', driverName, driverUrl);
  }

  for (let position = 1; position <= 6; position += 1) {
    const url = firstNonEmptyUrl(row[`link_download${position}`], row[`file_download${position}`]);
    if (!url) continue;
    const rawName = String(row[`file_name${position}`] ?? '').trim();
    const fallbackName = locale === 'en' ? `Document ${position}` : `Tài liệu ${position}`;
    pushDocument(`file-${position}`, rawName || fallbackName, url);
  }

  return documents;
}

/** Strips sensitive raw URLs before sending product document metadata to public catalog/detail pages. */
export function toPublicProductDocumentRefs(
  docs: readonly ProductDownloadDocument[],
): PublicProductDocumentRef[] {
  return docs.map(({ id, name, size }) => ({
    id,
    name,
    ...(size ? { size } : {}),
  }));
}

export function hasProductDownloadDocuments(product: {
  documents?: ReadonlyArray<{ id?: string; name?: string; url?: string }> | null;
}): boolean {
  if (!Array.isArray(product.documents) || product.documents.length === 0) return false;
  return product.documents.some(
    (doc) =>
      Boolean(doc?.name?.trim()) &&
      (Boolean(doc?.id?.trim()) || Boolean(normalizeProductDownloadUrl(doc?.url))),
  );
}

export function canShowProductDownloadAction(product: {
  productTypeId?: number | null;
  productType?: string | null;
  name?: string | null;
  documents?: ReadonlyArray<{ id?: string; name?: string; url?: string }> | null;
}): boolean {
  return !isEquipmentProduct(product) && hasProductDownloadDocuments(product);
}
