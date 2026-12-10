'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { UploadCloud, Trash2, FolderKanban, Image as ImageIcon, Loader2, Sparkles } from 'lucide-react';
import {
  MediaAsset,
  MediaAlbum,
  MediaFolder,
  MediaIssue,
  MainTabType,
  ViewMode,
  SavedFilterView,
  UploadFileItem,
} from './types';
import type { MediaModuleData } from '../../data/MediaDataSource';
import { MediaGridView } from './MediaGridView';
import { MediaListView } from './MediaListView';
import { CmsBulkActionBar } from '../../components/ui/CmsBulkActionBar';
import { AssetDetailDrawer } from './AssetDetailDrawer';
import { AlbumsView } from './AlbumsView';
import { UploadQueueDrawer } from './UploadQueueDrawer';
import { ReplaceArchiveModal } from './ReplaceArchiveModal';
import { CmsButton } from '../../components/ui/CmsButton';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import { autoClassifyUncategorizedMediaAction, createMediaFolderAction, deleteMediaAlbumAction, deleteMediaFolderAction, refreshMediaAction, renameMediaFolderAction, replaceMediaAssetAction, saveMediaAlbumAction, trashMediaAssetsAction, updateMediaMetadataAction, uploadMediaAction } from '@/features/media/server/actions';
import { generateMediaMetadataAction } from '@/features/ai-operator/server/shared-actions';
import type { CmsLocale } from '../../data/CmsDataSource';
import { useDialogA11y } from '../activity_logs_trash/useDialogA11y';
import { filterMediaAssets } from './mediaFilters';
import { MediaNavigation } from './MediaNavigation';
import { MediaFolderPanel } from './MediaFolderPanel';
import { MediaFilterToolbar } from './MediaFilterToolbar';
import { MediaDeleteFolderDialog, MediaFolderDialog, MediaPreviewDialog } from './MediaDialogs';
import { CmsTrashConfirmDialog, sanitizeCmsErrorMessage } from '@/shared/ui/cms';

interface MediaManagerProps {
  data?: MediaModuleData;
  workspaceLocale: CmsLocale;
  capabilities: { create:boolean;edit:boolean;delete:boolean;replace:boolean };
}

