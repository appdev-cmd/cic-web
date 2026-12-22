'use client';

import React, { useState } from 'react';
import { ExternalLink, Link2Off, ArrowRightLeft } from 'lucide-react';
import { CmsButton } from '@/cms/components/ui/CmsButton';
import type { CmsDependencyGroup, CmsDependencyRecord } from '@/features/cms-dependencies/types';

interface CmsDependencyGroupCardProps {
  group: CmsDependencyGroup;
  busyKey: string | null;
  onUnlinkItem: (group: CmsDependencyGroup, item: CmsDependencyRecord) => void;
  onUnlinkAll: (group: CmsDependencyGroup) => void;
  onReassignGroup: (group: CmsDependencyGroup, replacementId: string) => void;
}

export const CmsDependencyGroupCard: React.FC<CmsDependencyGroupCardProps> = ({
  group,
  busyKey,
  onUnlinkItem,
  onUnlinkAll,
  onReassignGroup,
}) => {
  const [replacementId, setReplacementId] = useState<string>(group.reassignOptions?.[0]?.id ?? '');
  const groupBusyKey = `group:${group.relationKey}`;
  const isGroupBusy = busyKey === groupBusyKey;
  const anyBusy = Boolean(busyKey);

  const badgeClass = group.blocking
    ? 'border-amber-200 bg-amber-50 text-amber-700'
    : 'border-blue-200 bg-blue-50 text-blue-700';

  const hasReassignOptions = Boolean(group.reassignOptions && group.reassignOptions.length > 0);
  const canSubmitReassign = hasReassignOptions && Boolean(replacementId) && !anyBusy;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">{group.title}</h3>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${badgeClass}`}
              >
                {group.totalCount} {group.blocking ? 'chặn xóa' : 'cảnh báo'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">{group.description}</p>
          </div>

          {group.actionKind === 'unlink' && (
            <CmsButton
              size="sm"
              variant="secondary"
              loading={isGroupBusy}
              disabled={anyBusy}
              leadingIcon={<Link2Off className="size-3.5" />}
              onClick={() => onUnlinkAll(group)}
            >
              {group.unlinkAllLabel ?? `Gỡ tất cả (${group.totalCount})`}
            </CmsButton>
          )}
        </div>

        {hasReassignOptions && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-600">
              {group.reassignLabel ?? 'Chuyển tất cả sang'}:
            </span>
            <select
              value={replacementId}
              disabled={anyBusy}
              onChange={(e) => setReplacementId(e.target.value)}
              className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-orange-500 focus:outline-none disabled:opacity-50"
            >
              {group.reassignOptions!.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} (#{opt.id})
                </option>
              ))}
            </select>
            <CmsButton
              size="sm"
              variant="primary"
              loading={isGroupBusy}
              disabled={!canSubmitReassign}
              leadingIcon={<ArrowRightLeft className="size-3.5" />}
              onClick={() => onReassignGroup(group, replacementId)}
            >
              Chuyển tất cả ({group.totalCount})
            </CmsButton>
          </div>
        )}
      </div>

      <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto">
        {group.items.map((item) => {
          const itemBusyKey = `item:${group.relationKey}:${item.id}`;
          const isItemBusy = busyKey === itemBusyKey;
          return (
            <li
              key={`${group.relationKey}-${item.id}`}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs hover:bg-slate-50/60"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-slate-800 break-words">{item.label}</span>
                  <span className="tabular-nums text-slate-400">#{item.id}</span>
                  {item.status && (
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {item.status}
                    </span>
                  )}
                </div>
                {item.secondaryLabel && (
                  <p className="text-[11px] text-slate-500">{item.secondaryLabel}</p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={item.cmsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-orange-300 hover:text-orange-700"
                >
                  <ExternalLink className="size-3" />
                  <span>Mở</span>
                </a>
                {group.actionKind === 'unlink' && (
                  <button
                    type="button"
                    disabled={anyBusy}
                    onClick={() => onUnlinkItem(group, item)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isItemBusy ? 'Đang gỡ...' : (group.unlinkItemLabel ?? 'Gỡ')}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {group.totalCount > group.items.length && (
        <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-2 text-[11px] text-slate-500">
          Đang hiển thị {group.items.length} / {group.totalCount} mục liên kết (dùng “Gỡ tất cả” hoặc “Chuyển tất cả” để xử lý toàn bộ).
        </div>
      )}
    </section>
  );
};
