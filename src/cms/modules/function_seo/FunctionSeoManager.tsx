'use client';

import React from 'react';
import {
  FileText,
  Link2,
  ListChecks,
  SearchCheck,
} from 'lucide-react';
import type { CmsLocale } from '../../data/CmsDataSource';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { CmsTabs } from '../../components/ui/CmsTabs';
import { CmsLocaleDataTabs } from '../../components/BilingualTranslationPanel';
import type { FunctionSeoRecord, RedirectRule, SeoHealthMetrics } from '@/features/function-seo/types';
import { useFunctionSeoManager } from './useFunctionSeoManager';
import { SeoOverviewTab } from './components/SeoOverviewTab';
import { RedirectWorkspaceTab } from './components/RedirectWorkspaceTab';
import { SeoTemplatesTab } from './components/SeoTemplatesTab';
import { SeoEditor, FacetSeoEditor } from './components/SeoEditorModals';

interface Props {
  workspaceLocale?: CmsLocale;
  data?: FunctionSeoRecord[];
  initialData?: Record<'vi' | 'en', FunctionSeoRecord[]>;
  initialRedirects?: RedirectRule[];
  healthMetrics?: SeoHealthMetrics;
  healthMetricsByLocale?: Record<'vi' | 'en', SeoHealthMetrics>;
  capabilities?: {
    canEdit?: boolean;
  };
}

export const FunctionSeoManager: React.FC<Props> = ({
  workspaceLocale: propLocale,
  data,
  initialData,
  initialRedirects = [],
  healthMetrics,
  healthMetricsByLocale,
  capabilities = { canEdit: true },
}) => {
  const {
    activeLocale,
    setActiveLocale,
    dict,
    records,
    query,
    setQuery,
    editingMain,
    setEditingMain,
    editingFacet,
    setEditingFacet,
    isSavingMain,
    isSavingFacet,
    expandedIds,
    toggleExpanded,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    activeSection,
    setActiveSection,
    healthFilter,
    setHealthFilter,
    filtered,
    paginatedRecords,
    saveMainSeo,
    toggleIndexable,
    saveFacetSeo,
    handleEditWarningDirect,
    navigateTo,
    notify,
  } = useFunctionSeoManager({
    workspaceLocale: propLocale,
    data,
    initialData,
  });

  const activeMetrics = healthMetricsByLocale?.[activeLocale] ?? healthMetrics;

  return (
    <div className="space-y-4">
      <CmsPageHeader
        icon={<SearchCheck />}
        title={dict.modules.system.seo.title}
        description={dict.modules.system.seo.description}
        meta={
          <div className="flex items-center gap-2 flex-wrap">
            <CmsLocaleDataTabs value={activeLocale} onChange={setActiveLocale} />
            <span className="rounded-md bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">
              {activeLocale.toUpperCase()} · {records.length} {dict.modules.system.seo.itemUnit}
            </span>
          </div>
        }
      />

      <CmsTabs
        ariaLabel="Khu vực SEO và URL"
        value={activeSection}
        onChange={(value) => setActiveSection(value as typeof activeSection)}
        items={[
          { id: 'overview', label: dict.modules.system.seo.tabs.overview, icon: ListChecks },
          { id: 'templates', label: dict.modules.system.seo.tabs.templates, icon: FileText },
          { id: 'redirects', label: dict.modules.system.seo.tabs.redirects, icon: Link2 },
        ]}
      />

      {activeSection === 'overview' && (
        <SeoOverviewTab
          records={records}
          metrics={activeMetrics}
          onOpenTemplates={(filter = 'all') => {
            setHealthFilter(filter);
            setActiveSection('templates');
          }}
          onOpenRedirects={() => setActiveSection('redirects')}
          onNavigate={navigateTo}
          onEditDirect={handleEditWarningDirect}
        />
      )}

      {activeSection === 'redirects' && (
        <RedirectWorkspaceTab
          records={records}
          initialRedirects={initialRedirects}
          canEdit={capabilities.canEdit}
          onNotify={notify}
        />
      )}

      {activeSection === 'templates' && (
        <SeoTemplatesTab
          filtered={filtered}
          paginatedRecords={paginatedRecords}
          query={query}
          setQuery={setQuery}
          healthFilter={healthFilter}
          setHealthFilter={setHealthFilter}
          expandedIds={expandedIds}
          toggleExpanded={toggleExpanded}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          setPageSize={setPageSize}
          canEdit={capabilities.canEdit}
          onEditMain={(item) => setEditingMain({ ...item })}
          onEditFacet={setEditingFacet}
          onToggleIndexable={toggleIndexable}
          onNavigate={navigateTo}
        />
      )}

      {/* Main Page SEO Editor Modal */}
      {editingMain && (
        <SeoEditor
          value={editingMain}
          onChange={setEditingMain}
          onClose={() => setEditingMain(null)}
          onSave={saveMainSeo}
          isSaving={isSavingMain}
        />
      )}

      {/* Facet Filter SEO Editor Modal */}
      {editingFacet && (
        <FacetSeoEditor
          moduleLabel={editingFacet.recordLabel}
          facet={editingFacet.facet}
          onClose={() => setEditingFacet(null)}
          onSave={saveFacetSeo}
          isSaving={isSavingFacet}
        />
      )}
    </div>
  );
};
