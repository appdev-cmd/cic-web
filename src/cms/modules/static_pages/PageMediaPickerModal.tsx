import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Image as ImageIcon,
  Link2,
  Loader2,
  PlayCircle,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CmsButton } from '../../components/ui/CmsButton';
import type { CmsMediaPickerItem } from '../../data/MediaPickerDataSource';
import type { CmsLocale } from '../../data/CmsDataSource';
import { getMediaPickerItemsAction, uploadMediaAction } from '@/features/media/server/actions';
import { useDialogA11y } from '../activity_logs_trash/useDialogA11y';
import { normalizeMediaUrl } from '@/shared/lib/content';
import { resolveAllowedVideoEmbedSrc } from '@/shared/lib/rich-text-embeds';

interface PageMediaPickerModalProps {
  currentId: string;
  onClose: () => void;
  onConfirm: (mediaId: string) => void;
  images?: CmsMediaPickerItem[];
  returnValue?: 'id' | 'url';
  locale?: CmsLocale;
}

const legacyMockImageAliases: Record<string, string> = {
  media_home_social: 'ast_08',
  media_hero_01: 'ast_01',
  media_hero_02: 'ast_04',
  media_home_intro: 'ast_12',
  media_about_hero: 'ast_03',
  media_about_overview: 'ast_12',
  media_award_01: 'ast_06',
  media_award_02: 'ast_08',
  media_award_03: 'ast_10',
};

const DIRECT_VIDEO_REGEX = /\.(mp4|webm|ogg)(\?.*)?$/i;

function isCustomExternalUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('/api/media/')) return true;
  return false;
}

function validateMediaLink(
  raw: string
): { ok: true; value: string; error?: string } | { ok: false; error: string; value?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Vui lòng dán đường dẫn ảnh hoặc video YouTube.' };
  }
  if (/^(javascript|vbscript|data:text\/html):/i.test(trimmed)) {
    return { ok: false, error: 'Đường dẫn không hợp lệ hoặc không an toàn.' };
  }
  const embedSrc = resolveAllowedVideoEmbedSrc(trimmed);
  if (embedSrc) {
    return { ok: true, value: trimmed };
  }
  if (/^(https?:\/\/|\/)/i.test(trimmed)) {
    return { ok: true, value: trimmed };
  }
  return {
    ok: false,
    error: 'Đường dẫn phải bắt đầu bằng https://, http:// hoặc / (ví dụ: https://... hoặc link YouTube).',
  };
}

/** Compatibility default for modules not migrated to an injected Media data source yet. */
export const pageBuilderImages: CmsMediaPickerItem[] = [];

export function findPageBuilderImage(id: string, images: CmsMediaPickerItem[] = pageBuilderImages) {
  if (!id) return undefined;
  if (id.startsWith('data:image/')) return { id, filename: 'Ảnh tải từ máy', title: 'Ảnh tải từ máy', url: id };
  if (id.startsWith('/api/media/')) {
    const assetId = id.replace('/api/media/', '').split('?')[0];
    const match = images.find((asset) => asset.id === assetId);
    if (match) return { ...match, url: id };
    return { id, filename: 'Ảnh Media', title: 'Ảnh Media', url: id };
  }
  if (id.startsWith('/') || id.startsWith('http://') || id.startsWith('https://')) {
    const filename = id.split('/').pop()?.split('?')[0] || id;
    return { id, filename, title: filename, url: id };
  }
  const resolvedId = legacyMockImageAliases[id] ?? id;
  return images.find((asset) => asset.id === resolvedId || asset.url === resolvedId);
}

function getSelectedMediaValue(asset: CmsMediaPickerItem, returnValue: 'id' | 'url') {
  if (returnValue === 'id' && !asset.id.startsWith('uploaded_')) {
    return asset.id;
  }
  if (asset.id.startsWith('uploaded_') || asset.url.startsWith('data:')) {
    return asset.url;
  }
  return `/api/media/${asset.id}`;
}

