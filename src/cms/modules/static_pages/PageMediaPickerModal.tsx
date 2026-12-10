import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Image as ImageIcon, Link2, Trash2, X } from 'lucide-react';
import { CmsButton } from '../../components/ui/CmsButton';
import type { CmsMediaPickerItem } from '../../data/MediaPickerDataSource';
import type { CmsLocale } from '../../data/CmsDataSource';
import type { MediaAsset, MediaFolder } from '@/features/media/types';
import { matchesDefaultMediaFolderAlias, type MediaDefaultFolderKey } from '@/features/media/folderAliases';
import { getMediaPickerWorkspaceAction, uploadMediaAction } from '@/features/media/server/actions';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { useDialogA11y } from '../activity_logs_trash/useDialogA11y';
import { AssetCropEditor } from '../media/AssetCropEditor';
import type { PageBuilderMediaSpec } from './pageBuilderMediaSpecs';
import {
  filterAndSortMediaAssets,
  findPageBuilderImage,
  getSelectedMediaValue,
  isCustomExternalUrl,
  MEDIA_FOLDER_ALL,
  MEDIA_FOLDER_UNASSIGNED,
  pageBuilderImages,
  parseInitialMediaSelection,
  validateMediaLink,
  type MediaSortBy,
} from './media-picker/mediaPickerUtils';
import { MediaPickerFolderSidebar } from './media-picker/MediaPickerFolderSidebar';
import { MediaPickerAssetGrid } from './media-picker/MediaPickerAssetGrid';
import { MediaPickerInspectorPanel } from './media-picker/MediaPickerInspectorPanel';
import { MediaPickerUrlPanel } from './media-picker/MediaPickerUrlPanel';

export { findPageBuilderImage, pageBuilderImages };

interface PageMediaPickerModalProps {
  currentId: string;
  onClose: () => void;
  onConfirm: (mediaId: string) => void;
  images?: CmsMediaPickerItem[];
  returnValue?: 'id' | 'url';
  locale?: CmsLocale;
  defaultFolder?: MediaDefaultFolderKey;
  recommendedSpec?: PageBuilderMediaSpec | null;
}

