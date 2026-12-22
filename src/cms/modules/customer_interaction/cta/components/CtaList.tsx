import React, { useState } from 'react';
import {
  Eye,
  Edit3,
  Copy,
  Trash2,
  FileText,
  List,
  TrendingUp,
  TrendingDown,
  Minus,
  MapPin,
  Lock,
} from 'lucide-react';
import { CtaItem } from '../types';
import { CTA_STATUS_LABELS } from '../../shared/constants/statusTypes';
import { CmsIconButton } from '../../../../components/ui/CmsButton';
import { CmsPagination } from '../../../../components/ui/CmsPagination';
import { CmsSelectionCheckbox } from '../../../../components/ui/CmsSelectionCheckbox';

interface CtaListProps {
  workspaceLocale?: 'vi' | 'en';
  ctas: CtaItem[];
  selectedCtaIds: string[];
  onToggleSelectAll: (pageIds?: string[]) => void;
  onToggleSelectCta: (id: string) => void;
  onEditCta: (cta: CtaItem) => void;
  onOpenPreview: (cta: CtaItem) => void;
  onOpenUsedBy: (cta: CtaItem) => void;
  onDuplicateCta: (cta: CtaItem) => void;
  onDeleteCta: (id: string) => void;
  onQuickStatusToggle: (id: string, currentStatus: string) => void;
}

