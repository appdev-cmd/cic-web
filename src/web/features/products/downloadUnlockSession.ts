export interface TriggerDownloadOptions {
  openInNewTab?: boolean;
  fileName?: string;
}

/**
 * Triggers a browser download against the server-gated download URL without exposing raw storage paths.
 */
export function triggerProductDownload(
  downloadUrl: string,
  options: TriggerDownloadOptions = {},
): boolean {
  if (typeof document === 'undefined') return false;
  const href = downloadUrl.trim();
  if (!href) return false;

  const link = document.createElement('a');
  link.href = href;
  if (options.openInNewTab) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  } else {
    link.download = (options.fileName || 'download').trim();
  }
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
