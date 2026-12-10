import React, { useState } from 'react';
import {
  UserCheck,
  Eye,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MoreVertical,
  SlidersHorizontal,
  ShieldAlert,
  Copy,
  Building2,
  Layers,
  Sparkles,
  ArrowUpDown,
  Filter,
} from 'lucide-react';
import { ContactRequest, ContactStatus, PriorityLevel, StaffMember } from './types';
import { getPriorityBadge, getSlaRemainingText, getSourceBadge, getStatusBadge, maskEmail, maskName } from './utils';
import { CmsBulkActionBar } from '../../components/ui/CmsBulkActionBar';
import { CmsSelectionCheckbox } from '../../components/ui/CmsSelectionCheckbox';
import { CmsPagination } from '../../components/ui/CmsPagination';

interface ContactListViewProps {
  contacts: ContactRequest[];
  selectedIds: string[];
  onToggleSelectAll: (pageIds?: string[]) => void;
  onToggleSelectOne: (id: string) => void;
  onSelectContact: (contact: ContactRequest) => void;
  onClaim: (contactId: string) => void;
  onOpenReassign: (contact: ContactRequest) => void;
  onQuickUpdateStatus: (contactId: string, status: ContactStatus) => void;
  onMarkSpam: (contact: ContactRequest) => void;
  onMarkDuplicate: (contact: ContactRequest) => void;
  // Bulk actions
  onBulkAssign: () => void;
  onBulkStatus: (status: ContactStatus) => void;
  onBulkSpam: () => void;
  onClearSelection: () => void;
}

