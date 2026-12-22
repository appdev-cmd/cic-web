'use client';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SERVICES_PAGE_CONFIG,
  pickServicesPageConfigView,
  type ServicesPageConfigView,
} from '@/features/services/domain/serviceCatalogContract';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';
import type { RuntimeCtaData } from '@/shared/components/rich-text/RuntimeCtaButton';
import { RuntimeCtaFormModal } from '@/shared/components/rich-text/RuntimeCtaFormModal';
import { SYSTEM_CTA_IDS, SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';
import { useI18n } from '@/shared/i18n';
import type { Product } from '@shared/types';
import { getProductsData } from '../features/products/productsData';
import {
  ServiceCatalogGrid,
  ServiceContactBand,
  ServiceDetailContent,
  ServiceHeroSection,
  type ServiceCategoryKey,
} from '../features/services/components';
import { ServiceLandingView } from '../features/services/landing/ServiceLandingView';
import { getServicesData } from '../features/services/servicesData';
import type { ServiceDetail } from '../features/services/types';
import {
  parseServiceUrlFilters,
  serializeServiceUrlFilters,
  type ServiceUrlFilters,
} from '../utils/catalogFilterUrl';
import { useDebouncedValue, useUrlFilterSync } from '../utils/useUrlFilterSync';
import { ConsultationModal } from './ConsultationModal';

interface ServicesViewProps {
  key?: string | number;
  initialServiceId?: string | null;
  initialFilters?: ServiceUrlFilters;
  onNavigateHome?: () => void;
  onOpenConsultation?: () => void;
  previewService?: ServiceDetail;
  services?: ServiceDetail[];
  products?: Product[];
  pageConfig?: ServicesPageConfigView;
  onNavigateToService?: (id: string) => void;
  onNavigateToList?: () => void;
}

export const ServicesView = ({
  initialServiceId = null,
  initialFilters,
  onNavigateHome,
  onOpenConsultation,
  previewService,
  services,
  products,
  pageConfig,
  onNavigateToService,
  onNavigateToList,
}: ServicesViewProps) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const { settings } = usePublicSettings();

  const resolvedPageConfig = useMemo(
    () => pageConfig ?? pickServicesPageConfigView(DEFAULT_SERVICES_PAGE_CONFIG, isEn ? 'en' : 'vi'),
    [pageConfig, isEn],
  );

  const hotline = settings?.values?.tel?.trim() || '024 3976 1381';
  const email =
    settings?.values?.public_email?.trim() ||
    settings?.values?.admin_email?.trim() ||
    'info@cic.com.vn';

  const servicesData = useMemo(() => {
    const source = services ?? getServicesData().services;
    return previewService
      ? [previewService, ...source.filter((item) => item.id !== previewService.id)]
      : source;
  }, [previewService, services]);

  const staticProducts = useMemo(getProductsData, []);
  const productsData = products ?? staticProducts.products;

  const resolveValidDomain = useCallback(
    (raw?: string | null): ServiceCategoryKey => {
      const cleaned = (raw ?? '').trim();
      if (!cleaned || cleaned === 'all') return 'all';
      const found = resolvedPageConfig.domains.find(
        (d) => d.key.toLowerCase() === cleaned.toLowerCase(),
      );
      return found ? found.key : 'all';
    },
    [resolvedPageConfig.domains],
  );

  const [activeServiceId, setActiveServiceId] = useState<string | null>(initialServiceId);
  const [activeCategory, setActiveCategory] = useState<ServiceCategoryKey>(() =>
    resolveValidDomain(initialFilters?.domain),
  );
  const [searchQuery, setSearchQuery] = useState(() => initialFilters?.q ?? '');
  const debouncedSearch = useDebouncedValue(searchQuery, 250);
  const lastInitialFiltersKeyRef = useRef(
    initialFilters ? serializeServiceUrlFilters(initialFilters) : '',
  );
  const [isConsultModalOpen, setIsConsultModalOpen] = useState(false);
  const [activeCtaForm, setActiveCtaForm] = useState<{
    formId: string;
    title: string;
    ctaId?: string;
  } | null>(null);

  useEffect(() => {
    setActiveServiceId(initialServiceId);
  }, [initialServiceId]);

  useEffect(() => {
    if (!initialFilters) return;
    const nextKey = serializeServiceUrlFilters(initialFilters);
    if (nextKey === lastInitialFiltersKeyRef.current) return;
    lastInitialFiltersKeyRef.current = nextKey;
    setActiveCategory(resolveValidDomain(initialFilters.domain));
    setSearchQuery(initialFilters.q);
  }, [initialFilters, resolveValidDomain]);

  const activeService = useMemo(
    () => servicesData.find((s) => s.id === activeServiceId) ?? null,
    [servicesData, activeServiceId],
  );

  const handlePopState = useCallback(
    (params: URLSearchParams) => {
      const parsed = parseServiceUrlFilters(params);
      setActiveCategory(resolveValidDomain(parsed.domain));
      setSearchQuery(parsed.q);
    },
    [resolveValidDomain],
  );

  useUrlFilterSync({
    enabled: !previewService && !activeService,
    queryString: serializeServiceUrlFilters({
      domain: activeCategory,
      q: debouncedSearch,
    }),
    onPopState: handlePopState,
  });

  const currentRelatedProducts = useMemo(() => {
    if (!activeService) return [];
    const relatedIds = activeService.relatedProductIds;
    if (relatedIds && relatedIds.length > 0) {
      return productsData.filter((p) => relatedIds.includes(p.id));
    }
    return products ? [] : productsData.slice(0, 4);
  }, [activeService, productsData, products]);

  const handleSelectService = (id: string) => {
    setActiveServiceId(id);
    onNavigateToService?.(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToList = () => {
    setActiveServiceId(null);
    onNavigateToList?.();
  };

  const handleTriggerConsultation = () => {
    if (onOpenConsultation) {
      onOpenConsultation();
      return;
    }
    setIsConsultModalOpen(true);
  };

  if (activeService) {
    if (activeService.layoutMode === 'landing' && activeService.landingConfig) {
      return (
        <ServiceLandingView
          service={activeService}
          allServices={servicesData}
          relatedProducts={currentRelatedProducts}
          locale={isEn ? 'en' : 'vi'}
          hotline={hotline}
          email={email}
          onNavigateHome={onNavigateHome}
          onNavigateToList={handleBackToList}
          onSelectService={handleSelectService}
        />
      );
    }

    return (
      <ServiceDetailContent
        activeService={activeService}
        allServices={servicesData}
        relatedProducts={currentRelatedProducts}
        locale={locale}
        hotline={hotline}
        email={email}
        onBackToList={handleBackToList}
        onNavigateHome={onNavigateHome}
        onSelectService={handleSelectService}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <ServiceHeroSection
        isEn={isEn}
        pageConfig={resolvedPageConfig}
        onNavigateHome={onNavigateHome}
      />

      <ServiceCatalogGrid
        services={servicesData}
        domains={resolvedPageConfig.domains}
        locale={locale}
        catalogTitle={resolvedPageConfig.catalogTitle}
        catalogSubtitle={resolvedPageConfig.catalogSubtitle}
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        onCategoryChange={setActiveCategory}
        onSearchChange={setSearchQuery}
        onSelectService={handleSelectService}
      />

      <ServiceContactBand
        isEn={isEn}
        locale={locale}
        title={resolvedPageConfig.contactTitle}
        description={resolvedPageConfig.contactDescription}
        ctaLabel={resolvedPageConfig.contactCtaLabel}
        contactCta={resolvedPageConfig.resolvedContactCta}
        hotline={hotline}
        onOpenConsultation={handleTriggerConsultation}
        onOpenCtaForm={(formId, title, ctaId) => setActiveCtaForm({ formId, title, ctaId })}
      />

      {activeCtaForm && (
        <RuntimeCtaFormModal
          formId={activeCtaForm.formId}
          title={activeCtaForm.title}
          ctaId={activeCtaForm.ctaId}
          workspace={locale}
          onClose={() => setActiveCtaForm(null)}
        />
      )}

      {!onOpenConsultation && (
        <ConsultationModal
          isOpen={isConsultModalOpen}
          onClose={() => setIsConsultModalOpen(false)}
          hotline={hotline}
          sourceContext={{
            formId: SYSTEM_FORM_IDS.serviceConsultation,
            ctaId: SYSTEM_CTA_IDS.serviceConsultation,
            ctaName: resolvedPageConfig.contactCtaLabel,
            placementKey: 'services.catalog.cta',
            pageType: 'services_catalog',
            pageId: 'services',
          }}
        />
      )}
    </div>
  );
};
