import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  Filter,
  Download,
  User,
  Clock,
  CheckCircle,
  AlertCircle,
  MessageSquareText,
  Calendar,
  RotateCcw,
  FileSpreadsheet,
  X,
  FileText,
  MousePointer2,
  Globe,
  UserCheck,
  MessageSquare,
  Loader2,
  XCircle,
} from 'lucide-react';
import type { CustomerRequest, RequestFilterState, RequestListTabType } from './types';
import type { CustomerRequestModuleData } from '../../../data/CustomerInteractionDataSource';
import type {
  CustomerRequestEventOption,
  CustomerRequestListResponse,
} from '@/features/customer-requests/types';
import { RequestList } from './components/RequestList';
import { RequestDetailPage } from './components/RequestDetailPage';
import { RequestFilterBar } from './components/RequestFilterBar';
import { RequestReassignModal, type AssignableStaffItem } from './components/RequestReassignModal';
import { RequestQuickNotesModal } from './components/RequestQuickNotesModal';
import { REQUEST_STATUSES, REQUEST_STATUS_LABELS, PRIORITY_LABELS } from '../shared/constants/statusTypes';
import type { PriorityLevel, RequestStatus } from '../shared/constants/statusTypes';
import { CmsPageHeader } from '../../../components/ui/CmsPageHeader';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { CmsButton } from '../../../components/ui/CmsButton';
import { CmsBulkActionBar } from '../../../components/ui/CmsBulkActionBar';
import { CmsTrashConfirmDialog, type CmsTrashConfirmItem } from '@/shared/ui/cms/CmsTrashConfirmDialog';

function formatCustomerRequestTrashItem(request: CustomerRequest): CmsTrashConfirmItem {
  const getVal = (keys: string[], fieldType?: string) =>
    request.submissionValues?.find(
      (v) => keys.includes(v.fieldKey) || (fieldType ? v.fieldType === fieldType : false)
    )?.valueText?.trim() || '';

  const name = getVal(['full_name', 'fullname', 'name']);
  const email = getVal(['email'], 'email');
  const phone = getVal(['phone', 'telephone'], 'phone');
  const label = name || email || phone || request.sourceConfig?.formName || request.id;

  const formName = request.sourceConfig?.formName?.trim();
  const pageTitle = request.sourceConfig?.pageTitle?.trim();
  const contactHint = email && email !== label ? email : phone && phone !== label ? phone : '';
  const sublabel = [
    formName,
    pageTitle && pageTitle !== formName ? pageTitle : undefined,
    contactHint || undefined,
    request.id,
  ]
    .filter(Boolean)
    .join(' · ');

  return {
    id: request.id,
    label,
    sublabel: sublabel || undefined,
  };
}

export interface CustomerRequestManagerProps {
  data?: CustomerRequestModuleData;
  serverData?: CustomerRequestListResponse;
  workspaceLocale?: 'vi' | 'en';
  capabilities?: {
    edit?: boolean;
    delete?: boolean;
  };
  onRefresh?: () => void;
}