export const ContactListView: React.FC<ContactListViewProps> = ({
  contacts,
  selectedIds,
  onToggleSelectAll,
  onToggleSelectOne,
  onSelectContact,
  onClaim,
  onOpenReassign,
  onQuickUpdateStatus,
  onMarkSpam,
  onMarkDuplicate,
  onBulkAssign,
  onBulkStatus,
  onBulkSpam,
  onClearSelection,
}) => {
  const [density, setDensity] = useState<'compact' | 'standard' | 'spacious'>('standard');
  const [showColumnSettings, setShowColumnSettings] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const paginatedContacts = contacts.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageIds = paginatedContacts.map((c) => c.id);

  const isAllSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
  const isIndeterminate = pageIds.some((id) => selectedIds.includes(id)) && !isAllSelected;

  const rowPadding =
    density === 'compact' ? 'py-2 px-3 text-xs' : density === 'spacious' ? 'py-4 px-4 text-sm' : 'py-3 px-3.5 text-xs';

  return (
    <div className="space-y-4">
      {/* TOOLBAR CONTROLS (DENSITY & COLUMNS) */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div>
          Hiển thị <span className="font-bold text-slate-800 dark:text-slate-200">{contacts.length}</span> yêu cầu
        </div>

        <div className="flex items-center gap-3">
          {/* Density Picker */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            {(['compact', 'standard', 'spacious'] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDensity(d)}
                className={`px-2 py-0.5 rounded-md font-medium transition-colors ${
                  density === d
                    ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-2xs font-bold'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {d === 'compact' ? 'Gọn' : d === 'standard' ? 'Vừa' : 'Rộng'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* DATA TABLE CONTAINER (Zero Horizontal Scroll - No Avatar Images) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden relative">
        <div className="overflow-x-hidden">
          <table className="cms-data-table text-left w-full">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-3 w-10 text-center">
                  <CmsSelectionCheckbox
                    checked={isAllSelected}
                    indeterminate={isIndeterminate}
                    onChange={() => onToggleSelectAll(pageIds)}
                    label="Chọn tất cả yêu cầu trên trang"
                  />
                </th>
                <th className="py-3 px-3">Mã & Người gửi</th>
                <th className="py-3 px-3">Nguồn & Đối tượng liên quan</th>
                <th className="py-3 px-3">Phụ trách & SLA</th>
                <th className="py-3 px-3 w-40">Trạng thái</th>
                <th className="py-3 px-3 text-right w-28">Thao tác</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {contacts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-slate-400">
                    Không tìm thấy yêu cầu liên hệ nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                paginatedContacts.map((contact) => {
                  const isSelected = selectedIds.includes(contact.id);
                  const sourceInfo = getSourceBadge(contact.source);
                  const statusInfo = getStatusBadge(contact.status);
                  const priorityInfo = getPriorityBadge(contact.priority);
                  const slaInfo = getSlaRemainingText(contact.sla_deadline, contact.status);

                  return (
                    <tr
                      key={contact.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group ${contact.is_unread ? 'font-medium' : ''}`}
                    >
                      <td className={`${rowPadding} text-center align-middle`}>
                        <CmsSelectionCheckbox
                          checked={isSelected}
                          onChange={() => onToggleSelectOne(contact.id)}
                          label={`Chọn yêu cầu ${contact.id}`}
                        />
                      </td>

                      {/* Col 1: Request ID & Sender */}
                      <td className={`${rowPadding} align-middle`}>
                        <div className="space-y-0.5 max-w-[220px] xl:max-w-[280px]">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              onClick={() => onSelectContact(contact)}
                              className="font-mono font-bold text-slate-900 dark:text-slate-100 hover:text-orange-600 dark:hover:text-orange-400 hover:underline"
                            >
                              {contact.id}
                            </button>
                            <span className="text-slate-300">•</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[140px]">
                              {contact.sender_name}
                            </span>
                            {contact.is_unread && (
                              <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" title="Chưa đọc" />
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono truncate">
                            {contact.sender_email}
                          </div>
                        </div>
                      </td>

                      {/* Col 2: Stacked Source & Related Object */}
                      <td className={`${rowPadding} align-middle`}>
                        <div className="space-y-1 max-w-[200px] xl:max-w-[260px]">
                          <div>
                            <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-full border ${sourceInfo.colorClass}`}>
                              {sourceInfo.label}
                            </span>
                          </div>
                          {contact.related_object ? (
                            <div className="font-semibold text-slate-700 dark:text-slate-300 text-xs truncate">
                              {contact.related_object.title}
                            </div>
                          ) : (
                            <div className="text-slate-400 text-[11px]">Liên hệ chung</div>
                          )}
                        </div>
                      </td>

                      {/* Col 3: Owner & SLA / Received Date (No Avatar img) */}
                      <td className={`${rowPadding} align-middle`}>
                        <div className="space-y-1">
                          {contact.owner_name ? (
                            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[160px]">
                              {contact.owner_name}
                              {contact.assigned_team ? ` (${contact.assigned_team})` : ''}
                            </div>
                          ) : (
                            <button
                              onClick={() => onClaim(contact.id)}
                              className="text-[11px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-lg transition-colors inline-flex items-center gap-1"
                            >
                              <UserCheck className="w-3 h-3" />
                              <span>Nhận xử lý</span>
                            </button>
                          )}
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className={`px-1.5 py-0.5 text-[10px] rounded font-bold ${priorityInfo.colorClass}`}>
                              {priorityInfo.label}
                            </span>
                            <span className={`font-semibold ${slaInfo.isOverdue ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-slate-500'}`}>
                              {slaInfo.text}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Col 4: Status & Date */}
                      <td className={`${rowPadding} align-middle`}>
                        <div className="space-y-1">
                          <select
                            value={contact.status}
                            onChange={(e) => onQuickUpdateStatus(contact.id, e.target.value as ContactStatus)}
                            className={`text-[11px] font-bold px-2 py-1 rounded-lg outline-none cursor-pointer ${statusInfo.colorClass}`}
                          >
                            <option value="new">Mới (New)</option>
                            <option value="assigned">Đã phân công</option>
                            <option value="in_progress">Đang xử lý</option>
                            <option value="resolved">Đã giải quyết</option>
                            <option value="closed">Đã đóng</option>
                            <option value="spam">Spam / Rác</option>
                            <option value="duplicate">Trùng lặp</option>
                          </select>
                          <div className="text-[11px] font-mono text-slate-400 pl-1">
                            {contact.created_at.substring(0, 16)}
                          </div>
                        </div>
                      </td>

                      {/* Col 5: Compact Actions */}
                      <td className={`text-right align-middle ${rowPadding}`}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onSelectContact(contact)}
                            className="p-1.5 text-slate-500 hover:text-orange-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => onOpenReassign(contact)}
                            className="p-1.5 text-slate-500 hover:text-orange-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Chuyển giao"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => onMarkSpam(contact)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 rounded-lg transition-colors"
                            title="Báo Spam"
                          >
                            <ShieldAlert className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <CmsPagination currentPage={currentPage} pageSize={pageSize} totalCount={contacts.length} itemLabel="yêu cầu" onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </div>

      {/* STICKY BULK ACTION BAR WHEN ITEMS ARE SELECTED */}
      <CmsBulkActionBar
        selectedCount={selectedIds.length}
        itemLabel="yêu cầu"
        onClear={onClearSelection}
        actions={[
          { label: 'Phân công', onClick: onBulkAssign, icon: UserCheck, variant: 'primary' },
          { label: 'Đang xử lý', onClick: () => onBulkStatus('in_progress'), icon: Clock },
          { label: 'Đã giải quyết', onClick: () => onBulkStatus('resolved'), icon: CheckCircle2 },
          { label: 'Báo spam', onClick: onBulkSpam, icon: ShieldAlert, variant: 'danger' },
        ]}
      />
    </div>
  );
};
