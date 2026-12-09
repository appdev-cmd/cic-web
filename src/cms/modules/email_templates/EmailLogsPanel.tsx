'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Lock,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { CmsButton } from '@/cms/components/ui/CmsButton';
import { CmsPageHeader } from '@/cms/components/ui/CmsPageHeader';
import { CmsPagination } from '@/cms/components/ui/CmsPagination';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import type {
  EmailDeliveryStatus,
  EmailLogDetail,
  EmailLogListResult,
  EmailLogStats,
  EmailLogSummary,
} from '@/lib/email/types';

interface Props {
  canRetry?: boolean;
}

const SOURCE_MODULE_LABELS: Record<string, string> = {
  form_submission: 'Biểu mẫu động',
  contact: 'Form Liên hệ',
  customer_interaction: 'Yêu cầu tư vấn / CTA',
  event_registration: 'Đăng ký sự kiện',
  customer_request_reassign: 'Phân công xử lý',
  auth: 'Tài khoản & Mật khẩu',
  system_test: 'Kiểm tra SMTP',
  other: 'Khác',
};

const EMPTY_STATS: EmailLogStats = {
  total: 0,
  sent: 0,
  delivered: 0,
  failed: 0,
  simulated: 0,
  bounced: 0,
  complained: 0,
};

function getStatusBadge(status: EmailDeliveryStatus, provider: string) {
  switch (status) {
    case 'delivered':
      return {
        label: 'Đã tới hộp thư',
        className:
          'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
        icon: <CheckCircle2 className="size-3.5" />,
      };
    case 'sent':
      return {
        label: provider === 'resend' ? 'Đã gửi (Resend)' : 'Đã gửi (SMTP)',
        className:
          'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
        icon: <CheckCircle2 className="size-3.5" />,
      };
    case 'simulated':
      return {
        label: 'Mô phỏng (chưa gửi)',
        className:
          'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
        icon: <AlertTriangle className="size-3.5" />,
      };
    case 'bounced':
      return {
        label: 'Bị trả lại',
        className:
          'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
        icon: <XCircle className="size-3.5" />,
      };
    case 'complained':
      return {
        label: 'Báo spam',
        className:
          'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
        icon: <ShieldAlert className="size-3.5" />,
      };
    case 'failed':
      return {
        label: 'Thất bại',
        className:
          'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
        icon: <XCircle className="size-3.5" />,
      };
    default:
      return {
        label: 'Đang chờ',
        className:
          'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
        icon: <Clock className="size-3.5" />,
      };
  }
}