export const CustomerRequestManager: React.FC<CustomerRequestManagerProps> = ({
  data,
  serverData,
  workspaceLocale = 'vi',
  capabilities = { edit: true, delete: true },
  onRefresh,
}) => {
  const initialRequests = serverData?.requests ?? data?.requests ?? [];
  const initialTotalCount = serverData?.totalCount ?? initialRequests.length;
  const dict = getCmsDictionary(workspaceLocale);
  const [requests, setRequests] = useState<CustomerRequest[]>(initialRequests);
  const [totalCount, setTotalCount] = useState<number>(initialTotalCount);
  const [eventOptions, setEventOptions] = useState<CustomerRequestEventOption[]>(
    serverData?.eventOptions ?? []
  );
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [selectedRequestIds, setSelectedRequestIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<RequestFilterState>({
    searchQuery: '',
    tab: 'all',
  });
  const [viewMode, setViewMode] = useState<'list' | 'detail'>('list');
  const [selectedRequest, setSelectedRequest] = useState<CustomerRequest | null>(null);

  // Modals state
  const [reassignModalData, setReassignModalData] = useState<{
    isOpen: boolean;
    requests: CustomerRequest[];
  }>({
    isOpen: false,
    requests: [],
  });

  const [notesModalData, setNotesModalData] = useState<{
    isOpen: boolean;
    request: CustomerRequest | null;
  }>({
    isOpen: false,
    request: null,
  });

  const [trashTargets, setTrashTargets] = useState<CustomerRequest[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const filterStateRef = React.useRef({ filter, currentPage });
  filterStateRef.current = { filter, currentPage };

  const { toast } = useCmsToast();
  const showToast = (msg: string, type: 'success' | 'error' | 'warning' = 'success') => {
    if (type === 'error') toast.error(msg);
    else if (type === 'warning') toast.warning(msg);
    else toast.success(msg);
  };

  // Sync when serverData updates (avoid overwriting active filtered/paged views on router.refresh())
  useEffect(() => {
    const { filter: f, currentPage: p } = filterStateRef.current;
    const isFilteredOrPaged = Boolean(
      p > 1 ||
        f.tab !== 'all' ||
        f.searchQuery.trim() ||
        f.status ||
        f.formId ||
        f.eventId ||
        f.ctaId ||
        f.assignedUserId ||
        f.dateFrom ||
        f.dateTo
    );
    if (serverData?.requests && !isFilteredOrPaged) {
      setRequests(serverData.requests);
      setTotalCount(serverData.totalCount ?? serverData.requests.length);
    }
    if (serverData?.eventOptions) {
      setEventOptions(serverData.eventOptions);
    }
  }, [serverData]);

  // Sync initial tab / form / event from URL query string (e.g. /cms/customer-requests?tab=new&eventId=46)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    const formIdParam = params.get('formId');
    const eventIdParam = params.get('eventId');
    const validTabs: RequestListTabType[] = ['all', 'new', 'processing', 'completed', 'not_suitable', 'cancelled'];
    const hasTab = Boolean(tabParam && validTabs.includes(tabParam as RequestListTabType) && tabParam !== 'all');
    if (hasTab || formIdParam || eventIdParam) {
      setFilter((prev) => ({
        ...prev,
        ...(hasTab ? { tab: tabParam as RequestListTabType } : {}),
        ...(formIdParam || eventIdParam
          ? {
              formId: eventIdParam ? 'event_registration' : formIdParam || undefined,
              eventId: eventIdParam || undefined,
            }
          : {}),
      }));
      setCurrentPage(1);
    }
  }, []);

  // Track whether we've already done the initial mount
  const isInitialMount = React.useRef(true);

  // Fetch from server when page, pageSize, filter or workspace changes
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      // If serverData or data was provided, use it for the very first render without refetching
      if (serverData || data) {
        return;
      }
    }

    let ignore = false;
    setIsLoading(true);

    const params = new URLSearchParams();
    params.set('workspace', workspaceLocale);
    params.set('page', String(currentPage));
    params.set('pageSize', String(pageSize));
    if (filter.tab && filter.tab !== 'all') params.set('tab', filter.tab);
    if (filter.searchQuery.trim()) params.set('searchQuery', filter.searchQuery.trim());
    if (filter.status) params.set('status', filter.status);
    if (filter.formId) params.set('formId', filter.formId);
    if (filter.eventId) params.set('eventId', filter.eventId);
    if (filter.ctaId) params.set('ctaId', filter.ctaId);
    if (filter.assignedUserId) params.set('assignedUserId', filter.assignedUserId);
    if (filter.dateFrom) params.set('dateFrom', filter.dateFrom);
    if (filter.dateTo) params.set('dateTo', filter.dateTo);

    fetch(`/api/cms/customer-requests?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: CustomerRequestListResponse | null) => {
        if (!ignore && json) {
          setRequests(json.requests || []);
          setTotalCount(json.totalCount || 0);
          if (json.eventOptions) {
            setEventOptions(json.eventOptions);
          }
        }
      })
      .catch((err) => {
        console.error('[CustomerRequestManager] Failed to fetch requests:', err);
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [
    workspaceLocale,
    currentPage,
    pageSize,
    filter.tab,
    filter.searchQuery,
    filter.status,
    filter.formId,
    filter.eventId,
    filter.ctaId,
    filter.assignedUserId,
    filter.dateFrom,
    filter.dateTo,
    refreshTick,
  ]);

  // Handle URL-based navigation
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const detailMatch = path.match(/\/cms\/customer-requests\/detail\/(.+)/);

      if (detailMatch) {
        const requestId = detailMatch[1];
        const request = requests.find((r) => r.id === requestId);
        if (request) {
          setSelectedRequest(request);
          setViewMode('detail');
        } else {
          // If not in current page's list, fetch detail from API
          fetch(`/api/cms/customer-requests/${encodeURIComponent(requestId)}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
              if (data?.request) {
                setSelectedRequest(data.request);
                setViewMode('detail');
              } else {
                setViewMode('list');
                setSelectedRequest(null);
              }
            })
            .catch(() => {
              setViewMode('list');
              setSelectedRequest(null);
            });
        }
      } else {
        setViewMode('list');
        setSelectedRequest(null);
      }
    };

    // Initial check
    handlePopState();

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [requests]);

  // Extract available staff members from serverData (cic_users)
  const staffMembers: AssignableStaffItem[] = useMemo(() => {
    if (serverData?.staffMembers && serverData.staffMembers.length > 0) {
      return serverData.staffMembers.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        username: s.username,
        role: s.role,
      }));
    }
    return [];
  }, [serverData?.staffMembers]);

  // Extract filter options from serverData or local dataset
  const formOptions = useMemo(() => {
    if (serverData?.formOptions && serverData.formOptions.length > 0) {
      return serverData.formOptions;
    }
    const map = new Map<string, string>();
    requests.forEach((r) => {
      if (r.sourceConfig?.formId && r.sourceConfig?.formName) {
        map.set(r.sourceConfig.formId, r.sourceConfig.formName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [serverData?.formOptions, requests]);

  const ctaOptions = useMemo(() => {
    if (serverData?.ctaOptions && serverData.ctaOptions.length > 0) {
      return serverData.ctaOptions;
    }
    const map = new Map<string, string>();
    requests.forEach((r) => {
      if (r.sourceConfig?.ctaId && r.sourceConfig?.ctaName) {
        map.set(r.sourceConfig.ctaId, r.sourceConfig.ctaName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [serverData?.ctaOptions, requests]);

  const assigneeOptions = useMemo(() => {
    const map = new Map<string, string>();
    staffMembers.forEach((m) => {
      map.set(m.id, m.name);
    });
    requests.forEach((r) => {
      if (r.assignedUserId && r.assignedUserName) {
        map.set(r.assignedUserId, r.assignedUserName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [staffMembers, requests]);

  // Overall counts for tabs
  const stats = useMemo(() => {
    if (serverData?.stats) {
      return serverData.stats;
    }
    const active = requests.filter((r) => !r.deletedAt);
    return {
      all: active.length,
      new: active.filter((r) => r.status === 'new').length,
      processing: active.filter((r) => ['received', 'processing', 'contacted'].includes(r.status)).length,
      completed: active.filter((r) => r.status === 'completed').length,
      not_suitable: active.filter((r) => r.status === 'not_suitable').length,
      cancelled: active.filter((r) => r.status === 'cancelled').length,
    };
  }, [serverData?.stats, requests]);

  // Check if any filters are active
  const hasActiveFilters = Boolean(
    filter.searchQuery.trim() ||
      filter.status ||
      filter.formId ||
      filter.eventId ||
      filter.ctaId ||
      filter.assignedUserId ||
      filter.dateFrom ||
      filter.dateTo ||
      filter.tab !== 'all'
  );

  const handleResetFilters = () => {
    setCurrentPage(1);
    setFilter({
      searchQuery: '',
      status: undefined,
      formId: undefined,
      eventId: undefined,
      ctaId: undefined,
      assignedUserId: undefined,
      tab: 'all',
      dateFrom: undefined,
      dateTo: undefined,
    });
  };

  const isServerBacked = Boolean(serverData) || !data;

  // Multi-condition filtering
  // When backed by /api/cms/customer-requests, filtering is already performed authoritatively on the server
  // (including legacy contact:* rows whose sourceConfig.formId does not match the synthetic 'contact' key).
  const filteredRequests = useMemo(() => {
    if (isServerBacked) {
      return requests.filter((request) => !request.deletedAt);
    }

    return requests.filter((request) => {
      if (request.deletedAt) return false;

      // Tab filter
      if (filter.tab && filter.tab !== 'all') {
        if (filter.tab === 'new' && request.status !== 'new') return false;
        if (
          filter.tab === 'processing' &&
          !['received', 'processing', 'contacted'].includes(request.status)
        )
          return false;
        if (filter.tab === 'completed' && request.status !== 'completed') return false;
        if (filter.tab === 'not_suitable' && request.status !== 'not_suitable') return false;
        if (filter.tab === 'cancelled' && request.status !== 'cancelled') return false;
      }

      // Search filter across submission values, metadata, form/CTA/page names
      if (filter.searchQuery.trim()) {
        const query = filter.searchQuery.toLowerCase();
        const valuesString = (request.submissionValues || [])
          .map((v) => `${v.fieldLabel} ${v.valueText || ''}`)
          .join(' ')
          .toLowerCase();
        const formName = (request.sourceConfig?.formName || '').toLowerCase();
        const ctaName = (request.sourceConfig?.ctaName || '').toLowerCase();
        const pageTitle = (request.sourceConfig?.pageTitle || '').toLowerCase();
        const pageUrl = (request.sourceConfig?.pageUrl || '').toLowerCase();
        const reqId = request.id.toLowerCase();
        const assigneeName = (request.assignedUserName || '').toLowerCase();

        const matches =
          valuesString.includes(query) ||
          formName.includes(query) ||
          ctaName.includes(query) ||
          pageTitle.includes(query) ||
          pageUrl.includes(query) ||
          reqId.includes(query) ||
          assigneeName.includes(query);

        if (!matches) return false;
      }

      // Status filter
      if (filter.status && request.status !== filter.status) return false;

      // Form filter
      if (filter.formId && request.sourceConfig?.formId !== filter.formId) return false;

      // Event filter
      if (filter.eventId && request.sourceConfig?.pageId !== filter.eventId) return false;

      // CTA filter
      if (filter.ctaId && request.sourceConfig?.ctaId !== filter.ctaId) return false;

      // Assignee filter
      if (filter.assignedUserId) {
        if (filter.assignedUserId === 'unassigned') {
          if (request.assignedUserId) return false;
        } else if (request.assignedUserId !== filter.assignedUserId) {
          return false;
        }
      }

      // Date range filter
      if (filter.dateFrom) {
        const fromDate = new Date(filter.dateFrom);
        fromDate.setHours(0, 0, 0, 0);
        const reqDate = new Date(request.sourceConfig?.submittedAt || request.createdAt);
        if (reqDate < fromDate) return false;
      }

      if (filter.dateTo) {
        const toDate = new Date(filter.dateTo);
        toDate.setHours(23, 59, 59, 999);
        const reqDate = new Date(request.sourceConfig?.submittedAt || request.createdAt);
        if (reqDate > toDate) return false;
      }

      return true;
    });
  }, [isServerBacked, requests, filter]);

  // Export CSV for entire matching dataset (not limited to 1 page)
  const handleExportCSV = async () => {
    if (totalCount === 0) {
      showToast(
        workspaceLocale === 'en'
          ? 'No customer requests match the active filter to export.'
          : 'Không có dữ liệu yêu cầu nào phù hợp với bộ lọc để xuất file.',
        'warning'
      );
      return;
    }

    setIsExporting(true);
    try {
      const params = new URLSearchParams();
      params.set('workspace', workspaceLocale);
      params.set('format', 'xlsx');
      if (filter.tab && filter.tab !== 'all') params.set('tab', filter.tab);
      if (filter.searchQuery.trim()) params.set('searchQuery', filter.searchQuery.trim());
      if (filter.status) params.set('status', filter.status);
      if (filter.formId) params.set('formId', filter.formId);
      if (filter.eventId) params.set('eventId', filter.eventId);
      if (filter.ctaId) params.set('ctaId', filter.ctaId);
      if (filter.assignedUserId) params.set('assignedUserId', filter.assignedUserId);
      if (filter.dateFrom) params.set('dateFrom', filter.dateFrom);
      if (filter.dateTo) params.set('dateTo', filter.dateTo);

      const res = await fetch(`/api/cms/customer-requests/export?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`Export request failed with status: ${res.status}`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);

      // Extract filename from response header if available
      const disposition = res.headers.get('content-disposition');
      let filename = `Bao_cao_yeu_cau_khach_hang_${new Date().toISOString().slice(0, 10)}.xlsx`;
      if (disposition && disposition.includes('filename=')) {
        const match = disposition.match(/filename="?([^"]+)"?/);
        if (match?.[1]) filename = match[1];
      }

      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast(
        workspaceLocale === 'en'
          ? `Successfully exported all ${totalCount} matching requests to Excel (.xlsx).`
          : `Đã xuất thành công toàn bộ ${totalCount} yêu cầu phù hợp ra file Excel (.xlsx).`,
        'success'
      );
    } catch (err) {
      console.error('[handleExportCSV error]', err);
      showToast(
        workspaceLocale === 'en'
          ? 'Failed to export customer requests. Please try again.'
          : 'Có lỗi xảy ra khi xuất file Excel. Vui lòng thử lại.',
        'error'
      );
    } finally {
      setIsExporting(false);
    }
  };

  // Handlers
  const handleToggleSelectAll = (pageIds?: string[]) => {
    if (pageIds && pageIds.length > 0) {
      const allSelected = pageIds.every((id) => selectedRequestIds.includes(id));
      if (allSelected) {
        setSelectedRequestIds((prev) => prev.filter((id) => !pageIds.includes(id)));
      } else {
        setSelectedRequestIds((prev) => Array.from(new Set([...prev, ...pageIds])));
      }
      return;
    }
    if (selectedRequestIds.length === filteredRequests.length) {
      setSelectedRequestIds([]);
    } else {
      setSelectedRequestIds(filteredRequests.map((r) => r.id));
    }
  };

  const handleToggleSelectRequest = (id: string) => {
    if (selectedRequestIds.includes(id)) {
      setSelectedRequestIds(selectedRequestIds.filter((item) => item !== id));
    } else {
      setSelectedRequestIds([...selectedRequestIds, id]);
    }
  };

  const handleViewDetail = (request: CustomerRequest) => {
    setSelectedRequest(request);
    setViewMode('detail');
    window.history.pushState({}, '', `/cms/customer-requests/detail/${encodeURIComponent(request.id)}`);
  };

  const handleBackToList = () => {
    setViewMode('list');
    setSelectedRequest(null);
    window.history.pushState({}, '', '/cms/customer-requests');
  };

  const handleDeleteRequest = (id: string) => {
    const target = requests.find((r) => r.id === id);
    if (target) {
      setTrashTargets([target]);
    }
  };

  // 1. Add Note Mutation
  const handleAddNote = async (requestId: string, noteContent: string) => {
    const trimmed = noteContent.trim();
    if (!trimmed) return;

    try {
      const res = await fetch(`/api/cms/customer-requests/${encodeURIComponent(requestId)}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: trimmed }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(`Không thể thêm ghi chú: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      const result = await res.json();
      const updatedNote = result.note;
      const updatedLog = result.log;

      setRequests((prev) =>
        prev.map((r) => {
          if (r.id === requestId) {
            const updated: CustomerRequest = {
              ...r,
              internalNotes: [...(r.internalNotes || []), updatedNote],
              logs: updatedLog ? [...(r.logs || []), updatedLog] : r.logs,
              updatedAt: new Date().toISOString(),
            };
            if (selectedRequest?.id === requestId) {
              setSelectedRequest(updated);
            }
            if (notesModalData.isOpen && notesModalData.request?.id === requestId) {
              setNotesModalData({ isOpen: true, request: updated });
            }
            return updated;
          }
          return r;
        })
      );

      showToast('Đã thêm ghi chú nội bộ thành công!');
      onRefresh?.();
    } catch (e: any) {
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    }
  };

  // 2. Reassign Mutation
  const handleConfirmReassign = async (
    requestIds: string[],
    targetStaff: AssignableStaffItem,
    reason: string
  ) => {
    try {
      const res = await fetch('/api/cms/customer-requests/reassign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: requestIds,
          targetUserId: targetStaff.id,
          reason,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(`Không thể phân công: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      const now = new Date().toISOString();
      setRequests((prev) =>
        prev.map((r) => {
          if (requestIds.includes(r.id)) {
            const oldName = r.assignedUserName || 'Chưa phân công';
            const updated: CustomerRequest = {
              ...r,
              assignedUserId: targetStaff.id,
              assignedUserName: targetStaff.name,
              updatedAt: now,
              internalNotes: reason.trim()
                ? [
                    ...(r.internalNotes || []),
                    {
                      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                      content: `[Chuyển giao người phụ trách] Từ "${oldName}" sang "${targetStaff.name}". Lý do: ${reason.trim()}`,
                      createdBy: 'current_user',
                      createdByName: 'Quản trị viên',
                      createdAt: now,
                    },
                  ]
                : r.internalNotes,
              logs: [
                ...(r.logs || []),
                {
                  id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  actionType: 'reassigned',
                  oldValue: oldName,
                  newValue: targetStaff.name,
                  createdBy: 'current_user',
                  createdByName: 'Quản trị viên',
                  createdAt: now,
                },
              ],
            };
            if (selectedRequest?.id === r.id) {
              setSelectedRequest(updated);
            }
            return updated;
          }
          return r;
        })
      );

      setSelectedRequestIds([]);
      setReassignModalData({ isOpen: false, requests: [] });
      showToast(`Đã phân công ${requestIds.length} yêu cầu cho ${targetStaff.name}!`);
      onRefresh?.();
    } catch (e: any) {
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    }
  };

  const handleOpenReassignSingle = (request: CustomerRequest) => {
    setReassignModalData({
      isOpen: true,
      requests: [request],
    });
  };

  const handleOpenReassignBulk = () => {
    const targets = requests.filter((r) => selectedRequestIds.includes(r.id));
    if (targets.length > 0) {
      setReassignModalData({
        isOpen: true,
        requests: targets,
      });
    }
  };

  const handleOpenNotesModal = (request: CustomerRequest) => {
    setNotesModalData({
      isOpen: true,
      request,
    });
  };

  const handleBulkDelete = () => {
    const targets = requests.filter((r) => selectedRequestIds.includes(r.id));
    if (targets.length > 0) {
      setTrashTargets(targets);
    }
  };

  const handleConfirmDelete = async () => {
    if (!trashTargets || trashTargets.length === 0) return;
    setIsDeleting(true);
    try {
      const ids = trashTargets.map((r) => r.id);
      const res = await fetch('/api/cms/customer-requests/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(`Không thể hủy yêu cầu: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      const staysVisible =
        (filter.tab === 'all' || filter.tab === 'cancelled') &&
        (!filter.status || filter.status === 'cancelled');

      if (staysVisible) {
        setRequests((prev) =>
          prev.map((r) =>
            ids.includes(r.id) ? { ...r, status: 'cancelled', updatedAt: new Date().toISOString() } : r
          )
        );
      } else {
        setRequests((prev) => prev.filter((r) => !ids.includes(r.id)));
        setTotalCount((prev) => Math.max(0, prev - ids.length));
      }
      setSelectedRequestIds((prev) => prev.filter((id) => !ids.includes(id)));
      showToast(
        trashTargets.length === 1
          ? 'Đã chuyển yêu cầu sang trạng thái Đã hủy.'
          : `Đã chuyển ${trashTargets.length} yêu cầu sang trạng thái Đã hủy.`
      );
      setTrashTargets(null);
      if (hasActiveFilters || currentPage > 1) {
        setRefreshTick((prev) => prev + 1);
      }
      onRefresh?.();
    } catch (e: any) {
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  // 3. Status Mutation
  const handleQuickStatusToggle = async (id: string, currentStatus: string) => {
    const statusFlow: Record<string, RequestStatus> = {
      new: 'processing',
      received: 'processing',
      processing: 'completed',
      contacted: 'completed',
      completed: 'new',
      not_suitable: 'new',
      cancelled: 'new',
    };
    const nextStatus = statusFlow[currentStatus] || 'new';

    // Optimistic update
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: nextStatus, updatedAt: new Date().toISOString() } : r))
    );

    try {
      const res = await fetch(`/api/cms/customer-requests/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setRequests((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: currentStatus as RequestStatus } : r))
        );
        showToast(`Không thể cập nhật trạng thái: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      showToast(`Đã chuyển trạng thái sang "${REQUEST_STATUS_LABELS[nextStatus]}"`);
      onRefresh?.();
    } catch (e: any) {
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: currentStatus as RequestStatus } : r))
      );
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    }
  };

  const handleChangeStatus = async (id: string, newStatus: string) => {
    const targetStatus = newStatus as RequestStatus;
    const current = requests.find((r) => r.id === id);
    const prevStatus = current?.status || 'new';

    if (prevStatus === targetStatus) return;

    // Optimistic update
    setRequests((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const updated = { ...r, status: targetStatus, updatedAt: new Date().toISOString() };
          if (selectedRequest?.id === id) setSelectedRequest(updated);
          return updated;
        }
        return r;
      })
    );

    try {
      const res = await fetch(`/api/cms/customer-requests/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: targetStatus }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setRequests((prev) =>
          prev.map((r) => {
            if (r.id === id) {
              const reverted = { ...r, status: prevStatus };
              if (selectedRequest?.id === id) setSelectedRequest(reverted);
              return reverted;
            }
            return r;
          })
        );
        showToast(`Không thể cập nhật trạng thái: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      showToast(`Đã cập nhật trạng thái: ${REQUEST_STATUS_LABELS[targetStatus]}`);
      onRefresh?.();
    } catch (e: any) {
      setRequests((prev) =>
        prev.map((r) => {
          if (r.id === id) {
            const reverted = { ...r, status: prevStatus };
            if (selectedRequest?.id === id) setSelectedRequest(reverted);
            return reverted;
          }
          return r;
        })
      );
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    }
  };

  const handleAssignUser = (id: string, userId: string) => {
    const staff = staffMembers.find((s) => s.id === userId);
    if (staff) {
      void handleConfirmReassign([id], staff, 'Phân công trực tiếp');
    }
  };

  // 4. Priority Mutation
  const handleUpdatePriority = async (id: string, newPriority: PriorityLevel) => {
    const current = requests.find((r) => r.id === id);
    const prevPriority = current?.priority || 'medium';

    if (prevPriority === newPriority) return;

    // Optimistic update
    setRequests((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const updated = { ...r, priority: newPriority, updatedAt: new Date().toISOString() };
          if (selectedRequest?.id === id) setSelectedRequest(updated);
          return updated;
        }
        return r;
      })
    );

    try {
      const res = await fetch(`/api/cms/customer-requests/${encodeURIComponent(id)}/priority`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: newPriority }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setRequests((prev) =>
          prev.map((r) => {
            if (r.id === id) {
              const reverted = { ...r, priority: prevPriority };
              if (selectedRequest?.id === id) setSelectedRequest(reverted);
              return reverted;
            }
            return r;
          })
        );
        showToast(`Không thể cập nhật độ ưu tiên: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      showToast(`Đã cập nhật độ ưu tiên: ${PRIORITY_LABELS[newPriority]}`);
      onRefresh?.();
    } catch (e: any) {
      setRequests((prev) =>
        prev.map((r) => {
          if (r.id === id) {
            const reverted = { ...r, priority: prevPriority };
            if (selectedRequest?.id === id) setSelectedRequest(reverted);
            return reverted;
          }
          return r;
        })
      );
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      

      {viewMode === 'list' ? (
        <>
          {/* Header */}
          <CmsPageHeader
            icon={<MessageSquareText />}
            title={dict.modules.customerEngagement.requests.title}
            description={dict.modules.customerEngagement.requests.description}
            meta={
              <span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">
                {totalCount} {dict.modules.customerEngagement.requests.itemUnit}
              </span>
            }
          />

          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 pb-2 text-xs border-b border-slate-200 dark:border-slate-800">
            {[
              { key: 'all' as const, label: 'Tất cả', count: stats.all },
              { key: 'new' as const, label: 'Mới tiếp nhận', count: stats.new },
              { key: 'processing' as const, label: 'Đang xử lý', count: stats.processing },
              { key: 'completed' as const, label: 'Hoàn thành', count: stats.completed },
              { key: 'not_suitable' as const, label: 'Không phù hợp', count: stats.not_suitable },
              { key: 'cancelled' as const, label: 'Đã hủy', count: stats.cancelled },
            ].map((tab) => {
              const isActive = filter.tab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setCurrentPage(1);
                    setFilter((prev) => ({ ...prev, tab: tab.key }));
                  }}
                  className={`px-3.5 py-2 rounded-xl font-semibold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Multi-condition Filter Panel */}
          <RequestFilterBar
            workspaceLocale={workspaceLocale}
            filter={filter}
            onFilterChange={(newFilter) => {
              setCurrentPage(1);
              setFilter(newFilter);
            }}
            onResetFilters={handleResetFilters}
            onExportCSV={handleExportCSV}
            isExporting={isExporting}
            hasActiveFilters={hasActiveFilters}
            totalCount={totalCount}
            formOptions={formOptions}
            eventOptions={eventOptions}
            ctaOptions={ctaOptions}
            assigneeOptions={assigneeOptions}
          />

          {/* Bulk Actions Bar */}
          {/* Bulk Actions Bar */}
          {selectedRequestIds.length > 0 && (
            <CmsBulkActionBar
              selectedCount={selectedRequestIds.length}
              itemLabel={dict.modules.customerEngagement.requests.itemUnit}
              onClear={() => setSelectedRequestIds([])}
              actions={[
                ...(capabilities.edit
                  ? [
                      {
                        label: 'Gán người phụ trách',
                        onClick: handleOpenReassignBulk,
                      },
                    ]
                  : []),
                ...(capabilities.delete
                  ? [
                      {
                        label: 'Chuyển sang Đã hủy',
                        variant: 'danger' as const,
                        onClick: handleBulkDelete,
                      },
                    ]
                  : []),
              ]}
            />
          )}

          {/* Request List Table with Loading State */}
          <div className="relative">
            {isLoading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/60 backdrop-blur-[1px] dark:bg-slate-900/60 transition-all">
                <div className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-md dark:bg-slate-800 dark:text-slate-200">
                  <Loader2 className="size-4 animate-spin text-orange-600" />
                  <span>Đang tải dữ liệu...</span>
                </div>
              </div>
            )}
            <RequestList
            workspaceLocale={workspaceLocale}
              requests={filteredRequests}
              selectedRequestIds={selectedRequestIds}
              totalCount={totalCount}
              currentPage={currentPage}
              pageSize={pageSize}
              onPageChange={(p) => setCurrentPage(p)}
              onPageSizeChange={(s) => {
                setPageSize(s);
                setCurrentPage(1);
              }}
              onToggleSelectAll={handleToggleSelectAll}
              onToggleSelectRequest={handleToggleSelectRequest}
              onViewRequest={handleViewDetail}
              onDeleteRequest={capabilities.delete ? handleDeleteRequest : () => {}}
              onQuickStatusToggle={capabilities.edit ? handleQuickStatusToggle : () => {}}
              onReassignRequest={capabilities.edit ? handleOpenReassignSingle : undefined}
              onOpenNotesModal={capabilities.edit ? handleOpenNotesModal : undefined}
            />
          </div>
        </>
      ) : (
        /* Request Detail Page */
        selectedRequest && (
          <RequestDetailPage
            requestId={selectedRequest.id}
            request={selectedRequest}
            onBack={handleBackToList}
            onAssignUser={capabilities.edit ? handleAssignUser : undefined}
            onReassignRequest={capabilities.edit ? handleOpenReassignSingle : undefined}
            onUpdateStatus={capabilities.edit ? handleChangeStatus : () => {}}
            onUpdatePriority={capabilities.edit ? handleUpdatePriority : () => {}}
            onAddNote={capabilities.edit ? handleAddNote : () => {}}
          />
        )
      )}

      {/* Modal: Gán / Chuyển giao người phụ trách */}
      <RequestReassignModal
        isOpen={reassignModalData.isOpen}
        requests={reassignModalData.requests}
        staffMembers={staffMembers}
        onClose={() => setReassignModalData({ isOpen: false, requests: [] })}
        onConfirmReassign={handleConfirmReassign}
      />

      {/* Modal: Ghi chú nội bộ nhanh */}
      <RequestQuickNotesModal
        isOpen={notesModalData.isOpen}
        request={notesModalData.request}
        onClose={() => setNotesModalData({ isOpen: false, request: null })}
        onAddNote={handleAddNote}
      />

      <CmsTrashConfirmDialog
        open={Boolean(trashTargets && trashTargets.length > 0)}
        icon={<XCircle className="size-5" />}
        entityLabel="yêu cầu khách hàng"
        title={
          (trashTargets?.length ?? 0) > 1
            ? `Xác nhận hủy ${trashTargets?.length} yêu cầu khách hàng`
            : 'Xác nhận hủy yêu cầu khách hàng'
        }
        description={
          (trashTargets?.length ?? 0) > 1
            ? `Bạn có chắc chắn muốn chuyển ${trashTargets?.length} yêu cầu đã chọn sang trạng thái "Đã hủy" không?`
            : 'Bạn có chắc chắn muốn chuyển yêu cầu này sang trạng thái "Đã hủy" không?'
        }
        items={(trashTargets ?? []).map(formatCustomerRequestTrashItem)}
        note="Yêu cầu sẽ được lưu ở trạng thái Đã hủy để giữ lịch sử tra cứu và đối soát CRM (không bị xóa khỏi hệ thống). Bạn có thể chuyển lại trạng thái xử lý bất kỳ lúc nào."
        confirmLabel="Chuyển sang Đã hủy"
        confirmIcon={<XCircle className="size-4" />}
        loadingText="Đang cập nhật..."
        cancelLabel="Đóng"
        busy={isDeleting}
        onClose={() => setTrashTargets(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
