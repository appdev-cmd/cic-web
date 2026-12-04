'use client';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';

import React, { useCallback, useRef, useState, useTransition } from 'react';
import { AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import type { TrashItemViewModel, TrashListPage, TrashListQuery, TrashRestoreMode } from '@/features/trash/types';
import {
  bulkPurgeTrashItemsAction,
  bulkRestoreTrashItemsAction,
  getTrashDetailAction,
  getTrashPageAction,
  purgeTrashItemAction,
  restoreTrashItemAction,
} from '@/features/trash/server/actions';
import { TrashTab } from './TrashTab';
import { TrashItemDetailDrawer } from './TrashItemDetailDrawer';
import { RestoreConflictModal } from './RestoreConflictModal';
import { PermanentDeleteModal } from './PermanentDeleteModal';
import { BulkPermanentDeleteModal } from './BulkPermanentDeleteModal';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { useCmsWorkspaceLocale } from '@/cms/context/CmsWorkspaceLocaleContext';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import { useCmsToast } from '@/cms/context/CmsToastContext';

export const TrashManager: React.FC<{
  data: TrashListPage;
  capabilities: { restore: boolean; purge: boolean };
}> = ({ data, capabilities }) => {
  const workspaceLocale = useCmsWorkspaceLocale();
  const dict = getCmsDictionary(workspaceLocale);
  const [pageData, setPageData] = useState(data);
  const [query, setQuery] = useState<TrashListQuery>(data.query);
  const [selectedTrashItem, setSelectedTrashItem] = useState<TrashItemViewModel | null>(null);
  const [trashDetailOpen, setTrashDetailOpen] = useState(false);
  const [conflictItem, setConflictItem] = useState<TrashItemViewModel | null>(null);
  const [permDeleteItem, setPermDeleteItem] = useState<TrashItemViewModel | null>(null);
  const [bulkPurgeItems, setBulkPurgeItems] = useState<TrashItemViewModel[]>([]);
  const { showToast } = useCmsToast();
  const [isLoading, startLoading] = useTransition();
  const [isMutating, startMutation] = useTransition();
  const requestSequence = useRef(0);

  const loadPage = useCallback((nextQuery: TrashListQuery) => {
    setQuery(nextQuery);
    const sequence = ++requestSequence.current;
    startLoading(async () => {
      try {
        const nextPage = await getTrashPageAction(nextQuery);
        if (sequence === requestSequence.current) setPageData(nextPage);
      } catch (error) {
        showToast(sanitizeCmsErrorMessage(error, 'Không thể tải danh sách Thùng rác.'), 'error');
      }
    });
  }, [showToast]);

  const reloadCurrentPage = useCallback(async () => {
    const nextPage = await getTrashPageAction(query);
    setPageData(nextPage);
  }, [query]);

  const openDetail = (item: TrashItemViewModel) => {
    setSelectedTrashItem(item);
    setTrashDetailOpen(true);
    startLoading(async () => {
      try { setSelectedTrashItem(await getTrashDetailAction(item.id)); }
      catch (error) { setTrashDetailOpen(false); showToast(sanitizeCmsErrorMessage(error, 'Không thể tải chi tiết mục đã xóa.'), 'error'); }
    });
  };

  const restoreItem = (item: TrashItemViewModel, mode?: TrashRestoreMode) => {
    if (item.dependencyStatus !== 'clear' && !mode) {
      setConflictItem(item);
      return;
    }
    startMutation(async () => {
      try {
        const result = await restoreTrashItemAction({ id: item.id, mode: mode ?? 'as_draft' });
        if (!result.ok) { showToast(result.message, 'error'); return; }
        setConflictItem(null); setTrashDetailOpen(false); showToast(result.message, 'success'); await reloadCurrentPage();
      } catch (error) { showToast(sanitizeCmsErrorMessage(error, 'Không thể phục hồi mục đã chọn.'), 'error'); }
    });
  };

  const purgeItem = (item: TrashItemViewModel, reason: string) => {
    startMutation(async () => {
      try {
        const result = await purgeTrashItemAction({ id: item.id, reason });
        if (!result.ok) { showToast(result.message, 'error'); return; }
        setPermDeleteItem(null); setTrashDetailOpen(false); showToast(result.message, 'success'); await reloadCurrentPage();
      } catch (error) { showToast(sanitizeCmsErrorMessage(error, 'Không thể xóa vĩnh viễn mục đã chọn.'), 'error'); }
    });
  };

  const summarizeBulk = (results: Awaited<ReturnType<typeof bulkRestoreTrashItemsAction>>, action: string) => {
    const succeeded = results.filter((result) => result.ok).length;
    const failed = results.length - succeeded;
    showToast(`${action}: ${succeeded} thành công${failed ? `, ${failed} thất bại` : ''}.`, failed ? 'error' : 'success');
  };

  const handleRequestBulkDelete = (ids: string[]) => {
    const matched = pageData.items.filter((item) => ids.includes(item.id));
    if (matched.length === 0) return;
    setBulkPurgeItems(matched);
  };

  const handleConfirmBulkPurge = (ids: string[], reason: string) => {
    startMutation(async () => {
      try {
        const results = await bulkPurgeTrashItemsAction({ ids, reason });
        setBulkPurgeItems([]);
        summarizeBulk(results, 'Xóa vĩnh viễn hàng loạt');
        await reloadCurrentPage();
      } catch (error) {
        showToast(sanitizeCmsErrorMessage(error, 'Không thể xóa vĩnh viễn hàng loạt.'), 'error');
      }
    });
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <CmsPageHeader
        icon={<Trash2 />}
        title="Thùng rác"
        description="Khôi phục nội dung đã xóa hoặc xóa vĩnh viễn sau thời hạn lưu giữ."
        meta={<span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">{pageData.total} mục</span>}
      />

      <TrashTab
        page={pageData}
        query={query}
        isLoading={isLoading || isMutating}
        capabilities={capabilities}
        onQueryChange={loadPage}
        onOpenItemDetail={openDetail}
        onQuickRestore={restoreItem}
        onOpenPermanentDelete={setPermDeleteItem}
        onBulkRestore={(ids) => startMutation(async () => { try { const results = await bulkRestoreTrashItemsAction(ids); summarizeBulk(results, 'Phục hồi hàng loạt'); await reloadCurrentPage(); } catch (error) { showToast(sanitizeCmsErrorMessage(error, 'Không thể phục hồi hàng loạt.'), 'error'); } })}
        onBulkDelete={handleRequestBulkDelete}
      />

      <TrashItemDetailDrawer
        isOpen={trashDetailOpen}
        onClose={() => setTrashDetailOpen(false)}
        item={selectedTrashItem}
        onRestore={(item) => restoreItem(item)}
        onPermanentDelete={(item) => { setTrashDetailOpen(false); setPermDeleteItem(item); }}
        canRestore={capabilities.restore}
        canPurge={capabilities.purge && Boolean(selectedTrashItem?.supportsPurge)}
      />
      <RestoreConflictModal
        key={conflictItem?.id ?? 'closed-conflict'}
        isOpen={Boolean(conflictItem)}
        onClose={() => setConflictItem(null)}
        item={conflictItem}
        onConfirmRestore={(item, mode) => restoreItem(item, mode)}
      />
      <PermanentDeleteModal
        key={permDeleteItem?.id ?? 'closed-purge'}
        isOpen={Boolean(permDeleteItem)}
        onClose={() => setPermDeleteItem(null)}
        item={permDeleteItem}
        onConfirmDelete={purgeItem}
      />
      <BulkPermanentDeleteModal
        key={bulkPurgeItems.map((item) => item.id).join(',') || 'closed-bulk-purge'}
        isOpen={bulkPurgeItems.length > 0}
        items={bulkPurgeItems}
        isMutating={isMutating}
        onClose={() => setBulkPurgeItems([])}
        onConfirmBulkDelete={handleConfirmBulkPurge}
      />
    </div>
  );
};
