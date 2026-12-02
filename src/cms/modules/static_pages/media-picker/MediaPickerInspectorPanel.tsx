import React, { useEffect, useState } from 'react';
import { Check, Copy, Folder, Loader2, Save, Scissors } from 'lucide-react';
import type { MediaAsset, MediaFolder } from '@/features/media/types';
import type { CmsLocale } from '../../../data/CmsDataSource';
import { updateMediaMetadataAction } from '@/features/media/server/actions';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import {
  formatMediaFileSize,
  getSelectedMediaValue,
  MEDIA_FOLDER_ALL,
} from './mediaPickerUtils';

interface MediaPickerInspectorPanelProps {
  asset: MediaAsset | undefined;
  folders: MediaFolder[];
  selectedVariantId: string;
  locale: CmsLocale;
  onSelectVariant: (variantId: string) => void;
  onOpenCrop: (asset: MediaAsset) => void;
  onAssetUpdated: () => Promise<void> | void;
}

export const MediaPickerInspectorPanel: React.FC<MediaPickerInspectorPanelProps> = ({
  asset,
  folders,
  selectedVariantId,
  locale,
  onSelectVariant,
  onOpenCrop,
  onAssetUpdated,
}) => {
  const [title, setTitle] = useState('');
  const [altText, setAltText] = useState('');
  const [folderId, setFolderId] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!asset) return;
    setTitle(asset.title);
    setAltText(asset.alt_text || '');
    setFolderId(asset.folder_id || '');
    setSaveMessage('');
    setSaveError('');
    setCopied(false);
  }, [asset?.id, asset?.title, asset?.alt_text, asset?.folder_id]);

  if (!asset) {
    return (
      <aside className="hidden w-72 shrink-0 flex-col items-center justify-center border-l border-slate-200 bg-slate-50/50 p-6 text-center dark:border-slate-800 dark:bg-slate-950/30 lg:flex">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Chọn một ảnh để xem chi tiết
        </p>
        <p className="mt-1 text-[11px] text-slate-400">
          Bạn có thể chỉnh nhanh tiêu đề, Alt SEO, đổi thư mục, chọn bản cắt hoặc cắt ảnh trực tiếp tại đây.
        </p>
      </aside>
    );
  }

  const readyVariants = (asset.variants ?? []).filter((v) => v.status === 'ready');
  const activeVariant =
    selectedVariantId !== 'original'
      ? readyVariants.find((v) => v.id === selectedVariantId)
      : undefined;

  const previewUrl = activeVariant?.url || asset.url;
  const displayWidth = activeVariant?.width ?? asset.width;
  const displayHeight = activeVariant?.height ?? asset.height;
  const displaySizeKb = activeVariant?.file_size_kb ?? asset.file_size_kb;
  const assignableFolders = folders.filter((f) => f.id !== MEDIA_FOLDER_ALL);

  const isDirty =
    title.trim() !== asset.title ||
    altText.trim() !== (asset.alt_text || '') ||
    folderId !== (asset.folder_id || '');

  const handleCopyLink = async () => {
    const permanentUrl = getSelectedMediaValue(asset, 'url', activeVariant ? activeVariant.id : 'original');
    try {
      await navigator.clipboard.writeText(permanentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setSaveError('Tiêu đề ảnh không được để trống.');
      return;
    }

    setIsSaving(true);
    setSaveError('');
    setSaveMessage('');
    try {
      await updateMediaMetadataAction(asset.id, {
        locale,
        title: title.trim(),
        description: asset.description ?? null,
        altText: altText.trim(),
        caption: asset.caption ?? null,
        creditAuthor: asset.credit_author ?? null,
        licenseType: asset.license_type ?? null,
        licenseExpiry: asset.license_expiry ?? null,
        tags: asset.tags ?? [],
        folderId: folderId ? Number(folderId) : null,
      });
      setSaveMessage('Đã lưu thông tin ảnh.');
      await onAssetUpdated();
    } catch (err) {
      setSaveError(sanitizeCmsErrorMessage(err, 'Không thể cập nhật thông tin ảnh.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <aside className="hidden w-80 shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/30 lg:flex">
      {/* Preview */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800">
          <img
            src={previewUrl}
            alt={altText || title}
            className="h-full w-full object-contain"
          />
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="font-mono">
            {displayWidth && displayHeight ? `${displayWidth} × ${displayHeight} px` : 'Ảnh'}
          </span>
          <span className="font-mono font-semibold">{formatMediaFileSize(displaySizeKb)}</span>
        </div>
      </div>

      {/* Quick Utilities */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onOpenCrop(asset)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:border-orange-300 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 transition-colors cursor-pointer"
        >
          <Scissors className="h-3.5 w-3.5" />
          <span>Cắt ảnh</span>
        </button>
        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:border-orange-300 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 transition-colors cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Đã chép' : 'Chép link'}</span>
        </button>
      </div>

      {/* Variant Selector */}
      {readyVariants.length > 0 && (
        <div className="mt-4 space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Phiên bản sử dụng
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSelectVariant('original')}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                !activeVariant
                  ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              Ảnh gốc
            </button>
            {readyVariants.map((variant) => {
              const selected = activeVariant?.id === variant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => onSelectVariant(variant.id)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {variant.preset_name} · {variant.format.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Inline Metadata Form */}
      <form onSubmit={handleSaveMetadata} className="mt-4 space-y-3 border-t border-slate-200 pt-3.5 dark:border-slate-800">
        <div className="space-y-1">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Tiêu đề ảnh
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setSaveMessage('');
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Mô tả thay thế (Alt SEO)
          </label>
          <input
            type="text"
            value={altText}
            onChange={(e) => {
              setAltText(e.target.value);
              setSaveMessage('');
            }}
            placeholder="Mô tả nội dung ảnh..."
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="space-y-1">
          <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <Folder className="h-3 w-3 text-slate-400" />
            <span>Thư mục</span>
          </label>
          <select
            value={folderId}
            onChange={(e) => {
              setFolderId(e.target.value);
              setSaveMessage('');
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white cursor-pointer"
          >
            <option value="">Chưa phân loại</option>
            {assignableFolders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.name}
              </option>
            ))}
          </select>
        </div>

        {saveError && <p className="text-[11px] font-semibold text-red-600">{saveError}</p>}
        {saveMessage && <p className="text-[11px] font-semibold text-emerald-600">{saveMessage}</p>}

        {isDirty && (
          <button
            type="submit"
            disabled={isSaving}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>Lưu thông tin</span>
          </button>
        )}
      </form>
    </aside>
  );
};