export const PageMediaPickerModal: React.FC<PageMediaPickerModalProps> = ({
  currentId,
  onClose,
  onConfirm,
  images: _images = pageBuilderImages,
  returnValue = 'id',
  locale = 'vi',
}) => {
  const [activeTab, setActiveTab] = useState<'library' | 'url'>(() =>
    isCustomExternalUrl(currentId) ? 'url' : 'library'
  );
  const [query, setQuery] = useState('');
  const [images, setImages] = useState<CmsMediaPickerItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const [externalUrl, setExternalUrl] = useState(() =>
    isCustomExternalUrl(currentId) ? currentId.trim() : ''
  );
  const [urlError, setUrlError] = useState('');
  const [previewImgBroken, setPreviewImgBroken] = useState(false);

  const dialogRef = useDialogA11y(true, onClose);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    void getMediaPickerItemsAction(locale)
      .then((items) => {
        if (active) {
          setImages(items);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setUploadError('Không thể tải Thư viện Media.');
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [locale]);

  const allImages = images;
  const initialAsset = images.find((asset) => asset.id === currentId || asset.url === currentId);
  const [selectedId, setSelectedId] = useState(initialAsset?.id ?? legacyMockImageAliases[currentId] ?? currentId);
  const options = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return allImages.filter(
      (asset) =>
        !normalized ||
        asset.title.toLowerCase().includes(normalized) ||
        asset.filename.toLowerCase().includes(normalized)
    );
  }, [allImages, query]);
  const selectedAsset = allImages.find((asset) => asset.id === selectedId);

  const trimmedExternalUrl = externalUrl.trim();
  const detectedEmbedSrc = useMemo(
    () => (trimmedExternalUrl ? resolveAllowedVideoEmbedSrc(trimmedExternalUrl) : null),
    [trimmedExternalUrl]
  );
  const isDirectVideo = useMemo(
    () => Boolean(trimmedExternalUrl && !detectedEmbedSrc && DIRECT_VIDEO_REGEX.test(trimmedExternalUrl)),
    [trimmedExternalUrl, detectedEmbedSrc]
  );
  const previewImageSrc = useMemo(() => {
    if (!trimmedExternalUrl || detectedEmbedSrc || isDirectVideo) return '';
    if (/^(https?:\/\/|\/)/i.test(trimmedExternalUrl)) {
      return normalizeMediaUrl(trimmedExternalUrl);
    }
    return '';
  }, [trimmedExternalUrl, detectedEmbedSrc, isDirectVideo]);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const isImage = file.type.startsWith('image/') || file.name.toLowerCase().endsWith('.ico');
    if (!isImage) return setUploadError('Vui lòng chọn đúng định dạng ảnh.');
    if (file.size > 10 * 1024 * 1024) return setUploadError('Ảnh không được vượt quá 10 MB.');

    setIsUploading(true);
    setUploadError('');
    try {
      const form = new FormData();
      form.set('file', file);
      form.set('locale', locale);
      form.set('title', file.name.replace(/\.[^.]+$/, ''));
      form.set('altText', '');
      const created = await uploadMediaAction(form);
      const live = await getMediaPickerItemsAction(locale);
      setImages(live);
      setSelectedId(created.id);
      setActiveTab('library');
      setUploadError('');
    } catch (error) {
      setUploadError(sanitizeCmsErrorMessage(error, 'Không thể tải ảnh lên.'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmUrl = () => {
    const checked = validateMediaLink(externalUrl);
    if (!checked.ok) {
      setUrlError(checked.error);
      return;
    }
    onConfirm(checked.value);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Đóng modal" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Chọn ảnh"
        tabIndex={-1}
        className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              Chọn ảnh hoặc dán link Media
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tải ảnh từ máy, chọn trong Thư viện Media hoặc dán trực tiếp link ảnh / video YouTube.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Source Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50/70 px-5 pt-2.5 dark:border-slate-800 dark:bg-slate-900/60">
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`inline-flex items-center gap-2 rounded-t-xl border-b-2 px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'library'
                ? 'border-orange-600 bg-white text-orange-600 dark:bg-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            <span>Thư viện &amp; Tải lên</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('url')}
            className={`inline-flex items-center gap-2 rounded-t-xl border-b-2 px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'url'
                ? 'border-orange-600 bg-white text-orange-600 dark:bg-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            <Link2 className="h-4 w-4" />
            <span>Dán link ảnh / YouTube</span>
          </button>
        </div>

        {activeTab === 'library' ? (
          <>
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="flex flex-col gap-3 sm:flex-row">
                <label
                  className={`flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-orange-500 ${
                    isUploading
                      ? 'bg-orange-500/80 cursor-not-allowed pointer-events-none'
                      : 'bg-orange-600 hover:bg-orange-700'
                  }`}
                >
                  {isUploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                  <span>{isUploading ? 'Đang tải tệp lên...' : 'Tải ảnh từ máy'}</span>
                  <input
                    type="file"
                    accept="image/*,.ico"
                    disabled={isUploading}
                    onChange={handleUpload}
                    className="sr-only"
                  />
                </label>
                <div className="relative flex flex-1 items-center">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                    <Search className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Tìm theo tên ảnh hoặc tên file..."
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-base outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 sm:text-sm"
                  />
                </div>
              </div>
              {uploadError && (
                <p className="mt-2 text-xs font-semibold text-red-600" role="alert">
                  {uploadError}
                </p>
              )}
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3 lg:grid-cols-4">
              {isLoading ? (
                <div className="col-span-full flex flex-col items-center justify-center py-20 text-slate-500 dark:text-slate-400">
                  <Loader2 className="size-8 animate-spin text-orange-600 mb-3" />
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Đang tải thư viện ảnh...
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Vui lòng chờ trong giây lát</p>
                </div>
              ) : options.length === 0 ? (
                <div className="col-span-full flex flex-col items-center justify-center py-16 text-center text-slate-500 dark:text-slate-400">
                  <ImageIcon className="h-10 w-10 text-slate-300 dark:text-slate-600 mb-2" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Không tìm thấy ảnh phù hợp.
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Thử đổi từ khóa tìm kiếm, tải ảnh mới hoặc chuyển sang tab Dán link ảnh / YouTube.
                  </p>
                </div>
              ) : (
                options.map((asset) => {
                  const selected = selectedId === asset.id;
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => setSelectedId(asset.id)}
                      className={`overflow-hidden rounded-xl border-2 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-orange-500 ring-2 ring-orange-100 dark:ring-orange-950/50'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                      }`}
                    >
                      <span className="relative block aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                        <img
                          src={asset.thumbnail_url ?? asset.url}
                          alt={asset.title}
                          className="h-full w-full object-cover"
                        />
                        {selected && (
                          <span className="absolute right-2 top-2 rounded-full bg-orange-600 p-1 text-white shadow-sm">
                            <Check className="h-4 w-4" />
                          </span>
                        )}
                      </span>
                      <span className="block p-3">
                        <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {asset.title}
                        </span>
                        <span className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-500">
                          <ImageIcon className="h-3 w-3" />
                          {asset.filename}
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Đường dẫn ảnh hoặc Video (URL)
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Link2 className="h-4 w-4" />
                </div>
                <input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => {
                    setExternalUrl(e.target.value);
                    setUrlError('');
                    setPreviewImgBroken(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleConfirmUrl();
                    }
                  }}
                  placeholder="https://www.cic.com.vn/images/... hoặc https://www.youtube.com/watch?v=..."
                  className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {externalUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setExternalUrl('');
                      setUrlError('');
                      setPreviewImgBroken(false);
                    }}
                    aria-label="Xóa đường dẫn"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Hỗ trợ link ảnh trực tiếp (<code>.jpg</code>, <code>.png</code>, <code>.webp</code>, <code>/images/...</code>), link video <strong>YouTube / Vimeo</strong> hoặc file <code>.mp4</code>.
              </p>
              {urlError && (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-red-600" role="alert">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{urlError}</span>
                </p>
              )}
            </div>

            {/* Live Media Preview */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Xem trước trực tiếp
                </span>
                {detectedEmbedSrc && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-600 border border-red-200">
                    <PlayCircle className="h-3.5 w-3.5" />
                    Video YouTube / Vimeo
                  </span>
                )}
                {isDirectVideo && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-600 border border-blue-200">
                    <PlayCircle className="h-3.5 w-3.5" />
                    Video trực tiếp
                  </span>
                )}
                {previewImageSrc && !previewImgBroken && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Hình ảnh
                  </span>
                )}
              </div>

              {detectedEmbedSrc ? (
                <div className="mx-auto max-w-2xl aspect-video overflow-hidden rounded-xl bg-black shadow-sm">
                  <iframe
                    src={detectedEmbedSrc}
                    title="Xem trước Video"
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : isDirectVideo ? (
                <div className="mx-auto max-w-2xl aspect-video overflow-hidden rounded-xl bg-black shadow-sm">
                  <video
                    src={normalizeMediaUrl(trimmedExternalUrl)}
                    controls
                    muted
                    playsInline
                    className="h-full w-full object-contain"
                  />
                </div>
              ) : previewImageSrc ? (
                <div className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  {previewImgBroken ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
                      <AlertCircle className="mb-2 h-8 w-8 text-amber-500" />
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Không tải được ảnh xem trước từ đường dẫn này.
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Hãy kiểm tra lại link có đúng link ảnh trực tiếp hay không.
                      </p>
                    </div>
                  ) : (
                    <img
                      src={previewImageSrc}
                      alt="Xem trước ảnh từ URL"
                      onError={() => setPreviewImgBroken(true)}
                      className="max-h-72 w-full object-contain bg-slate-100 dark:bg-slate-800"
                    />
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-14 text-center text-slate-400 dark:border-slate-700">
                  <Link2 className="mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-medium">
                    Dán link ảnh hoặc link YouTube vào ô phía trên để xem trước ngay tại đây.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {Boolean(currentId) && (
              <button
                type="button"
                onClick={() => {
                  onConfirm('');
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl border border-red-200 dark:border-red-900/50 transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Gỡ bỏ ảnh đang dùng</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 justify-end">
            <CmsButton variant="secondary" onClick={onClose}>
              Hủy
            </CmsButton>
            {activeTab === 'url' ? (
              <CmsButton disabled={!trimmedExternalUrl} onClick={handleConfirmUrl}>
                Dùng đường dẫn này
              </CmsButton>
            ) : (
              <CmsButton
                disabled={!selectedAsset}
                onClick={() => {
                  if (selectedAsset) onConfirm(getSelectedMediaValue(selectedAsset, returnValue));
                  onClose();
                }}
              >
                Dùng ảnh đã chọn
              </CmsButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
