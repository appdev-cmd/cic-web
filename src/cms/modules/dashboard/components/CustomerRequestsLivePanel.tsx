'use client';

import React, { useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import type { ContactMessage, ProductRegistration } from '../../../types';
import type { CmsLocale } from '../../../data/CmsDataSource';

interface CustomerRequestsLivePanelProps {
  contacts: ContactMessage[];
  registrations: ProductRegistration[];
  workspaceLocale: CmsLocale;
  onNavigate: (path: string, title: string) => void;
  onOpenDrawerItem: (
    type: 'contact' | 'registration' | 'pending' | 'activity',
    data: ContactMessage | ProductRegistration
  ) => void;
  onRefresh?: () => Promise<void>;
}

type TabKey = 'all' | 'quotes' | 'contacts';

function getRequestStatusBadge(
  type: 'contact' | 'registration',
  status: ContactMessage['status'] | ProductRegistration['status'],
  isEn: boolean
): { label: string; className: string } {
  if (type === 'contact') {
    if (status === 'completed') {
      return {
        label: isEn ? 'Resolved' : 'Đã xử lý',
        className:
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
      };
    }
    if (status === 'processing') {
      return {
        label: isEn ? 'In Progress' : 'Đang xử lý',
        className:
          'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60',
      };
    }
    return {
      label: isEn ? 'New' : 'Mới',
      className:
        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    };
  }

  if (status === 'quoted') {
    return {
      label: isEn ? 'Quoted' : 'Đã báo giá',
      className:
        'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    };
  }
  if (status === 'closed') {
    return {
      label: isEn ? 'Closed' : 'Đã đóng',
      className:
        'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
    };
  }
  if (status === 'contacted') {
    return {
      label: isEn ? 'Contacted' : 'Đã liên hệ',
      className:
        'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60',
    };
  }
  return {
    label: isEn ? 'Pending' : 'Chờ xử lý',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
  };
}

export const CustomerRequestsLivePanel: React.FC<CustomerRequestsLivePanelProps> = ({
  contacts,
  registrations,
  workspaceLocale,
  onNavigate,
  onOpenDrawerItem,
  onRefresh,
}) => {
  const isEn = workspaceLocale === 'en';
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const quoteItems = registrations.map((item) => ({
    id: item.id,
    type: 'registration' as const,
    title: item.product_name,
    customer: item.customer_name || 'Khách hàng',
    company: item.company_name,
    phone: item.customer_phone,
    email: item.customer_email,
    createdTime: item.created_time,
    status: item.status,
    raw: item,
  }));

  const contactItems = contacts.map((item) => ({
    id: item.id,
    type: 'contact' as const,
    title: item.subject || 'Liên hệ từ website',
    customer: item.sender_name || 'Khách hàng',
    company: undefined as string | undefined,
    phone: item.sender_phone,
    email: item.sender_email,
    createdTime: item.created_time,
    status: item.status,
    raw: item,
  }));

  const allInquiries = [...quoteItems, ...contactItems].sort((a, b) =>
    (b.createdTime || '').localeCompare(a.createdTime || '')
  );

  const displayedItems =
    activeTab === 'all' ? allInquiries : activeTab === 'quotes' ? quoteItems : contactItems;

  const totalCount = allInquiries.length;
  const quoteCount = quoteItems.length;
  const contactCount = contactItems.length;

  const handleRefresh = async () => {
    if (!onRefresh || isRefreshing) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                {isEn ? 'Inbound Customer Requests' : 'Yêu Cầu & Báo Giá Khách Hàng'}
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isEn ? 'Direct inbound leads from storefront' : 'Nguồn khách hàng tiềm năng gửi từ website'}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* Real Refresh Button */}
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={isRefreshing || !onRefresh}
              className="p-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              title={isEn ? 'Reload latest inquiries from database' : 'Tải lại yêu cầu mới nhất từ cơ sở dữ liệu'}
              aria-label={isEn ? 'Refresh customer inquiries' : 'Làm mới danh sách yêu cầu'}
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-orange-600' : ''}`} />
            </button>

            {/* Filter Tabs */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-lg text-xs font-medium">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer text-[11px] ${
                  activeTab === 'all'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {isEn ? 'All' : 'Tất cả'} ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('quotes')}
                className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer text-[11px] ${
                  activeTab === 'quotes'
                    ? 'bg-white dark:bg-slate-700 text-orange-600 dark:text-orange-400 font-semibold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {isEn ? 'Quotes' : 'Báo giá'} ({quoteCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('contacts')}
                className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer text-[11px] ${
                  activeTab === 'contacts'
                    ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {isEn ? 'Contacts' : 'Liên hệ'} ({contactCount})
              </button>
            </div>
          </div>
        </div>

        {/* Requests Feed */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {displayedItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              {isEn ? 'No customer inquiries in this filter.' : 'Không có yêu cầu nào trong danh mục này.'}
            </div>
          ) : (
            displayedItems.slice(0, 5).map((item) => {
              const isQuote = item.type === 'registration';
              const dateStr = item.createdTime ? item.createdTime.split(' ')[0] : 'Gần đây';
              const statusBadge = getRequestStatusBadge(item.type, item.status, isEn);

              return (
                <div
                  key={`${item.type}-${item.id}`}
                  onClick={() => onOpenDrawerItem(item.type, item.raw)}
                  className="py-3 px-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 mt-0.5 ${
                        isQuote
                          ? 'bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-800/60'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isQuote ? (isEn ? 'Quote' : 'Báo giá') : (isEn ? 'Contact' : 'Liên hệ')}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-slate-900 dark:text-white truncate group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate flex items-center gap-2">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{item.customer}</span>
                        {item.company && <span className="text-slate-400">· {item.company}</span>}
                        {item.phone && <span className="text-slate-400 font-mono">· {item.phone}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border ${statusBadge.className}`}
                    >
                      {statusBadge.label}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{dateStr}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer Link */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end bg-slate-50/50 dark:bg-slate-800/30">
        <button
          type="button"
          onClick={() =>
            onNavigate('/cms/customer-requests', isEn ? 'Customer Requests' : 'Yêu cầu khách hàng')
          }
          className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
        >
          <span>{isEn ? 'View all inquiries' : 'Xem toàn bộ hộp thư'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
