import React, { useState } from 'react';
import {
  Eye,
  Edit3,
  Trash2,
  FileText,
  List,
  Mail,
  Phone,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  UserCheck,
  UserPlus,
  MessageSquare,
  Plus,
  StickyNote,
} from 'lucide-react';
import { CustomerRequest } from '../types';
import { REQUEST_STATUS_LABELS } from '../../shared/constants/statusTypes';
import { CmsIconButton } from '../../../../components/ui/CmsButton';
import { CmsPagination } from '../../../../components/ui/CmsPagination';
import { CmsSelectionCheckbox } from '../../../../components/ui/CmsSelectionCheckbox';

interface RequestListProps {
  workspaceLocale?: 'vi' | 'en';
  requests: CustomerRequest[];
  selectedRequestIds: string[];
  totalCount?: number;
  currentPage?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  onToggleSelectAll: (pageIds?: string[]) => void;
  onToggleSelectRequest: (id: string) => void;
  onViewRequest: (request: CustomerRequest) => void;
  onDeleteRequest: (id: string) => void;
  onQuickStatusToggle: (id: string, currentStatus: string) => void;
  onReassignRequest?: (request: CustomerRequest) => void;
  onOpenNotesModal?: (request: CustomerRequest) => void;
}

export const RequestList: React.FC<RequestListProps> = ({
  workspaceLocale = 'vi',
  requests,
  selectedRequestIds,
  totalCount: controlledTotalCount,
  currentPage: controlledCurrentPage,
  pageSize: controlledPageSize,
  onPageChange: controlledOnPageChange,
  onPageSizeChange: controlledOnPageSizeChange,
  onToggleSelectAll,
  onToggleSelectRequest,
  onViewRequest,
  onDeleteRequest,
  onQuickStatusToggle,
  onReassignRequest,
  onOpenNotesModal,
}) => {
  const [internalCurrentPage, setInternalCurrentPage] = useState(1);
  const [internalPageSize, setInternalPageSize] = useState(10);

  const isServerPaged = controlledTotalCount !== undefined;
  const currentPage = controlledCurrentPage ?? internalCurrentPage;
  const pageSize = controlledPageSize ?? internalPageSize;
  const totalCount = controlledTotalCount ?? requests.length;

  const paginatedRequests = isServerPaged
    ? requests
    : requests.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handlePageChange = (page: number) => {
    if (controlledOnPageChange) {
      controlledOnPageChange(page);
    } else {
      setInternalCurrentPage(page);
    }
  };

  const handlePageSizeChange = (size: number) => {
    if (controlledOnPageSizeChange) {
      controlledOnPageSizeChange(size);
    } else {
      setInternalPageSize(size);
      setInternalCurrentPage(1);
    }
  };

  const pageIds = paginatedRequests.map((r) => r.id);
  const isAllSelected = pageIds.length > 0 && pageIds.every((id) => selectedRequestIds.includes(id));
  const isIndeterminate = pageIds.some((id) => selectedRequestIds.includes(id)) && !isAllSelected;

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      new: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300',
      processing: 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300',
      completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
      not_suitable: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
      cancelled: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300',
    };
    return colors[status] || colors.new;
  };

  const getStatusIcon = (status: string) => {
    const icons: Record<string, any> = {
      new: Clock,
      processing: AlertCircle,
      completed: CheckCircle,
      not_suitable: XCircle,
      cancelled: XCircle,
    };
    return icons[status] || Clock;
  };

  const getCustomerName = (request: CustomerRequest): string => {
    const nameField = request.submissionValues.find((v) => v.fieldKey === 'full_name' || v.fieldType === 'text');
    if (nameField?.valueText) {
      return nameField.valueText;
    }
    const emailField = request.submissionValues.find((v) => v.fieldKey === 'email' || v.fieldType === 'email');
    if (emailField?.valueText) {
      return emailField.valueText.split('@')[0];
    }
    const phoneField = request.submissionValues.find((v) => v.fieldKey === 'phone' || v.fieldType === 'phone');
    if (phoneField?.valueText) {
      return phoneField.valueText;
    }
    return 'Khách hàng';
  };

  const getCustomerEmail = (request: CustomerRequest): string => {
    const emailField = request.submissionValues.find((v) => v.fieldKey === 'email' || v.fieldType === 'email');
    return emailField?.valueText || '';
  };

  const getCustomerPhone = (request: CustomerRequest): string => {
    const phoneField = request.submissionValues.find((v) => v.fieldKey === 'phone' || v.fieldType === 'phone');
    return phoneField?.valueText || '';
  };

  const formatRelativeTime = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays < 7) return `${diffDays} ngày trước`;
    return date.toLocaleDateString('vi-VN');
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
      <div className="overflow-x-auto">
        <table className="cms-data-table text-left w-full">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-850 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 select-none">
              <th className="p-3 w-10 text-center">
                <CmsSelectionCheckbox
                  checked={isAllSelected}
                  onChange={() => onToggleSelectAll(pageIds)}
                  indeterminate={isIndeterminate}
                  label="Chọn tất cả yêu cầu trên trang"
                />
              </th>
              <th className="p-3">Khách hàng & Liên hệ</th>
              <th className="p-3 hidden md:table-cell">Biểu mẫu & Trang gửi</th>
              <th className="p-3 hidden xl:table-cell">Phụ trách & Ghi chú</th>
              <th className="p-3 w-36 hidden sm:table-cell">Trạng thái</th>
              <th className="p-3 w-32 text-right">Thao tác</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
            {paginatedRequests.map((request) => {
              const isSelected = selectedRequestIds.includes(request.id);
              const StatusIcon = getStatusIcon(request.status);
              const phone = getCustomerPhone(request);
              const email = getCustomerEmail(request);
              const name = getCustomerName(request);
              const notesCount = request.internalNotes?.length || 0;
              const latestNote = notesCount > 0 ? request.internalNotes[notesCount - 1] : null;

              const isEnterprise =
                request.tags?.includes('ai:enterprise') ||
                request.tags?.includes('vip') ||
                request.priority === 'urgent';
              const isIrrelevant =
                request.tags?.includes('ai:irrelevant') ||
                request.status === 'not_suitable';

              return (
                <tr
                  key={request.id}
                  className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors ${
                    isEnterprise ? 'border-l-2 border-l-slate-900 dark:border-l-slate-100' : ''
                  }`}
                >
                  <td className="p-3 text-center align-middle">
                    <CmsSelectionCheckbox
                      checked={isSelected}
                      onChange={() => onToggleSelectRequest(request.id)}
                      label={`Chọn yêu cầu của ${name}`}
                    />
                  </td>

                  {/* Col 1: Stacked Customer Name + Phone & Email */}
                  <td className="p-3 align-middle">
                    <div className="min-w-0 max-w-[230px] xl:max-w-[300px] space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onViewRequest(request)}
                          className="font-bold text-slate-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 text-left line-clamp-1 transition-colors cursor-pointer"
                        >
                          {name}
                        </button>
                        {isEnterprise && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 shrink-0">
                            Doanh nghiệp
                          </span>
                        )}
                        {isIrrelevant && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shrink-0">
                            Không phù hợp
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500 font-mono">
                        {phone && (
                          <a href={`tel:${phone}`} className="font-semibold text-slate-700 dark:text-slate-300 hover:text-orange-600">
                            {phone}
                          </a>
                        )}
                        {phone && email && <span className="text-slate-300">•</span>}
                        {email && <span className="truncate max-w-[150px]">{email}</span>}
                      </div>
                    </div>
                  </td>

                  {/* Col 2: Stacked Form / CTA + Source Page & Time */}
                  <td className="p-3 align-middle hidden md:table-cell">
                    <div className="min-w-0 max-w-[220px] xl:max-w-[280px] space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[150px]">
                          {request.sourceConfig.formName || 'Biểu mẫu liên hệ'}
                        </span>
                        {request.sourceConfig.ctaName && (
                          <span className="inline-block bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 px-1.5 py-0.5 rounded text-[10px] font-medium truncate max-w-[110px]">
                            {request.sourceConfig.ctaName}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate" title={request.sourceConfig.pageUrl}>
                        <span>{request.sourceConfig.pageTitle || request.sourceConfig.pageUrl || '—'}</span>
                        <span className="text-slate-300"> • </span>
                        <span>{formatRelativeTime(request.sourceConfig.submittedAt || request.createdAt)}</span>
                      </div>
                    </div>
                  </td>

                  {/* Col 3: Stacked Assignee & Notes */}
                  <td className="p-3 align-middle hidden xl:table-cell">
                    <div className="min-w-0 max-w-[200px] xl:max-w-[250px] space-y-1">
                      {request.assignedUserName ? (
                        <button
                          type="button"
                          onClick={() => onReassignRequest?.(request)}
                          className="font-bold text-slate-800 dark:text-slate-200 hover:text-orange-600 truncate block text-left transition-colors cursor-pointer text-xs"
                          title="Bấm để đổi người phụ trách"
                        >
                          {request.assignedUserName}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onReassignRequest?.(request)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 hover:border-orange-500 hover:text-orange-600 text-[11px] font-medium transition-colors cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>Chưa phân công</span>
                        </button>
                      )}

                      {notesCount > 0 && latestNote ? (
                        <button
                          type="button"
                          onClick={() => onOpenNotesModal?.(request)}
                          className="flex items-center gap-1.5 text-left group cursor-pointer"
                          title={`Xem toàn bộ ${notesCount} ghi chú`}
                        >
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold shrink-0">
                            <MessageSquare className="w-2.5 h-2.5" />
                            {notesCount}
                          </span>
                          <span className="text-[11px] text-slate-500 truncate max-w-[130px] group-hover:text-orange-600">
                            {latestNote.content}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenNotesModal?.(request)}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-orange-600 font-medium transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Thêm ghi chú</span>
                        </button>
                      )}
                    </div>
                  </td>

                  {/* Col 4: Trạng thái */}
                  <td className="p-3 align-middle whitespace-nowrap hidden sm:table-cell">
                    <button
                      type="button"
                      onClick={() => onQuickStatusToggle(request.id, request.status)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-all cursor-pointer ${getStatusColor(request.status)}`}
                      title="Bấm để đổi nhanh trạng thái tiếp theo"
                    >
                      <StatusIcon className="w-3 h-3" />
                      <span>{REQUEST_STATUS_LABELS[request.status]}</span>
                    </button>
                  </td>

                  {/* Col 5: Actions */}
                  <td className="p-3 text-right align-middle whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <CmsIconButton
                        onClick={() => onViewRequest(request)}
                        icon={<Eye />}
                        size="sm"
                        aria-label="Xem chi tiết"
                        title="Xem chi tiết"
                      />
                      <CmsIconButton
                        onClick={() => onReassignRequest?.(request)}
                        icon={<UserCheck />}
                        size="sm"
                        aria-label="Gán người phụ trách"
                        title="Gán người phụ trách"
                      />
                      <CmsIconButton
                        onClick={() => onOpenNotesModal?.(request)}
                        icon={<MessageSquare />}
                        size="sm"
                        aria-label="Ghi chú nội bộ"
                        title="Ghi chú nội bộ"
                      />
                      <CmsIconButton
                        onClick={() => onDeleteRequest(request.id)}
                        icon={<Trash2 />}
                        size="sm"
                        variant="danger"
                        aria-label="Xóa"
                        title="Xóa"
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {requests.length === 0 && (
        <div className="py-12 text-center text-slate-500 dark:text-slate-400">
          <List className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="text-sm font-medium">Không có yêu cầu nào</p>
          <p className="text-xs mt-1">Chưa có yêu cầu từ khách hàng</p>
        </div>
      )}
      {requests.length > 0 && (
        <CmsPagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalCount={totalCount}
          itemLabel={workspaceLocale === "en" ? "requests" : "yêu cầu"}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      )}
    </div>
  );
};
