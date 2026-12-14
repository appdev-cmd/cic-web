import { buildProductDownloadHref, isInternalDownloadUrl } from '@/shared/lib/productDownloads';

const STORAGE_KEY_PREFIX = 'cic_product_dl_unlocked:';

export function isProductDownloadUnlocked(productId: number | string | null | undefined): boolean {
  if (typeof window === 'undefined' || productId == null) return false;
  const key = `${STORAGE_KEY_PREFIX}${String(productId).trim()}`;
  try {
    return window.sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function markProductDownloadUnlocked(productId: number | string | null | undefined): void {
  if (typeof window === 'undefined' || productId == null) return;
  const key = `${STORAGE_KEY_PREFIX}${String(productId).trim()}`;
  try {
    window.sessionStorage.setItem(key, '1');
  } catch {
    // Ignore storage quota/private mode errors
  }
}

export function triggerBrowserFileDownload(rawUrl: string, fileName?: string): boolean {
  if (typeof document === 'undefined') return false;
  const href = buildProductDownloadHref(rawUrl);
  if (!href) return false;

  const link = document.createElement('a');
  link.href = href;
  if (isInternalDownloadUrl(href)) {
    link.download = (fileName || 'download').trim();
  } else {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