export const PageMediaPickerModal: React.FC<PageMediaPickerModalProps> = ({
  currentId,
  onClose,
  onConfirm,
  images: _images = pageBuilderImages,
  returnValue = 'id',
  locale = 'vi',
  defaultFolder,
  recommendedSpec,
}) => {
  const initialSelection = useMemo(() => parseInitialMediaSelection(currentId), [currentId]);

  const [activeTab, setActiveTab] = useState<'library' | 'url'>(() =>
    isCustomExternalUrl(currentId) ? 'url' : 'library'
  );
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFolderId, setSelectedFolderId] = useState<string>(MEDIA_FOLDER_ALL);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<MediaSortBy>('newest');

  const [selectedId, setSelectedId] = useState(initialSelection.assetId);
  const [selectedVariantId, setSelectedVariantId] = useState(initialSelection.variantId);
  const [croppingAssetId, setCroppingAssetId] = useState<string | null>(null);
  const { showToast } = useCmsToast();

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [externalUrl, setExternalUrl] = useState(() =>
    isCustomExternalUrl(currentId) ? currentId.trim() : ''
  );
  const [urlError, setUrlError] = useState('');

  const liveUrlValidation = useMemo(
    () => (externalUrl.trim() ? validateMediaLink(externalUrl) : null),
    [externalUrl]
  );
  const effectiveUrlError = urlError || (liveUrlValidation && !liveUrlValidation.ok ? liveUrlValidation.error : '');
  const canConfirmUrl = Boolean(liveUrlValidation?.ok);

  const dialogRef = useDialogA11y(true, onClose);

  const loadWorkspace = useCallback(async () => {
    const workspace = await getMediaPickerWorkspaceAction(locale);
    setAssets(workspace.assets);
    setFolders(workspace.folders);
    return workspace;
  }, [locale]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    void loadWorkspace()
      .then(() => {
        if (active) setIsLoading(false);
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
  }, [loadWorkspace]);

  const notifyToast = useCallback(
    (msg: string) => {
      showToast(msg, 'success');
    },
    [showToast]
  );

  const unassignedCount = useMemo(
    () => assets.filter((asset) => !asset.folder_id).length,
    [assets]
  );

  const visibleAssets = useMemo(
    () => filterAndSortMediaAssets(assets, { folderId: selectedFolderId, query, sortBy }),
    [assets, selectedFolderId, query, sortBy]
  );

  const selectedAsset = useMemo(
    () => assets.find((asset) => asset.id === selectedId),
    [assets, selectedId]
  );

  const croppingAsset = useMemo(
    () => (croppingAssetId ? assets.find((asset) => asset.id === croppingAssetId) : undefined),
    [assets, croppingAssetId]
  );

  const activeRealFolder = useMemo(() => {
    if (selectedFolderId === MEDIA_FOLDER_ALL || selectedFolderId === MEDIA_FOLDER_UNASSIGNED) {
      return null;
    }
    return folders.find((f) => f.id === selectedFolderId) ?? null;
  }, [folders, selectedFolderId]);

  const defaultTargetFolder = useMemo(
    () => (defaultFolder ? folders.find((f) => matchesDefaultMediaFolderAlias(f.code_alias, defaultFolder)) ?? null : null),
    [defaultFolder, folders]
  );

  const handleSelectAsset = (assetId: string) => {
    setSelectedId(assetId);
    setSelectedVariantId('original');
  };

  const handleUploadFile = async (file: File) => {
    const isImage = file.type.startsWith('image/') || file.name.toLowerCase().endsWith('.ico');
    if (!isImage) return setUploadError('Vui lòng chọn đúng định dạng ảnh.');
    if (file.size > 10 * 1024 * 1024) return setUploadError('Ảnh không được vượt quá 10 MB.');

    setIsUploading(true);
    setUploadError('');
    try {
      const uploadFolder = activeRealFolder ?? defaultTargetFolder;
      const form = new FormData();
      form.set('file', file);
      form.set('locale', locale);
      form.set('title', file.name.replace(/\.[^.]+$/, ''));
      form.set('altText', '');
      if (uploadFolder && /^\d+$/.test(uploadFolder.id)) {
        form.set('folderId', uploadFolder.id);
      } else if (defaultFolder) {
        form.set('folderKey', defaultFolder);
      }
      const created = await uploadMediaAction(form);
      await loadWorkspace();
      setSelectedId(created.id);
      setSelectedVariantId('original');
      setActiveTab('library');
      notifyToast(
        uploadFolder
          ? `Đã tải ảnh vào thư mục "${uploadFolder.name}".`
          : 'Đã tải ảnh lên Thư viện Media.'
      );
    } catch (error) {
      setUploadError(sanitizeCmsErrorMessage(error, 'Không thể tải ảnh lên.'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmLibraryAsset = (asset: MediaAsset, variantId = selectedVariantId) => {
    onConfirm(getSelectedMediaValue(asset, returnValue, variantId));
    onClose();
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

  const handleFolderCreated = async (newFolderId: string) => {
    await loadWorkspace();
    setSelectedFolderId(newFolderId);
    notifyToast('Đã tạo thư mục Media mới.');
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/65 p-3 sm:p-4 backdrop-blur-xs">
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Đóng modal" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Chọn ảnh"
        tabIndex={-1}
        className="relative flex h-[min(88dvh,780px)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            {croppingAsset && (
              <button
                type="button"
                onClick={() => setCroppingAssetId(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Quay lại</span>
              </button>
            )}
            <div>
              <h2 className="text-base font-bold text-slate-950 dark:text-white">
                {croppingAsset ? `Cắt ảnh: ${croppingAsset.title}` : 'Chọn ảnh hoặc dán link Media'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {croppingAsset
                  ? 'Tạo biến thể WebP theo tỉ lệ mong muốn rồi quay lại chọn ngay cho bài viết.'
                  : 'Phân loại theo thư mục, chỉnh thông tin / cắt ảnh trực tiếp hoặc dán link ảnh / YouTube.'}
              </p>
              {!croppingAsset && recommendedSpec && (
                <p className="mt-1.5 inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-800 dark:border-orange-900/50 dark:bg-orange-950/40 dark:text-orange-200">
                  Khuyên dùng: {recommendedSpec.recommendedSize} ({recommendedSpec.ratio}) — {recommendedSpec.tip}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-10 min-w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {croppingAsset ? (
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <AssetCropEditor
              asset={croppingAsset}
              locale={locale}
              canEdit={true}
              onRefreshAsset={() => void loadWorkspace()}
              onShowToast={notifyToast}
            />
          </div>
        ) : (
          <>
            {/* Source Tabs */}
            <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50/70 px-5 pt-2 dark:border-slate-800 dark:bg-slate-900/60">
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className={`inline-flex items-center gap-2 rounded-t-xl border-b-2 px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'library'
                    ? 'border-orange-600 bg-white text-orange-600 dark:bg-slate-900 dark:text-orange-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <ImageIcon className="h-4 w-4" />
                <span>{isLoading ? 'Thư viện Media...' : `Thư viện Media (${assets.length})`}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('url')}
                className={`inline-flex items-center gap-2 rounded-t-xl border-b-2 px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'url'
                    ? 'border-orange-600 bg-white text-orange-600 dark:bg-slate-900 dark:text-orange-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Link2 className="h-4 w-4" />
                <span>Dán link ảnh / YouTube</span>
              </button>
            </div>

            {activeTab === 'library' ? (
              <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                <MediaPickerFolderSidebar
                  folders={folders}
                  totalCount={assets.length}
                  unassignedCount={unassignedCount}
                  selectedFolderId={selectedFolderId}
                  locale={locale}
                  onSelectFolder={setSelectedFolderId}
                  onFolderCreated={handleFolderCreated}
                />
                <MediaPickerAssetGrid
                  assets={visibleAssets}
                  selectedId={selectedId}
                  query={query}
                  sortBy={sortBy}
                  isLoading={isLoading}
                  isUploading={isUploading}
                  uploadError={uploadError}
                  activeFolderName={activeRealFolder?.name ?? null}
                  uploadFolderName={(activeRealFolder ?? defaultTargetFolder)?.name ?? null}
                  onQueryChange={setQuery}
                  onSortChange={setSortBy}
                  onUploadFile={handleUploadFile}
                  onSelectAsset={handleSelectAsset}
                  onConfirmAsset={(asset) => handleConfirmLibraryAsset(asset, 'original')}
                />
                <MediaPickerInspectorPanel
                  asset={selectedAsset}
                  folders={folders}
                  selectedVariantId={selectedVariantId}
                  locale={locale}
                  onSelectVariant={setSelectedVariantId}
                  onOpenCrop={(asset) => setCroppingAssetId(asset.id)}
                  onAssetUpdated={async () => {
                    await loadWorkspace();
                  }}
                />
              </div>
            ) : (
              <MediaPickerUrlPanel
                externalUrl={externalUrl}
                urlError={effectiveUrlError}
                onChangeUrl={(val) => {
                  setExternalUrl(val);
                  setUrlError('');
                }}
                onSubmit={handleConfirmUrl}
              />
            )}
          </>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-800">
          {!croppingAsset && currentId ? (
            <CmsButton
              variant="danger"
              size="sm"
              leadingIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => {
                onConfirm('');
                onClose();
              }}
            >
              Gỡ bỏ media đang dùng
            </CmsButton>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            {croppingAsset ? (
              <CmsButton variant="primary" size="sm" onClick={() => setCroppingAssetId(null)}>
                Xong, quay lại chọn ảnh
              </CmsButton>
            ) : (
              <>
                <CmsButton variant="secondary" size="sm" onClick={onClose}>
                  Hủy
                </CmsButton>
                {activeTab === 'library' ? (
                  <CmsButton
                    variant="primary"
                    size="sm"
                    disabled={!selectedAsset}
                    onClick={() => {
                      if (selectedAsset) handleConfirmLibraryAsset(selectedAsset);
                    }}
                  >
                    {selectedVariantId !== 'original' ? 'Dùng bản cắt đã chọn' : 'Dùng ảnh đã chọn'}
                  </CmsButton>
                ) : (
                  <CmsButton
                    variant="primary"
                    size="sm"
                    disabled={!canConfirmUrl}
                    onClick={handleConfirmUrl}
                  >
                    Dùng đường dẫn này
                  </CmsButton>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
