import React, { useState } from 'react';
import {
  Eye,
  Edit3,
  Copy,
  Trash2,
  FileText,
  List,
  CheckCircle,
  Clock,
  FilePlus,
  Layers,
  Lock,
} from 'lucide-react';
import { FormItem } from '../types';
import { FORM_STATUS_LABELS } from '../../shared/constants/statusTypes';
import { CmsIconButton } from '../../../../components/ui/CmsButton';
import { CmsPagination } from '../../../../components/ui/CmsPagination';
import { CmsSelectionCheckbox } from '../../../../components/ui/CmsSelectionCheckbox';

interface FormListProps {
  workspaceLocale?: 'vi' | 'en';
  forms: FormItem[];
  selectedFormIds: string[];
  onToggleSelectAll: (pageIds?: string[]) => void;
  onToggleSelectForm: (id: string) => void;
  onEditForm: (form: FormItem) => void;
  onOpenPreview: (form: FormItem) => void;
  onOpenSubmissions: (form: FormItem) => void;
  onDuplicateForm: (form: FormItem) => void;
  onDeleteForm: (id: string) => void;
  onQuickStatusToggle: (id: string, currentStatus: string) => void;
  onOpenUsedBy?: (form: FormItem) => void;
}

export const FormList: React.FC<FormListProps> = ({
  workspaceLocale = 'vi',
  forms,
  selectedFormIds,
  onToggleSelectAll,
  onToggleSelectForm,
  onEditForm,
  onOpenPreview,
  onOpenSubmissions,
  onDuplicateForm,
  onDeleteForm,
  onQuickStatusToggle,
  onOpenUsedBy,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const paginatedForms = forms.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selectablePageIds = paginatedForms
    .filter((f) => f.governance?.origin !== 'system')
    .map((f) => f.id);
  const isAllSelected =
    selectablePageIds.length > 0 && selectablePageIds.every((id) => selectedFormIds.includes(id));
  const isIndeterminate =
    selectablePageIds.some((id) => selectedFormIds.includes(id)) && !isAllSelected;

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
                  label="Chọn tất cả biểu mẫu tùy chỉnh trên trang"
                />
              </th>
              <th className="p-3">{workspaceLocale === "en" ? "Form Name & Title" : "Tên & Tiêu đề biểu mẫu"}</th>
              <th className="p-3 hidden xl:table-cell">{workspaceLocale === "en" ? "Embedded Locations" : "Vị trí đang dùng"}</th>
              <th className="p-3 w-36 hidden md:table-cell">{workspaceLocale === "en" ? "Submissions & Date" : "Thống kê & Ngày tạo"}</th>
              <th className="p-3 w-28 hidden sm:table-cell">{workspaceLocale === "en" ? "Status" : "Trạng thái"}</th>
              <th className="p-3 w-36 text-right">{workspaceLocale === "en" ? "Actions" : "Thao tác"}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
            {paginatedForms.map((form) => {
              const isSystem = form.governance?.origin === 'system';
              const isSelected = !isSystem && selectedFormIds.includes(form.id);

              return (
                <tr
                  key={form.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                >
                  {/* Checkbox */}
                  <td className="p-3 text-center align-middle">
                    <CmsSelectionCheckbox
                      checked={isSelected}
                      disabled={isSystem}
                      onChange={() => onToggleSelectForm(form.id)}
                      label={
                        isSystem
                          ? `Biểu mẫu cố định ${form.adminName} (không thể xóa)`
                          : `Chọn biểu mẫu ${form.adminName}`
                      }
                    />
                  </td>

                  {/* Admin Name + Display Title + Field count */}
                  <td className="p-3 align-middle">
                    <div className="min-w-0 max-w-[260px] xl:max-w-[340px] space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onEditForm(form)}
                          className="font-bold text-slate-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 text-left line-clamp-1 transition-colors cursor-pointer"
                        >
                          {form.adminName}
                        </button>
                        {isSystem && (
                          <span
                            title="Biểu mẫu cố định gắn trên website, không thể xóa"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 shrink-0"
                          >
                            <Lock className="w-2.5 h-2.5 text-slate-500" />
                            Cố định
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                        <span className="font-medium text-slate-600 dark:text-slate-300 truncate max-w-[190px]">
                          {form.title}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                          <FilePlus className="w-3 h-3 text-slate-400" />
                          {form.fields.length} trường
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Embedded Locations */}
                  <td className="p-3 align-middle hidden xl:table-cell">
                    {form.usedByPages && form.usedByPages.length > 0 ? (
                      <div
                        onClick={() => onOpenUsedBy?.(form)}
                        className="space-y-1 cursor-pointer group rounded-lg p-1 -m-1 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-colors"
                        title="Bấm để xem danh sách vị trí nhúng"
                      >
                        <div className="flex flex-col gap-0.5">
                          {form.usedByPages.slice(0, 2).map((page, idx) => (
                            <div
                              key={idx}
                              className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                              title={page.pageTitle}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                              <span className="font-semibold truncate max-w-[160px]">
                                {page.pageTitle}
                              </span>
                            </div>
                          ))}
                        </div>
                        {form.usedByPages.length > 2 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenUsedBy?.(form);
                            }}
                            className="inline-flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer text-left"
                          >
                            <span>+{form.usedByPages.length - 2} vị trí khác...</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenUsedBy?.(form);
                            }}
                            className="text-[10px] text-slate-400 group-hover:text-blue-500 hover:underline cursor-pointer block text-left"
                          >
                            Chi tiết vị trí
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">Chưa gắn vào trang</span>
                    )}
                  </td>

                  {/* Analytics & Created Date */}
                  <td className="p-3 align-middle whitespace-nowrap hidden md:table-cell">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {formatNumber(form.stats?.submissions ?? 0)}
                        </span>
                        <span className="text-[10px] text-slate-400">lượt gửi</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {new Date(form.createdAt).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="p-3 align-middle whitespace-nowrap hidden sm:table-cell">
                    {isSystem ? (
                      <span
                        title="Biểu mẫu cố định trên website luôn hoạt động"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${getStatusColor(form.status)}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        <span>{FORM_STATUS_LABELS[form.status]}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onQuickStatusToggle(form.id, form.status)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-all cursor-pointer ${getStatusColor(form.status)}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        <span>{FORM_STATUS_LABELS[form.status]}</span>
                      </button>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="p-3 text-right align-middle whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <CmsIconButton
                        onClick={() => onOpenPreview(form)}
                        icon={<Eye />}
                        size="sm"
                        aria-label="Xem trước biểu mẫu"
                        title="Xem trước biểu mẫu"
                      />
                      <CmsIconButton
                        onClick={() => onOpenUsedBy?.(form)}
                        icon={<Layers />}
                        size="sm"
                        aria-label="Vị trí nhúng"
                        title="Vị trí nhúng"
                      />
                      <CmsIconButton
                        onClick={() => onOpenSubmissions(form)}
                        icon={<CheckCircle />}
                        size="sm"
                        aria-label="Yêu cầu đã gửi"
                        title="Yêu cầu đã gửi"
                      />
                      <CmsIconButton
                        onClick={() => onDuplicateForm(form)}
                        icon={<Copy />}
                        size="sm"
                        aria-label="Nhân bản biểu mẫu"
                        title="Nhân bản biểu mẫu"
                      />
                      <CmsIconButton
                        onClick={() => onEditForm(form)}
                        icon={<Edit3 />}
                        size="sm"
                        aria-label="Chỉnh sửa biểu mẫu"
                        title="Chỉnh sửa biểu mẫu"
                      />
                      {isSystem ? (
                        <span title="Biểu mẫu cố định trên website, không thể xóa">
                          <CmsIconButton
                            icon={<Trash2 />}
                            size="sm"
                            disabled
                            className="opacity-30 cursor-not-allowed"
                            aria-label="Biểu mẫu cố định (Không thể xóa)"
                          />
                        </span>
                      ) : (
                        <CmsIconButton
                          onClick={() => onDeleteForm(form.id)}
                          icon={<Trash2 />}
                          size="sm"
                          variant="danger"
                          aria-label="Xóa biểu mẫu"
                          title="Xóa biểu mẫu"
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

      {forms.length === 0 && (
        <div className="py-12 text-center text-slate-500 dark:text-slate-400">
          <List className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="text-sm font-medium">Không có biểu mẫu nào</p>
          <p className="text-xs mt-1">Hãy tạo biểu mẫu mới để bắt đầu</p>
        </div>
      )}
      {forms.length > 0 && <CmsPagination currentPage={currentPage} pageSize={pageSize} totalCount={forms.length} itemLabel={workspaceLocale === "en" ? "forms" : "biểu mẫu"} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />}
    </div>
  );
};
