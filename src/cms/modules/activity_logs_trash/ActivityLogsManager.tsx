'use client';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';

import React, { useCallback, useState } from 'react';
import {
  Shield,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';

import {
  AuditEvent,
  ExportJob,
  AuditListQuery,
} from './types';

import type { AuditGovernanceData } from '../../data/GovernanceDataSource';

import { AuditTab } from './AuditTab';
import { EventDetailDrawer } from './EventDetailDrawer';
import { ExportJobsDrawer } from './ExportJobsDrawer';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { useCmsWorkspaceLocale } from '@/cms/context/CmsWorkspaceLocaleContext';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { createAuditExportAction, getAuditExportDownloadUrlAction, getAuditLogsPageAction } from '@/features/activity-logs/server/actions';

export const ActivityLogsManager: React.FC<{ data: AuditGovernanceData; capabilities: { export: boolean } }> = ({ data, capabilities }) => {
  // State lists
  const workspaceLocale = useCmsWorkspaceLocale();
  const dict = getCmsDictionary(workspaceLocale);
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>(data.auditLogs);
  const [auditTotal, setAuditTotal] = useState(data.auditTotal);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exportJobs, setExportJobs] = useState<ExportJob[]>(data.exportJobs);

  // Drawer states
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null);
  const [eventDetailOpen, setEventDetailOpen] = useState(false);
  const [exportDrawerOpen, setExportDrawerOpen] = useState(false);

  const { showToast } = useCmsToast();

  const [exportError, setExportError] = useState<string | null>(null);

  const handleCreateNewExport = async (range: string) => {
    setExportError(null);
    try {
      const result = await createAuditExportAction({ range, workspace: 'global' });
      if (!result.ok) {
        const msg = sanitizeCmsErrorMessage(new Error(result.error), 'Không thể tạo tệp xuất nhật ký.');
        setExportError(msg);
        setExportJobs((prev) => [
          {
            id: result.id,
            requestedAt: new Date().toISOString(),
            requestedBy: 'Bạn',
            scopeName: 'global',
            dateRange: range,
            filterSummary: `Nhật ký ${range === '7days' ? '7' : '30'} ngày gần nhất`,
            status: 'failed',
            errorMessage: msg,
          },
          ...prev,
        ]);
        showToast(msg, 'error');
        return;
      }
      setExportJobs((prev) => [
        {
          id: result.id,
          requestedAt: new Date().toISOString(),
          requestedBy: 'Bạn',
          scopeName: 'global',
          dateRange: range,
          filterSummary: `Nhật ký ${range === '7days' ? '7' : '30'} ngày gần nhất`,
          status: 'completed',
          totalRecords: result.totalRecords,
          fileSizeMb: result.fileSizeMb,
          fileExt: 'xlsx',
          downloadUrl: result.id,
        },
        ...prev,
      ]);
      showToast('Đã tạo tệp xuất nhật ký an toàn.', 'success');
    } catch (error) {
      const msg = sanitizeCmsErrorMessage(error, 'Không thể tạo tệp xuất nhật ký.');
      setExportError(msg);
      showToast(msg, 'error');
    }
  };

  const handleLoadPage = useCallback(async (query: AuditListQuery) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await getAuditLogsPageAction(query);
      setAuditLogs(result.items);
      setAuditTotal(result.total);
    } catch (error) {
      setLoadError(sanitizeCmsErrorMessage(error, 'Không thể tải nhật ký hoạt động.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <CmsPageHeader
        icon={<Shield />}
        title={dict.modules.system.logs.title}
        description={dict.modules.system.logs.description}
        meta={<span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">{auditTotal} {dict.modules.system.logs.itemUnit}</span>}
      />

      {/* AUDIT LOGS TAB VIEW */}
      <AuditTab
        logs={auditLogs}
        totalCount={auditTotal}
        isLoading={isLoading}
        error={loadError}
        onLoadPage={handleLoadPage}
        onOpenEventDetail={(evt) => {
          setSelectedEvent(evt);
          setEventDetailOpen(true);
        }}
        onOpenExportDrawer={() => setExportDrawerOpen(true)}
      />

      {/* DRAWERS */}
      <EventDetailDrawer
        isOpen={eventDetailOpen}
        onClose={() => setEventDetailOpen(false)}
        event={selectedEvent}
      />

      <ExportJobsDrawer
        isOpen={exportDrawerOpen}
        onClose={() => {
          setExportDrawerOpen(false);
          setExportError(null);
        }}
        jobs={exportJobs}
        error={exportError}
        onCreateNewExport={handleCreateNewExport}
        canExport={capabilities.export}
        onDownload={async (id) => {
          try {
            const url = await getAuditExportDownloadUrlAction(id);
            const ext = url.includes('.csv') ? 'csv' : 'xlsx';
            const filename = `Audit_Export_${id}.${ext}`;
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          } catch (error) {
            showToast(
              sanitizeCmsErrorMessage(error, 'Không thể tải xuống tệp xuất.'),
              'error'
            );
          }
        }}
      />
    </div>
  );
};