export const EmailLogsPanel: React.FC<Props> = ({ canRetry = true }) => {
  const { toast } = useCmsToast();
  const [logs, setLogs] = useState<EmailLogSummary[]>([]);
  const [stats, setStats] = useState<EmailLogStats>(EMPTY_STATS);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [statusFilter, setStatusFilter] = useState<'all' | EmailDeliveryStatus>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [detailLog, setDetailLog] = useState<EmailLogDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const fetchAbortRef = useRef<AbortController | null>(null);

  const fetchLogs = useCallback(async () => {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        status: statusFilter,
        sourceModule: sourceFilter,
      });
      if (searchQuery.trim()) {
        params.set('search', searchQuery.trim());
      }

      const res = await fetch(`/api/cms/email-logs?${params.toString()}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Không thể tải lịch sử gửi email.');
      }

      if (controller.signal.aborted) return;
      const result = data as EmailLogListResult;
      setLogs(result.logs || []);
      setTotal(Number(result.total ?? 0));
      setStats(result.stats || EMPTY_STATS);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (typeof err === 'object' && err !== null && 'name' in err && (err as { name?: string }).name === 'AbortError') {
        return;
      }
      const msg = err instanceof Error ? err.message : 'Lỗi khi tải lịch sử gửi email.';
      toast.error(msg);
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [page, pageSize, statusFilter, sourceFilter, searchQuery, toast]);

  useEffect(() => {
    void fetchLogs();
    return () => {
      fetchAbortRef.current?.abort();
    };
  }, [fetchLogs]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput);
  };

  const handleOpenDetail = async (id: string) => {
    setIsLoadingDetail(true);
    try {
      const res = await fetch(`/api/cms/email-logs/${id}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data?.log) {
        throw new Error(data?.error || 'Không thể tải chi tiết nhật ký email.');
      }
      setDetailLog(data.log as EmailLogDetail);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể xem chi tiết email.');
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleRetry = async (item: EmailLogSummary) => {
    if (retryingId) return;
    setRetryingId(item.id);
    try {
      const res = await fetch(`/api/cms/email-logs/${item.id}/retry`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Không thể gửi lại email.');
      }

      if (data.success) {
        toast.success('Đã gửi lại email thành công.');
      } else {
        toast.error(data?.result?.error || 'Gửi lại thất bại. Vui lòng kiểm tra cấu hình SMTP.');
      }

      if (detailLog && detailLog.id === item.id && data.log) {
        setDetailLog(data.log as EmailLogDetail);
      }
      await fetchLogs();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi thử gửi lại email.');
    } finally {
      setRetryingId(null);
    }
  };

  const sentCount = stats.sent + stats.delivered;
  const failedCount = stats.failed + stats.bounced + stats.complained;

  return (
    <div className="space-y-5">
      <CmsPageHeader
        icon={<Mail />}
        title="Lịch sử gửi email"
        description="Theo dõi trạng thái chuyển phát thực tế qua SMTP/Email API cho biểu mẫu, liên hệ, sự kiện và quản trị hệ thống."
        actions={
          <CmsButton
            variant="secondary"
            size="sm"
            leadingIcon={<RefreshCw className={isLoading ? 'animate-spin' : ''} />}
            onClick={() => void fetchLogs()}
          >
            Làm mới
          </CmsButton>
        }
      />

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Tổng lượt gửi</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{stats.total}</div>
          <div className="mt-1 text-xs text-slate-500">Tất cả email đi qua hệ thống</div>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-white p-4 shadow-xs dark:border-emerald-900/60 dark:bg-slate-900">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
            Đã gửi / Đã nhận
          </div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{sentCount}</div>
          <div className="mt-1 text-xs text-slate-500">
            SMTP nhận: {stats.sent} · Hộp thư: {stats.delivered}
          </div>
        </div>

        <div className="rounded-xl border border-amber-200/80 bg-white p-4 shadow-xs dark:border-amber-900/60 dark:bg-slate-900">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
            Mô phỏng (Chưa cấu hình)
          </div>
          <div className="mt-1.5 text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.simulated}</div>
          <div className="mt-1 text-xs text-slate-500">Cần cấu hình SMTP để gửi thật</div>
        </div>

        <div className="rounded-xl border border-rose-200/80 bg-white p-4 shadow-xs dark:border-rose-900/60 dark:bg-slate-900">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-400">
            Thất bại / Bị trả lại
          </div>
          <div className="mt-1.5 text-2xl font-bold text-rose-600 dark:text-rose-400">{failedCount}</div>
          <div className="mt-1 text-xs text-slate-500">
            Lỗi gửi: {stats.failed} · Bounce/Spam: {stats.bounced + stats.complained}
          </div>
        </div>
      </div>

      {/* Filters */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-12">
          <div className="relative flex items-center md:col-span-5">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="size-4 text-slate-400" />
            </div>
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo tiêu đề, người nhận, Message ID..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Lọc theo trạng thái"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value as 'all' | EmailDeliveryStatus);
              }}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="sent">Đã gửi (SMTP)</option>
              <option value="delivered">Đã tới hộp thư</option>
              <option value="simulated">Mô phỏng (chưa gửi)</option>
              <option value="failed">Thất bại</option>
              <option value="bounced">Bị trả lại (Bounced)</option>
              <option value="complained">Báo spam</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Lọc theo nguồn phát sinh"
              value={sourceFilter}
              onChange={(e) => {
                setPage(1);
                setSourceFilter(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Tất cả nguồn gửi</option>
              {Object.entries(SOURCE_MODULE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex justify-end">
            <CmsButton type="submit" variant="primary" size="sm" className="w-full justify-center">
              Lọc
            </CmsButton>
          </div>
        </form>
      </section>

      {/* Logs Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Người nhận & Tiêu đề</th>
                <th className="px-4 py-3">Nguồn</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Lần thử / Mã thư</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    Đang tải lịch sử gửi email...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    Chưa có bản ghi gửi email nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                logs.map((item) => {
                  const badge = getStatusBadge(item.status, item.provider);
                  const isRedacted = Boolean(item.metadata?.bodyRedacted) || item.sourceModule === 'auth';
                  const canRetryRow =
                    canRetry &&
                    !isRedacted &&
                    (item.status === 'failed' || item.status === 'simulated' || item.status === 'bounced');

                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3 align-top whitespace-nowrap text-slate-600 dark:text-slate-300">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {new Date(item.createdAt).toLocaleString('vi-VN')}
                        </div>
                        <div className="text-[11px] text-slate-400">#{item.id}</div>
                      </td>

                      <td className="px-4 py-3 align-top max-w-md">
                        <div className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                          {item.subject}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          Đến: <span className="font-medium text-slate-700 dark:text-slate-300">{item.toRecipients.join(', ') || '—'}</span>
                        </div>
                        {item.errorMessage && (
                          <div className="mt-1 text-[11px] text-rose-600 dark:text-rose-400 line-clamp-1" title={item.errorMessage}>
                            {item.errorMessage}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {SOURCE_MODULE_LABELS[item.sourceModule] || item.sourceModule}
                        </span>
                        {item.audience && (
                          <div className="mt-1 text-[10.5px] text-slate-400">
                            {item.audience === 'customer'
                              ? 'Khách hàng'
                              : item.audience === 'internal'
                              ? 'Nội bộ'
                              : 'Hệ thống'}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.icon}
                          {badge.label}
                        </span>
                      </td>

                      <td className="px-4 py-3 align-top text-[11px] text-slate-500">
                        <div>Lần thử: <strong>{item.attemptCount}</strong></div>
                        {item.providerMessageId && (
                          <div
                            className="mt-0.5 max-w-[170px] truncate font-mono text-[10.5px] text-slate-400"
                            title={item.providerMessageId}
                          >
                            {item.providerMessageId}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <CmsButton
                            variant="secondary"
                            size="sm"
                            leadingIcon={<Eye className="size-3.5" />}
                            onClick={() => void handleOpenDetail(item.id)}
                          >
                            Chi tiết
                          </CmsButton>

                          {canRetryRow && (
                            <CmsButton
                              variant="primary"
                              size="sm"
                              leadingIcon={<Send className="size-3.5" />}
                              loading={retryingId === item.id}
                              onClick={() => void handleRetry(item)}
                            >
                              Gửi lại
                            </CmsButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
          <CmsPagination
            currentPage={page}
            pageSize={pageSize}
            totalCount={total}
            itemLabel="email"
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPage(1);
              setPageSize(nextSize);
            }}
          />
        </div>
      </section>

      {/* Detail Modal */}
      {(detailLog || isLoadingDetail) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-800/80">
              <div className="flex items-center gap-2">
                <Mail className="size-4 text-orange-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {detailLog ? `Chi tiết Email #${detailLog.id}` : 'Đang tải chi tiết email...'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailLog(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {isLoadingDetail || !detailLog ? (
              <div className="py-16 text-center text-xs text-slate-400">Đang tải dữ liệu...</div>
            ) : (
              <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
                <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/40">
                  <div>
                    <span className="text-slate-400">Trạng thái:</span>{' '}
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {getStatusBadge(detailLog.status, detailLog.provider).label}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Nhà cung cấp:</span>{' '}
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {detailLog.provider.toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Người gửi:</span>{' '}
                    <span className="text-slate-800 dark:text-slate-200">{detailLog.fromAddress}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Người nhận:</span>{' '}
                    <span className="text-slate-800 dark:text-slate-200">
                      {detailLog.toRecipients.join(', ') || '—'}
                    </span>
                  </div>
                  {detailLog.bccRecipients.length > 0 && (
                    <div>
                      <span className="text-slate-400">BCC:</span>{' '}
                      <span className="text-slate-800 dark:text-slate-200">
                        {detailLog.bccRecipients.join(', ')}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400">Message ID:</span>{' '}
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all">
                      {detailLog.providerMessageId || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">SMTP Accepted:</span>{' '}
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {detailLog.acceptedRecipients.join(', ') || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">SMTP Rejected:</span>{' '}
                    <span
                      className={
                        detailLog.rejectedRecipients.length > 0
                          ? 'text-rose-700 dark:text-rose-400 font-medium'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {detailLog.rejectedRecipients.join(', ') || 'Không có'}
                    </span>
                  </div>
                </div>

                {detailLog.errorMessage && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                    <div className="font-semibold">Thông báo lỗi / lý do chưa gửi:</div>
                    <div className="mt-1 break-words">{detailLog.errorMessage}</div>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 font-semibold text-slate-700 dark:text-slate-200">
                    Tiêu đề: {detailLog.subject}
                  </div>
                  {detailLog.metadata?.bodyRedacted || detailLog.sourceModule === 'auth' ? (
                    <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                      <Lock className="size-4 shrink-0" />
                      <span>
                        Nội dung email bảo mật (tài khoản/khôi phục mật khẩu) được ẩn và không lưu trong nhật ký để đảm bảo an toàn.
                      </span>
                    </div>
                  ) : detailLog.htmlBody ? (
                    <iframe
                      title={`Email preview #${detailLog.id}`}
                      sandbox=""
                      srcDoc={detailLog.htmlBody}
                      className="h-80 w-full rounded-xl border border-slate-200 bg-white dark:border-slate-700"
                    />
                  ) : (
                    <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {detailLog.textBody || 'Không có nội dung.'}
                    </pre>
                  )}
                </div>

                {detailLog.webhookEvents && detailLog.webhookEvents.length > 0 && (
                  <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <div className="mb-2 font-semibold text-slate-800 dark:text-slate-200">
                      Sự kiện Webhook từ nhà cung cấp
                    </div>
                    <div className="space-y-1.5">
                      {detailLog.webhookEvents.map((ev, idx) => (
                        <div
                          key={`${ev.type}-${idx}`}
                          className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300"
                        >
                          <span className="font-semibold uppercase">{ev.type}</span>
                          <span className="text-slate-400">
                            {new Date(ev.occurredAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-800/80">
              {detailLog &&
                canRetry &&
                !(detailLog.metadata?.bodyRedacted || detailLog.sourceModule === 'auth') &&
                (detailLog.status === 'failed' || detailLog.status === 'simulated' || detailLog.status === 'bounced') && (
                  <CmsButton
                    variant="primary"
                    size="sm"
                    leadingIcon={<Send className="size-3.5" />}
                    loading={retryingId === detailLog.id}
                    onClick={() => void handleRetry(detailLog)}
                  >
                    Gửi lại email này
                  </CmsButton>
                )}
              <CmsButton variant="secondary" size="sm" onClick={() => setDetailLog(null)}>
                Đóng
              </CmsButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
