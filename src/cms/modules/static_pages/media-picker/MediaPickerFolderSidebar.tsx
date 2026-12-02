import React, { useState } from 'react';
import { Folder, FolderOpen, FolderPlus, Inbox, Layers, Loader2, X } from 'lucide-react';
import type { MediaFolder } from '@/features/media/types';
import type { CmsLocale } from '../../../data/CmsDataSource';
import { createMediaFolderAction } from '@/features/media/server/actions';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import {
  MEDIA_FOLDER_ALL,
  MEDIA_FOLDER_UNASSIGNED,
  slugifyFolderAlias,
} from './mediaPickerUtils';

interface MediaPickerFolderSidebarProps {
  folders: MediaFolder[];
  totalCount: number;
  unassignedCount: number;
  selectedFolderId: string;
  locale: CmsLocale;
  onSelectFolder: (folderId: string) => void;
  onFolderCreated: (folderId: string) => Promise<void> | void;
}

export const MediaPickerFolderSidebar: React.FC<MediaPickerFolderSidebarProps> = ({
  folders,
  totalCount,
  unassignedCount,
  selectedFolderId,
  locale,
  onSelectFolder,
  onFolderCreated,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const customFolders = folders.filter((f) => f.id !== MEDIA_FOLDER_ALL);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setError('Vui lòng nhập tên thư mục.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      const alias = slugifyFolderAlias(trimmed);
      const created = await createMediaFolderAction({
        workspace: locale,
        name: trimmed,
        alias,
      });
      setNewName('');
      setIsCreating(false);
      await onFolderCreated(created.id);
    } catch (err) {
      setError(sanitizeCmsErrorMessage(err, 'Không thể tạo thư mục mới.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderItem = (
    id: string,
    label: string,
    count: number,
    IconComponent: React.ComponentType<{ className?: string }>
  ) => {
    const active = selectedFolderId === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onSelectFolder(id)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
          active
            ? 'bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
            : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <IconComponent
            className={`h-4 w-4 shrink-0 ${
              active ? 'text-orange-600 dark:text-orange-400' : 'text-slate-400'
            }`}
          />
          <span className="truncate">{label}</span>
        </span>
        <span
          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
            active
              ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/60 dark:text-orange-200'
              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          {count}
        </span>
      </button>
    );
  };

  return (
    <>
      {/* Mobile compact folder chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/60 md:hidden">
        {[
          { id: MEDIA_FOLDER_ALL, name: 'Tất cả', count: totalCount },
          { id: MEDIA_FOLDER_UNASSIGNED, name: 'Chưa phân loại', count: unassignedCount },
          ...customFolders.map((f) => ({ id: f.id, name: f.name, count: f.count })),
        ].map((item) => {
          const active = selectedFolderId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectFolder(item.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-orange-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              }`}
            >
              {item.name} ({item.count})
            </button>
          );
        })}
      </div>

      {/* Desktop vertical folder tree */}
      <aside className="hidden w-56 shrink-0 flex-col border-r border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/30 md:flex">
        <div className="flex items-center justify-between px-3.5 pt-3.5 pb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Thư mục
          </span>
          <button
            type="button"
            onClick={() => {
              setIsCreating((prev) => !prev);
              setError('');
            }}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/30 transition-colors cursor-pointer"
            title="Tạo thư mục mới"
          >
            {isCreating ? <X className="h-3.5 w-3.5" /> : <FolderPlus className="h-3.5 w-3.5" />}
            <span>{isCreating ? 'Đóng' : 'Tạo mới'}</span>
          </button>
        </div>

        {isCreating && (
          <form onSubmit={handleCreateFolder} className="mx-3 mb-2 space-y-1.5 rounded-xl border border-orange-200 bg-white p-2.5 shadow-xs dark:border-orange-900/50 dark:bg-slate-900">
            <input
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setError('');
              }}
              placeholder="Tên thư mục..."
              autoFocus
              disabled={isSubmitting}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {error && <p className="text-[10px] font-semibold text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={isSubmitting || !newName.trim()}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="h-3 w-3 animate-spin" />}
              <span>Tạo thư mục</span>
            </button>
          </form>
        )}

        <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3" aria-label="Thư mục Media">
          {renderItem(MEDIA_FOLDER_ALL, 'Tất cả ảnh', totalCount, Layers)}
          {renderItem(MEDIA_FOLDER_UNASSIGNED, 'Chưa phân loại', unassignedCount, Inbox)}

          {customFolders.length > 0 && (
            <div className="my-2 border-t border-slate-200 dark:border-slate-800" />
          )}

          {customFolders.map((folder) =>
            renderItem(
              folder.id,
              folder.name,
              folder.count,
              selectedFolderId === folder.id ? FolderOpen : Folder
            )
          )}
        </nav>
      </aside>
    </>
  );
};
