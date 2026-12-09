'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { History, Loader2, MailCheck } from 'lucide-react';
import { EmailTemplatesManager } from './EmailTemplatesManager';
import { EmailLogsPanel } from './EmailLogsPanel';
import type { EmailTemplate } from '@/features/email-templates/types';

interface Props {
  initialData: Record<'vi' | 'en', EmailTemplate[]>;
  capabilities?: {
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
}

export function EmailTemplatesScreen({ initialData, capabilities }: Props) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'templates' | 'logs'>('templates');
  const [activeLocale, setActiveLocale] = useState<'vi' | 'en'>('vi');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'logs') {
      setActiveTab('logs');
    }
  }, []);

  const handleTabSwitch = (nextTab: 'templates' | 'logs') => {
    setActiveTab(nextTab);
    const url = new URL(window.location.href);
    if (nextTab === 'logs') {
      url.searchParams.set('tab', 'logs');
    } else {
      url.searchParams.delete('tab');
    }
    window.history.replaceState(null, '', url.toString());
  };

  const handleRefresh = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Chuyển đổi giữa mẫu email và lịch sử gửi"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'templates'}
            onClick={() => handleTabSwitch('templates')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'templates'
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <MailCheck className="size-3.5" />
            <span>Mẫu email</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'logs'}
            onClick={() => handleTabSwitch('logs')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'logs'
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <History className="size-3.5" />
            <span>Lịch sử gửi email</span>
          </button>
        </div>

        {isPending && (
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Loader2 className="size-3.5 animate-spin text-orange-600" />
            <span>Đang đồng bộ...</span>
          </div>
        )}
      </div>

      {activeTab === 'templates' ? (
        <EmailTemplatesManager
          workspaceLocale={activeLocale}
          onWorkspaceLocaleChange={setActiveLocale}
          initialDataByLocale={initialData}
          onRefresh={handleRefresh}
          capabilities={capabilities}
        />
      ) : (
        <EmailLogsPanel canRetry={capabilities?.edit ?? true} />
      )}
    </div>
  );
}
