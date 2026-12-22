'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, Trash2, X } from 'lucide-react';
import { CmsButton } from '@/cms/components/ui/CmsButton';
import type {
  CmsDependencyGroup,
  CmsDependencyRecord,
  CmsDependencyReport,
} from '@/features/cms-dependencies/types';
import { CmsDependencyGroupCard } from './CmsDependencyGroupCard';

export interface CmsDependencyModalProps {
  isOpen: boolean;
  mode: 'delete' | 'inspect';
  entityLabel: string;
  loading: boolean;
  error: string | null;
  report: CmsDependencyReport | null;
  busyKey: string | null;
  deleting: boolean;
  confirmDeleteLabel?: string;
  onClose: () => void;
  onUnlinkItem: (group: CmsDependencyGroup, item: CmsDependencyRecord) => void;
  onUnlinkAllInGroup: (group: CmsDependencyGroup) => void;
  onReassignGroup: (group: CmsDependencyGroup, replacementId: string) => void;
  onConfirmDelete: () => void;
}

export const CmsDependencyModal: React.FC<CmsDependencyModalProps> = ({
  isOpen,
  mode,
  entityLabel,
  loading,
  error,
  report,
  busyKey,
  deleting,
  confirmDeleteLabel = 'Chuyển vào Thùng rác',
  onClose,
  onUnlinkItem,
  onUnlinkAllInGroup,
  onReassignGroup,
  onConfirmDelete,
}) => {
  if (!isOpen) return null;

  const blockingCount = report?.blockingCount ?? 0;
  const warningCount = report?.warningCount ?? 0;
  const canDeleteNow = Boolean(report?.canDeleteNow) && !loading && !busyKey;
  const titleText =
    mode === 'delete'
      ? `Kiểm tra liên kết trước khi xóa`
      : `Nơi đang liên kết / sử dụng`;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busyKey && !deleting) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cms-dependency-modal-title"
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="cms-dependency-modal-title" className="text-base font-bold text-slate-900">
                {titleText}
              </h2>
              {report && !loading && (
                blockingCount > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                    <AlertTriangle className="size-3" />
                    Còn {blockingCount} liên kết chặn xóa
                  </span>
                ) : warningCount > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                    <Info className="size-3" />
                    {warningCount} lưu ý liên kết
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="size-3" />
                    Sẵn sàng xóa
                  </span>
                )
              )}
            </div>
            <p className="truncate text-xs text-slate-600" title={report?.entityLabel || entityLabel}>
              Mục: <strong className="font-semibold text-slate-900">{report?.entityLabel || entityLabel}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(busyKey) || deleting}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <Loader2 className="size-5 animate-spin text-orange-600" />
              <span>Đang kiểm tra các liên kết khóa ngoại…</span>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-700">
              {error}
            </div>
          ) : report && report.groups.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-5 py-8 text-center">
              <CheckCircle2 className="size-6 text-emerald-600" />
              <p className="text-sm font-semibold text-emerald-900">Không còn liên kết nào phụ thuộc</p>
              <p className="text-xs text-emerald-700">
                {mode === 'delete'
                  ? 'Bạn có thể nhấn nút xóa bên dưới để hoàn tất.'
                  : 'Mục này hiện chưa được liên kết ở phân hệ nào khác.'}
              </p>
            </div>
          ) : (
            report?.groups.map((group) => (
              <CmsDependencyGroupCard
                key={group.relationKey}
                group={group}
                busyKey={busyKey}
                onUnlinkItem={onUnlinkItem}
                onUnlinkAll={onUnlinkAllInGroup}
                onReassignGroup={onReassignGroup}
              />
            ))
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-5 py-3.5">
          <p className="text-xs text-slate-500">
            {mode === 'delete' && blockingCount > 0
              ? 'Hãy gỡ hoặc chuyển hết các mục “chặn xóa” để mở khóa nút xóa.'
              : mode === 'delete' && warningCount > 0
                ? 'Bạn có thể gỡ trước hoặc vẫn tiếp tục xóa.'
                : ''}
          </p>
          <div className="flex items-center gap-2.5">
            <CmsButton
              size="sm"
              variant="secondary"
              disabled={Boolean(busyKey) || deleting}
              onClick={onClose}
            >
              Đóng
            </CmsButton>
            {mode === 'delete' && (
              <CmsButton
                size="sm"
                variant="danger"
                loading={deleting}
                disabled={!canDeleteNow || deleting}
                leadingIcon={<Trash2 className="size-3.5" />}
                onClick={onConfirmDelete}
              >
                {confirmDeleteLabel}
              </CmsButton>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
};