export const MediaManager: React.FC<MediaManagerProps> = ({ data, workspaceLocale, capabilities }) => {
  // Main State
  const dict = getCmsDictionary(workspaceLocale);
  const [assets, setAssets] = useState<MediaAsset[]>(data?.assets ?? []);
  const [albums, setAlbums] = useState<MediaAlbum[]>(data?.albums ?? []);
  const [folders, setFolders] = useState<MediaFolder[]>(data?.folders ?? []);
  const [issues, setIssues] = useState<MediaIssue[]>(data?.issues ?? []);

  const [activeTab, setActiveTab] = useState<MainTabType>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [cardSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [savedFilter, setSavedFilter] = useState<SavedFilterView>('all');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('f_all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const { showToast } = useCmsToast();

  const [trashTargets, setTrashTargets] = useState<MediaAsset[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Drawers & Modals State
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailAsset, setDetailAsset] = useState<MediaAsset | null>(null);

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);

  const [isUploadQueueOpen, setIsUploadQueueOpen] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadFileItem[]>([]);

  const [isReplaceModalOpen, setIsReplaceModalOpen] = useState(false);
  const [replaceAssetItem, setReplaceAssetItem] = useState<MediaAsset | null>(null);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [renamingFolder, setRenamingFolder] = useState<MediaFolder | null>(null);
  const [folderName, setFolderName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [deletingFolder, setDeletingFolder] = useState<MediaFolder | null>(null);
  const [isDeletingFolder, setIsDeletingFolder] = useState(false);
  const [isAutoClassifying, setIsAutoClassifying] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();
  const previewDialogRef = useDialogA11y(isPreviewOpen, () => setIsPreviewOpen(false));
  const folderDialogRef = useDialogA11y(isFolderModalOpen, () => {
    if (!isCreatingFolder) {
      setIsFolderModalOpen(false);
      setRenamingFolder(null);
    }
  });
  const deleteFolderDialogRef = useDialogA11y(Boolean(deletingFolder), () => {
    if (!isDeletingFolder) setDeletingFolder(null);
  });
  const applyData = (next: MediaModuleData) => {
    setAssets(next.assets);
    setAlbums(next.albums);
    setFolders(next.folders);
    setIssues(next.issues);
    setSelectedAssetIds([]);
  };
  const reload = async () => {
    const next = await refreshMediaAction(workspaceLocale);
    applyData(next);
    if (detailAsset) {
      const updated = next.assets.find((a) => a.id === detailAsset.id);
      if (updated) setDetailAsset(updated);
    }
  };

  // The data prop is the VI server snapshot; other workspaces intentionally reload on demand.
  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    if (workspaceLocale === 'vi') {
      if (data) applyData(data);
      return;
    }
    void reload().catch(() => showToast('Không thể tải dữ liệu Media cho workspace này.'));
  }, [workspaceLocale]);
  /* eslint-enable react-hooks/exhaustive-deps */

  const filteredAssets = filterMediaAssets(assets, issues, {
    activeTab,
    savedFilter,
    selectedFolderId,
    searchQuery,
  });

  // Handlers
  const handleOpenUpload = () => {
    uploadInputRef.current?.click();
  };

  const uploadQueueRef = useRef<UploadFileItem[]>(uploadQueue);
  useEffect(() => {
    uploadQueueRef.current = uploadQueue;
  }, [uploadQueue]);

  const runAiMetadataProcessing = async (queueItemId: string, assetId: string, fileName: string) => {
    const currentItem = uploadQueueRef.current.find((q) => q.id === queueItemId);
    if (currentItem?.user_edited) {
      setUploadQueue((current) => current.map((row) => row.id === queueItemId ? { ...row, ai_status: 'skipped' } : row));
      return;
    }

    setUploadQueue((current) => current.map((row) => row.id === queueItemId ? { ...row, ai_status: 'processing', ai_error: undefined } : row));

    try {
      const currentFolder = folders.find((f) => f.id === selectedFolderId);
      const aiResult = await generateMediaMetadataAction({
        filename: fileName,
        currentTitle: fileName,
        folderName: currentFolder?.name,
        mediaType: 'image',
        locale: workspaceLocale,
      });

      const latestItem = uploadQueueRef.current.find((q) => q.id === queueItemId);
      if (latestItem?.user_edited) {
        setUploadQueue((current) => current.map((row) => row.id === queueItemId ? { ...row, ai_status: 'skipped' } : row));
        return;
      }

      await updateMediaMetadataAction(assetId, {
        locale: workspaceLocale,
        title: aiResult.title,
        altText: aiResult.alt_text,
        description: aiResult.description || null,
        caption: aiResult.caption || null,
        tags: aiResult.tags || [],
        folderId: selectedFolderId && /^\d+$/.test(selectedFolderId) ? Number(selectedFolderId) : null,
      });

      setUploadQueue((current) => current.map((row) => row.id === queueItemId ? { ...row, ai_status: 'completed', ai_result: aiResult } : row));
      await reload();
    } catch (error) {
      setUploadQueue((current) => current.map((row) => row.id === queueItemId ? { ...row, ai_status: 'error', ai_error: sanitizeCmsErrorMessage(error, 'Lỗi AI') } : row));
    }
  };

  const handleRetryAi = (queueItemId: string) => {
    const item = uploadQueue.find((q) => q.id === queueItemId);
    if (item && item.asset_id) {
      void runAiMetadataProcessing(item.id, item.asset_id, item.file_name);
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = [...files];
    const items: UploadFileItem[] = selected.map((file, index) => ({
      id: `upload_${Date.now()}_${index}`,
      file_name: file.name,
      file_size_kb: Math.round(file.size / 1024),
      mime_type: file.type,
      progress: 10,
      status: 'uploading',
      title: file.name,
      ai_status: file.type.startsWith('image/') ? 'idle' : undefined,
    }));
    setUploadQueue(items);
    setIsUploadQueueOpen(true);

    for (const [index, file] of selected.entries()) {
      const item = items[index];
      try {
        const form = new FormData();
        form.set('file', file);
        form.set('locale', workspaceLocale);
        form.set('title', file.name);
        if (selectedFolderId && /^\d+$/.test(selectedFolderId)) {
          form.set('folderId', selectedFolderId);
        }
        const uploadResult = await uploadMediaAction(form);
        const assetId = uploadResult?.id;

        setUploadQueue((current) =>
          current.map((row) => (row.id === item.id ? { ...row, progress: 100, status: 'completed', asset_id: assetId } : row))
        );

        // Immediately reload so file appears in Media Manager without waiting for AI
        void reload();

        // If file is an image, kick off background AI analysis asynchronously without blocking next uploads
        if (file.type.startsWith('image/') && assetId) {
          void runAiMetadataProcessing(item.id, assetId, file.name);
        }
      } catch (error) {
        setUploadQueue((current) =>
          current.map((row) =>
            row.id === item.id ? { ...row, progress: 100, status: 'error', error_message: sanitizeCmsErrorMessage(error, 'Tải lên thất bại') } : row
          )
        );
      }
    }
    showToast('Đã tải lên tệp vào thư viện.');
    if (uploadInputRef.current) uploadInputRef.current.value = '';
  };

  const handleSaveAssetDetail = async (updatedAsset: MediaAsset): Promise<boolean> => {
    // Mark queue item as user_edited so background auto-fill won't overwrite
    setUploadQueue((current) => current.map((row) => row.asset_id === updatedAsset.id ? { ...row, user_edited: true, ai_status: 'skipped' } : row));

    try {
      await updateMediaMetadataAction(updatedAsset.id, {
        locale: workspaceLocale,
        title: updatedAsset.title,
        description: updatedAsset.description ?? null,
        altText: updatedAsset.alt_text,
        caption: updatedAsset.caption ?? null,
        creditAuthor: updatedAsset.credit_author ?? null,
        licenseType: updatedAsset.license_type ?? null,
        licenseExpiry: updatedAsset.license_expiry ?? null,
        tags: updatedAsset.tags,
        folderId: updatedAsset.folder_id || null,
      });
      setAssets((current) =>
        current.map((item) => (item.id === updatedAsset.id ? { ...item, ...updatedAsset } : item))
      );
      setDetailAsset((current) => (current?.id === updatedAsset.id ? { ...current, ...updatedAsset } : current));
      showToast(`Đã cập nhật metadata của "${updatedAsset.title}".`);
      startTransition(async () => {
        try {
          await reload();
        } catch {
          // Non-blocking background sync after persisted update
        }
      });
      return true;
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể cập nhật Media.'), 'error');
      return false;
    }
  };

  const handleDeleteAsset = (id: string) => {
    const target = assets.find((a) => a.id === id);
    if (target) {
      setTrashTargets([target]);
    }
  };

  const handleConfirmTrash = async () => {
    if (!trashTargets || trashTargets.length === 0) return;
    setIsDeleting(true);
    try {
      const ids = trashTargets.map((item) => item.id);
      await trashMediaAssetsAction(ids);
      await reload();
      if (detailAsset && ids.includes(detailAsset.id)) {
        setIsDetailOpen(false);
      }
      showToast(
        ids.length === 1
          ? 'Đã chuyển tệp Media vào Thùng rác.'
          : `Đã chuyển ${ids.length} tệp Media vào Thùng rác.`
      );
      setTrashTargets(null);
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể chuyển tệp Media vào Thùng rác.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmReplaceFile = async (ast: MediaAsset, note: string, file: File): Promise<boolean> => {
    try {
      const form = new FormData();
      form.set('file', file);
      form.set('locale', workspaceLocale);
      form.set('note', note);
      await replaceMediaAssetAction(ast.id, form);
      await reload();
      showToast('Đã thay thế tệp và lưu phiên bản cũ.');
      return true;
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể thay thế tệp.'), 'error');
      return false;
    }
  };

  const handleToggleSelectAll = (pageIds?: string[]) => {
    const targetIds = pageIds && pageIds.length > 0 ? pageIds : filteredAssets.map((a) => a.id);
    const allPageSelected = targetIds.length > 0 && targetIds.every((id) => selectedAssetIds.includes(id));
    if (allPageSelected) {
      setSelectedAssetIds((prev) => prev.filter((id) => !targetIds.includes(id)));
    } else {
      setSelectedAssetIds((prev) => Array.from(new Set([...prev, ...targetIds])));
    }
  };

  const handleToggleSelectAsset = (id: string) => {
    if (selectedAssetIds.includes(id)) {
      setSelectedAssetIds(selectedAssetIds.filter((item) => item !== id));
    } else {
      setSelectedAssetIds([...selectedAssetIds, id]);
    }
  };

  const handleBulkDelete = () => {
    const targets = assets.filter((a) => selectedAssetIds.includes(a.id));
    if (targets.length > 0) {
      setTrashTargets(targets);
    }
  };
  const toFolderAlias = (name: string) =>
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `folder-${Date.now().toString(36)}`;

  const handleSubmitFolder = async () => {
    const name = folderName.trim();
    if (!name || isCreatingFolder) return;
    const alias = toFolderAlias(name);
    setIsCreatingFolder(true);
    try {
      if (renamingFolder) {
        await renameMediaFolderAction(renamingFolder.id, { workspace: workspaceLocale, name, alias });
        await reload();
        setFolderName('');
        setRenamingFolder(null);
        setIsFolderModalOpen(false);
        showToast(`Đã đổi tên thư mục thành "${name}".`);
      } else {
        await createMediaFolderAction({ workspace: workspaceLocale, name, alias });
        await reload();
        setFolderName('');
        setIsFolderModalOpen(false);
        showToast(`Đã tạo thư mục "${name}".`);
      }
    } catch (error) {
      showToast(
        sanitizeCmsErrorMessage(
          error,
          renamingFolder ? 'Không thể đổi tên thư mục.' : 'Không thể tạo thư mục.'
        ),
        'error'
      );
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleConfirmDeleteFolder = async () => {
    if (!deletingFolder || isDeletingFolder) return;
    setIsDeletingFolder(true);
    try {
      const targetId = deletingFolder.id;
      const res = await deleteMediaFolderAction(targetId);
      if (selectedFolderId === targetId) {
        setSelectedFolderId('f_all');
      }
      await reload();
      setDeletingFolder(null);
      if (res.detachedCount > 0) {
        showToast(
          `Đã xóa thư mục "${res.name}" và chuyển ${res.detachedCount} tệp về mục Chưa phân loại.`
        );
      } else {
        showToast(`Đã xóa thư mục "${res.name}".`);
      }
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể xóa thư mục.'), 'error');
    } finally {
      setIsDeletingFolder(false);
    }
  };

  const unassignedAssetCount = assets.filter((asset) => !asset.deleted_at && !asset.folder_id).length;

  const handleAutoClassify = async () => {
    if (isAutoClassifying || !capabilities.edit) return;
    setIsAutoClassifying(true);
    try {
      const res = await autoClassifyUncategorizedMediaAction();
      await reload();
      if (res.classifiedCount > 0) {
        showToast(`Đã tự động phân loại ${res.classifiedCount} ảnh vào thư mục theo nơi sử dụng.`);
      } else {
        showToast('Không tìm thấy tệp chưa phân loại nào có ngữ cảnh tự động.');
      }
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể tự động phân loại Media.'), 'error');
    } finally {
      setIsAutoClassifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <input ref={uploadInputRef} type="file" multiple className="sr-only" onChange={(event)=>void handleFiles(event.target.files)} accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml,image/x-icon,image/vnd.microsoft.icon,.ico,video/mp4,video/webm,application/pdf,.doc,.docx,.xls,.xlsx" />
      {/* Module Header Bar */}
      <CmsPageHeader
        icon={<ImageIcon />}
        title="Thư viện tệp"
        description="Quản lý hình ảnh, video và tài liệu dùng chung trong toàn bộ CMS."
        meta={
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">
              {assets.filter((asset) => !asset.deleted_at).length} tệp
            </span>
            {isPending && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-orange-200 bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300">
                <Loader2 className="size-3.5 animate-spin" />
                Đang đồng bộ...
              </span>
            )}
          </div>
        }
        actions={<>
          {unassignedAssetCount > 0 && (
            <CmsButton
              onClick={() => void handleAutoClassify()}
              disabled={!capabilities.edit || isAutoClassifying}
              loading={isAutoClassifying}
              loadingText="Đang phân loại..."
              variant="secondary"
              size="sm"
              leadingIcon={<Sparkles />}
            >
              Phân loại tự động ({unassignedAssetCount})
            </CmsButton>
          )}

          <CmsButton
            onClick={() => setActiveTab('albums')}
            variant="secondary"
            size="sm"
            leadingIcon={<FolderKanban />}
          >
            {albums.length} bộ sưu tập
          </CmsButton>

          <CmsButton
            onClick={handleOpenUpload}
            disabled={!capabilities.create}
            variant="primary"
            size="sm"
            leadingIcon={<UploadCloud />}
          >
            Tải tệp lên
          </CmsButton>
        </>}
      />

      <MediaNavigation
        activeTab={activeTab}
        viewMode={viewMode}
        assets={assets}
        albums={albums}
        issues={issues}
        onTabChange={setActiveTab}
        onViewModeChange={setViewMode}
      />

      {/* Main Content Area (Layout with Left Folder Sidebar & Asset View) */}
      {activeTab === 'albums' ? (
        <AlbumsView
          albums={albums}
          assets={assets}
          onUpdateAlbum={async (updatedAlb) => {
            try {
              await saveMediaAlbumAction(updatedAlb.id, {
                workspace: workspaceLocale,
                title: updatedAlb.title,
                alias: updatedAlb.code_alias,
                description: updatedAlb.description || null,
                workflowStatus: updatedAlb.workflow_status,
                coverAssetId: updatedAlb.cover_asset_id || null,
                assetIds: updatedAlb.asset_ids,
              });
              await reload();
              showToast(`Đã lưu Album "${updatedAlb.title}".`);
              return true;
            } catch (error) {
              showToast(sanitizeCmsErrorMessage(error, 'Không thể lưu Album.'), 'error');
              return false;
            }
          }}
          onCreateAlbum={async (album) => {
            try {
              await saveMediaAlbumAction(null, {
                workspace: workspaceLocale,
                title: album.title,
                alias: album.code_alias,
                description: album.description || null,
                workflowStatus: album.workflow_status,
                coverAssetId: album.cover_asset_id || null,
                assetIds: album.asset_ids,
              });
              await reload();
              showToast(`Đã tạo Album "${album.title}".`);
              return true;
            } catch (error) {
              showToast(sanitizeCmsErrorMessage(error, 'Không thể tạo Album.'), 'error');
              return false;
            }
          }}
          onDeleteAlbum={(id) => {
            startTransition(async () => {
              try {
                await deleteMediaAlbumAction(id);
                await reload();
                showToast('Đã xóa Album.');
              } catch (error) {
                showToast(sanitizeCmsErrorMessage(error, 'Không thể xóa Album.'), 'error');
              }
            });
          }}
          onOpenPreviewAsset={(ast) => {
            setPreviewAsset(ast);
            setIsPreviewOpen(true);
          }}
          canCreate={capabilities.create}
          canEdit={capabilities.edit}
          canDelete={capabilities.delete}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] gap-5 items-start">
          <MediaFolderPanel
            folders={folders}
            assets={assets}
            selectedFolderId={selectedFolderId}
            canCreateFolder={capabilities.edit}
            canEditFolder={capabilities.edit}
            canDeleteFolder={capabilities.delete}
            onSelectFolder={setSelectedFolderId}
            onCreateFolder={() => {
              setRenamingFolder(null);
              setFolderName('');
              setIsFolderModalOpen(true);
            }}
            onRenameFolder={(folder) => {
              setRenamingFolder(folder);
              setFolderName(folder.name);
              setIsFolderModalOpen(true);
            }}
            onDeleteFolder={(folder) => setDeletingFolder(folder)}
          />

          {/* Right Main Assets Grid/List */}
          <div className="min-w-0 space-y-4">
            <MediaFilterToolbar
              searchQuery={searchQuery}
              savedFilter={savedFilter}
              onSearchChange={setSearchQuery}
              onSavedFilterChange={setSavedFilter}
            />

            {/* Bulk Actions */}
            <CmsBulkActionBar selectedCount={capabilities.delete ? selectedAssetIds.length : 0} itemLabel="tệp media" onClear={() => setSelectedAssetIds([])} actions={[
              { label: 'Chuyển vào thùng rác', onClick: handleBulkDelete, icon: Trash2, variant: 'danger' },
            ]} />

            {/* View Render */}
            {viewMode === 'grid' ? (
              <MediaGridView
                assets={filteredAssets}
                selectedAssetIds={selectedAssetIds}
                onToggleSelectAll={handleToggleSelectAll}
                onToggleSelectAsset={handleToggleSelectAsset}
                onOpenDetail={(ast) => {
                  setDetailAsset(ast);
                  setIsDetailOpen(true);
                }}
                onOpenPreview={(ast) => {
                  setPreviewAsset(ast);
                  setIsPreviewOpen(true);
                }}
                onDeleteAsset={handleDeleteAsset}
                onOpenReplaceModal={(ast) => {
                  setReplaceAssetItem(ast);
                  setIsReplaceModalOpen(true);
                }}
                cardSize={cardSize}
                canEdit={capabilities.edit}
                canDelete={capabilities.delete}
                canReplace={capabilities.replace}
              />
            ) : (
              <MediaListView
                assets={filteredAssets}
                selectedAssetIds={selectedAssetIds}
                onToggleSelectAll={handleToggleSelectAll}
                onToggleSelectAsset={handleToggleSelectAsset}
                onOpenDetail={(ast) => {
                  setDetailAsset(ast);
                  setIsDetailOpen(true);
                }}
                onOpenPreview={(ast) => {
                  setPreviewAsset(ast);
                  setIsPreviewOpen(true);
                }}
                onOpenReplaceModal={(ast) => {
                  setReplaceAssetItem(ast);
                  setIsReplaceModalOpen(true);
                }}
                onDeleteAsset={handleDeleteAsset}
                canEdit={capabilities.edit}
                canDelete={capabilities.delete}
                canReplace={capabilities.replace}
              />
            )}
          </div>
        </div>
      )}

      {/* MODALS & DRAWERS */}
      <AssetDetailDrawer
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        asset={detailAsset}
        onSaveAsset={handleSaveAssetDetail}
        onOpenReplaceModal={(ast) => {
          setReplaceAssetItem(ast);
          setIsReplaceModalOpen(true);
        }}
        onDeleteAsset={handleDeleteAsset}
        folders={folders}
        canEdit={capabilities.edit}
        canDelete={capabilities.delete}
        canReplace={capabilities.replace}
        onShowToast={showToast}
        locale={workspaceLocale}
        onRefresh={reload}
      />

      <UploadQueueDrawer
        isOpen={isUploadQueueOpen}
        onClose={() => setIsUploadQueueOpen(false)}
        queue={uploadQueue}
        onRemoveFromQueue={(id) => setUploadQueue(uploadQueue.filter((q) => q.id !== id))}
        onCompleteUpload={() => setIsUploadQueueOpen(false)}
        onRetryAi={handleRetryAi}
      />

      <ReplaceArchiveModal
        isOpen={isReplaceModalOpen}
        onClose={() => setIsReplaceModalOpen(false)}
        asset={replaceAssetItem}
        onConfirmReplace={handleConfirmReplaceFile}
      />

      {isFolderModalOpen && (
        <MediaFolderDialog
          dialogRef={folderDialogRef}
          locale={workspaceLocale}
          mode={renamingFolder ? 'rename' : 'create'}
          folderName={folderName}
          isSubmitting={isCreatingFolder}
          onFolderNameChange={setFolderName}
          onClose={() => {
            setIsFolderModalOpen(false);
            setRenamingFolder(null);
          }}
          onSubmit={() => void handleSubmitFolder()}
        />
      )}

      {deletingFolder && (
        <MediaDeleteFolderDialog
          dialogRef={deleteFolderDialogRef}
          folder={deletingFolder}
          assetCount={assets.filter((a) => !a.deleted_at && a.folder_id === deletingFolder.id).length}
          isDeleting={isDeletingFolder}
          onClose={() => setDeletingFolder(null)}
          onConfirm={() => void handleConfirmDeleteFolder()}
        />
      )}

      {/* Lightbox Quick Preview Modal */}
      {isPreviewOpen && previewAsset && (
        <MediaPreviewDialog
          dialogRef={previewDialogRef}
          asset={previewAsset}
          onClose={() => setIsPreviewOpen(false)}
        />
      )}

      {/* Shared Trash Confirm Dialog */}
      <CmsTrashConfirmDialog
        open={Boolean(trashTargets && trashTargets.length > 0)}
        entityLabel="tệp Media"
        items={(trashTargets ?? []).map((item) => ({
          id: item.id,
          label: item.title || item.filename || `Tệp Media #${item.id}`,
          sublabel: item.filename && item.title && item.title !== item.filename ? item.filename : undefined,
        }))}
        busy={isDeleting}
        onClose={() => {
          if (!isDeleting) setTrashTargets(null);
        }}
        onConfirm={() => void handleConfirmTrash()}
      />
    </div>
  );
};
