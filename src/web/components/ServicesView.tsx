'use client';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SERVICES_PAGE_CONFIG,
  pickServicesPageConfigView,
  type ServiceDomainOption,
  type ServicesPageConfigView,
} from '@/features/services/domain/serviceCatalogContract';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';
import { RuntimeCtaFormModal } from '@/shared/components/rich-text/RuntimeCtaFormModal';
import { SYSTEM_CTA_IDS, SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';
import { useI18n } from '@/shared/i18n';
import type { Product } from '@shared/types';
import { getProductsData } from '../features/products/productsData';
import {
  ServiceContactBand,
  ServiceDetailContent,
  ServiceDomainGrid,
  ServiceGroupHero,
  ServiceGroupListSection,
  ServiceHeroSection,
} from '../features/services/components';
import { ServiceLandingView } from '../features/services/landing/ServiceLandingView';
import { getServicesData } from '../features/services/servicesData';
import type { ServiceDetail } from '../features/services/types';
import { ConsultationModal } from './ConsultationModal';

interface ServicesViewProps {
  key?: string | number;
  initialServiceId?: string | null;
  activeDomain?: ServiceDomainOption | null;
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
  activeDomain = null,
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

  const [activeServiceId, setActiveServiceId] = useState<string | null>(initialServiceId);
  const [isConsultModalOpen, setIsConsultModalOpen] = useState(false);
  const [activeCtaForm, setActiveCtaForm] = useState<{
    formId: string;
    title: string;
    ctaId?: string;
  } | null>(null);

  useEffect(() => {
    setActiveServiceId(initialServiceId);
  }, [initialServiceId]);

  const activeService = useMemo(
    () => servicesData.find((s) => s.id === activeServiceId) ?? null,
    [servicesData, activeServiceId],
  );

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
      {activeDomain ? (
        <>
          <ServiceGroupHero
            domain={activeDomain}
            isEn={isEn}
            onNavigateHome={onNavigateHome}
            onNavigateToList={onNavigateToList}
          />
          <ServiceGroupListSection
            domain={activeDomain}
            services={servicesData}
            locale={locale}
            onNavigateToList={onNavigateToList}
            onSelectService={handleSelectService}
          />
        </>
      ) : (
        <>
          <ServiceHeroSection
            isEn={isEn}
            pageConfig={resolvedPageConfig}
            onNavigateHome={onNavigateHome}
          />
          <ServiceDomainGrid
            services={servicesData}
            domains={resolvedPageConfig.domains}
            locale={locale}
            catalogTitle={resolvedPageConfig.catalogTitle}
            catalogSubtitle={resolvedPageConfig.catalogSubtitle}
          />
        </>
      )}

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
            placementKey: activeDomain ? `services.group.${activeDomain.key}.cta` : 'services.catalog.cta',
            pageType: activeDomain ? 'services_group' : 'services_catalog',
            pageId: activeDomain ? activeDomain.key : 'services',
          }}
        />
      )}
    </div>
  );
};