export const CtaList: React.FC<CtaListProps> = ({
  workspaceLocale = 'vi',
  ctas,
  selectedCtaIds,
  onToggleSelectAll,
  onToggleSelectCta,
  onEditCta,
  onOpenPreview,
  onOpenUsedBy,
  onDuplicateCta,
  onDeleteCta,
  onQuickStatusToggle,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const paginatedCtas = ctas.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selectablePageIds = paginatedCtas
    .filter((c) => c.governance?.origin !== 'system')
    .map((c) => c.id);
  const isAllSelected =
    selectablePageIds.length > 0 && selectablePageIds.every((id) => selectedCtaIds.includes(id));
  const isIndeterminate =
    selectablePageIds.some((id) => selectedCtaIds.includes(id)) && !isAllSelected;

  const getTrendIcon = (trend?: 'up' | 'down' | 'flat') => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-3 h-3 text-emerald-500" />;
      case 'down':
        return <TrendingDown className="w-3 h-3 text-red-500" />;
      default:
        return <Minus className="w-3 h-3 text-slate-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
      inactive: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300',
      draft: 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300',
      archived: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
    };
    return colors[status] || colors.draft;
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const getActionTypeLabel = (type: string): string => {
    const map: Record<string, string> = {
      open_form: 'Mở biểu mẫu',
      embed_form_page: 'Trang Form nhúng',
      redirect_internal: 'Điều hướng nội bộ',
      redirect_external: 'Liên kết ngoài',
      scroll_to_section: 'Cuộn tới mục',
      download_file: 'Tải tài liệu',
      call_phone: 'Gọi hotline',
      send_email: 'Gửi email',
      navigate_url: 'Chuyển trang',
      url: 'Chuyển trang',
      link: 'Mở liên kết',
      phone_call: 'Gọi điện',
      call: 'Gọi điện',
      email: 'Gửi email',
      scroll: 'Cuộn tới mục',
      scroll_to: 'Cuộn tới mục',
      download: 'Tải tài liệu',
    };
    return map[type] || type;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
      <div className="overflow-x-auto">
        <table className="cms-data-table w-full text-left">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-800/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 select-none">
              <th className="p-3 w-10 text-center">
                <CmsSelectionCheckbox
                  checked={isAllSelected}
                  disabled={selectablePageIds.length === 0}
                  onChange={() => onToggleSelectAll(selectablePageIds)}
                  indeterminate={isIndeterminate}
                  label="Chọn tất cả CTA tùy chỉnh trên trang"
                />
              </th>
              <th className="p-3">{workspaceLocale === "en" ? "CTA & Button Label" : "Tên nút & Nội dung hiển thị"}</th>
              <th className="p-3 hidden xl:table-cell">{workspaceLocale === "en" ? "Embedded Locations" : "Vị trí đang dùng"}</th>
              <th className="p-3 w-36 hidden md:table-cell">{workspaceLocale === "en" ? "Origin & Updated" : "Phân loại & Cập nhật"}</th>
              <th className="p-3 w-28 hidden sm:table-cell">{workspaceLocale === "en" ? "Status" : "Trạng thái"}</th>
              <th className="p-3 w-32 text-right">{workspaceLocale === "en" ? "Actions" : "Thao tác"}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
            {paginatedCtas.map((cta) => {
              const isSystem = cta.governance?.origin === 'system';
              const isSelected = !isSystem && selectedCtaIds.includes(cta.id);

              return (
                <tr
                  key={cta.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                >
                  {/* Checkbox */}
                  <td className="p-3 text-center align-middle">
                    <CmsSelectionCheckbox
                      checked={isSelected}
                      disabled={isSystem}
                      onChange={() => onToggleSelectCta(cta.id)}
                      label={
                        isSystem
                          ? `CTA cố định ${cta.adminName} (không thể xóa)`
                          : `Chọn CTA ${cta.adminName}`
                      }
                    />
                  </td>

                  {/* Admin Name + Display Text + Action Type */}
                  <td className="p-3 align-middle">
                    <div className="min-w-0 max-w-[260px] xl:max-w-[340px] space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onEditCta(cta)}
                          className="font-bold text-slate-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 text-left line-clamp-1 transition-colors cursor-pointer"
                        >
                          {cta.adminName}
                        </button>
                        {isSystem && (
                          <span
                            title="CTA cố định gắn trên website, không thể xóa"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 shrink-0"
                          >
                            <Lock className="w-2.5 h-2.5 text-slate-500" />
                            Cố định
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[180px]">
                          Nhãn nút: “{cta.displayText}”
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400">
                          {getActionTypeLabel(cta.actionConfig.type)}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Embedded Locations */}
                  <td className="p-3 align-middle hidden xl:table-cell">
                    {cta.usedByPages && cta.usedByPages.length > 0 ? (
                      <div className="space-y-1">
                        <div className="flex flex-col gap-0.5">
                          {cta.usedByPages.slice(0, 2).map((page, idx) => (
                            <div
                              key={idx}
                              className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300"
                              title={page.pageTitle}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
                              <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[160px]">
                                {page.pageTitle}
                              </span>
                            </div>
                          ))}
                        </div>
                        {cta.usedByPages.length > 2 ? (
                          <button
                            type="button"
                            onClick={() => onOpenUsedBy(cta)}
                            className="inline-flex items-center gap-1 text-[10px] text-orange-600 dark:text-orange-400 hover:underline font-bold cursor-pointer"
                          >
                            <span>+{cta.usedByPages.length - 2} vị trí khác...</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenUsedBy(cta)}
                            className="text-[10px] text-slate-400 hover:text-orange-500 hover:underline cursor-pointer"
                          >
                            Chi tiết vị trí
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">Chưa gắn vào trang</span>
                    )}
                  </td>

                  {/* Origin & Updated Date */}
                  <td className="p-3 align-middle whitespace-nowrap hidden md:table-cell">
                    <div className="space-y-0.5">
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        {cta.governance?.origin === 'system' ? 'CTA hệ thống' : 'CTA tùy chỉnh'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {new Date(cta.updatedAt || cta.createdAt).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="p-3 align-middle whitespace-nowrap hidden sm:table-cell">
                    {isSystem ? (
                      <span
                        title="CTA cố định trên website luôn hoạt động"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${getStatusColor(cta.status)}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        <span>{CTA_STATUS_LABELS[cta.status]}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onQuickStatusToggle(cta.id, cta.status)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-all cursor-pointer ${getStatusColor(cta.status)}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        <span>{CTA_STATUS_LABELS[cta.status]}</span>
                      </button>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="p-3 text-right align-middle whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <CmsIconButton
                        onClick={() => onOpenPreview(cta)}
                        icon={<Eye />}
                        size="sm"
                        aria-label="Xem trước CTA"
                        title="Xem trước CTA"
                      />
                      <CmsIconButton
                        onClick={() => onOpenUsedBy(cta)}
                        icon={<FileText />}
                        size="sm"
                        aria-label="Vị trí nhúng"
                        title="Vị trí nhúng"
                      />
                      <CmsIconButton
                        onClick={() => onDuplicateCta(cta)}
                        icon={<Copy />}
                        size="sm"
                        aria-label="Nhân bản CTA"
                        title="Nhân bản CTA"
                      />
                      <CmsIconButton
                        onClick={() => onEditCta(cta)}
                        icon={<Edit3 />}
                        size="sm"
                        aria-label="Chỉnh sửa CTA"
                        title="Chỉnh sửa CTA"
                      />
                      {isSystem ? (
                        <span title="CTA cố định trên website, không thể xóa">
                          <CmsIconButton
                            icon={<Trash2 />}
                            size="sm"
                            disabled
                            className="opacity-30 cursor-not-allowed"
                            aria-label="CTA cố định (Không thể xóa)"
                          />
                        </span>
                      ) : (
                        <CmsIconButton
                          onClick={() => onDeleteCta(cta.id)}
                          icon={<Trash2 />}
                          size="sm"
                          variant="danger"
                          aria-label="Xóa CTA"
                          title="Xóa CTA"
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {ctas.length === 0 && (
        <div className="py-12 text-center text-slate-500 dark:text-slate-400">
          <List className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="text-sm font-medium">Không có CTA nào</p>
          <p className="text-xs mt-1">Hãy tạo CTA mới để bắt đầu</p>
        </div>
      )}
      {ctas.length > 0 && <CmsPagination currentPage={currentPage} pageSize={pageSize} totalCount={ctas.length} itemLabel={workspaceLocale === "en" ? "CTAs" : "CTA"} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />}
    </div>
  );
};
