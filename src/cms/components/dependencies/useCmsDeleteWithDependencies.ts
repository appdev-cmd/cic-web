'use client';

import { useCallback, useState } from 'react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import {
  inspectCmsDependenciesAction,
  reassignCmsDependenciesAction,
  unlinkCmsDependencyAction,
} from '@/features/cms-dependencies/server/actions';
import type {
  CmsDependencyEntityType,
  CmsDependencyGroup,
  CmsDependencyRecord,
  CmsDependencyReport,
} from '@/features/cms-dependencies/types';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import type { CmsDependencyModalProps } from './CmsDependencyModal';

export interface DependencyTarget {
  id: string;
  label: string;
}

interface UseCmsDeleteWithDependenciesOptions {
  entityType: CmsDependencyEntityType;
  locale: 'vi' | 'en';
  confirmDeleteLabel?: string;
  onProceedDelete: (target: DependencyTarget) => void | Promise<void>;
  onDependenciesMutated?: () => void | Promise<void>;
}

export function useCmsDeleteWithDependencies({
  entityType,
  locale,
  confirmDeleteLabel = 'Chuyển vào Thùng rác',
  onProceedDelete,
  onDependenciesMutated,
}: UseCmsDeleteWithDependenciesOptions) {
  const { showToast } = useCmsToast();
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<'delete' | 'inspect'>('delete');
  const [target, setTarget] = useState<DependencyTarget | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<CmsDependencyReport | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const close = useCallback(() => {
    setIsOpen(false);
    setTarget(null);
    setError(null);
    setReport(null);
    setBusyKey(null);
    setDeleting(false);
  }, []);

  const openDependencyInspector = useCallback(
    async (nextTarget: DependencyTarget) => {
      setTarget(nextTarget);
      setMode('inspect');
      setIsOpen(true);
      setLoading(true);
      setError(null);
      setReport(null);
      try {
        const res = await inspectCmsDependenciesAction({
          entityType,
          entityId: nextTarget.id,
          locale,
        });
        setReport(res);
      } catch (err) {
        setError(sanitizeCmsErrorMessage(err, 'Không thể kiểm tra danh sách liên kết.'));
      } finally {
        setLoading(false);
      }
    },
    [entityType, locale],
  );

  const checkAndRequestDelete = useCallback(
    async (nextTarget: DependencyTarget) => {
      setTarget(nextTarget);
      setMode('delete');
      setError(null);
      setReport(null);
      setLoading(true);
      try {
        const res = await inspectCmsDependenciesAction({
          entityType,
          entityId: nextTarget.id,
          locale,
        });
        if (res.blockingCount === 0 && res.warningCount === 0) {
          setLoading(false);
          setTarget(null);
          await onProceedDelete(nextTarget);
          return;
        }
        setReport(res);
        setIsOpen(true);
      } catch (err) {
        showToast(sanitizeCmsErrorMessage(err, 'Không thể kiểm tra liên kết trước khi xóa.'), 'error');
        setTarget(null);
      } finally {
        setLoading(false);
      }
    },
    [entityType, locale, onProceedDelete, showToast],
  );

  const handleUnlinkItem = useCallback(
    async (group: CmsDependencyGroup, item: CmsDependencyRecord) => {
      if (!target) return;
      setBusyKey(`item:${group.relationKey}:${item.id}`);
      try {
        const res = await unlinkCmsDependencyAction({
          entityType,
          entityId: target.id,
          locale,
          relationKey: group.relationKey,
          dependentId: item.id,
          extra: item.extra,
        });
        setReport(res.report);
        showToast(res.message, 'success');
        await onDependenciesMutated?.();
      } catch (err) {
        showToast(sanitizeCmsErrorMessage(err, 'Không thể gỡ liên kết này.'), 'error');
      } finally {
        setBusyKey(null);
      }
    },
    [entityType, locale, onDependenciesMutated, showToast, target],
  );

  const handleUnlinkAllInGroup = useCallback(
    async (group: CmsDependencyGroup) => {
      if (!target) return;
      setBusyKey(`group:${group.relationKey}`);
      try {
        const res = await unlinkCmsDependencyAction({
          entityType,
          entityId: target.id,
          locale,
          relationKey: group.relationKey,
          unlinkAllInGroup: true,
        });
        setReport(res.report);
        showToast(res.message, 'success');
        await onDependenciesMutated?.();
      } catch (err) {
        showToast(sanitizeCmsErrorMessage(err, 'Không thể gỡ toàn bộ liên kết trong nhóm này.'), 'error');
      } finally {
        setBusyKey(null);
      }
    },
    [entityType, locale, onDependenciesMutated, showToast, target],
  );

  const handleReassignGroup = useCallback(
    async (group: CmsDependencyGroup, replacementId: string) => {
      if (!target || !replacementId) return;
      setBusyKey(`group:${group.relationKey}`);
      try {
        const res = await reassignCmsDependenciesAction({
          entityType,
          entityId: target.id,
          locale,
          relationKey: group.relationKey,
          replacementId,
        });
        setReport(res.report);
        showToast(res.message, 'success');
        await onDependenciesMutated?.();
      } catch (err) {
        showToast(sanitizeCmsErrorMessage(err, 'Không thể chuyển sang mục thay thế.'), 'error');
      } finally {
        setBusyKey(null);
      }
    },
    [entityType, locale, onDependenciesMutated, showToast, target],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!target || !report?.canDeleteNow) return;
    setDeleting(true);
    try {
      await onProceedDelete(target);
      close();
    } catch (err) {
      showToast(sanitizeCmsErrorMessage(err, 'Không thể hoàn tất thao tác xóa.'), 'error');
    } finally {
      setDeleting(false);
    }
  }, [close, onProceedDelete, report?.canDeleteNow, showToast, target]);

  const modalProps: CmsDependencyModalProps = {
    isOpen,
    mode,
    entityLabel: target?.label ?? '',
    loading,
    error,
    report,
    busyKey,
    deleting,
    confirmDeleteLabel,
    onClose: close,
    onUnlinkItem: (g, i) => { void handleUnlinkItem(g, i); },
    onUnlinkAllInGroup: (g) => { void handleUnlinkAllInGroup(g); },
    onReassignGroup: (g, rId) => { void handleReassignGroup(g, rId); },
    onConfirmDelete: () => { void handleConfirmDelete(); },
  };

  return {
    checking: loading && !isOpen,
    checkAndRequestDelete,
    openDependencyInspector,
    modalProps,
  };
}
