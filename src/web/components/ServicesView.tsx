'use client';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';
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
import { getServicesData } from '../features/services/servicesData';
import type { ServiceDetail } from '../features/services/types';
import { ConsultationModal } from './ConsultationModal';

interface ServicesViewProps {
  key?: string | number;
  initialServiceId?: string | null;
  onNavigateHome?: () => void;
  onOpenConsultation?: () => void;
  previewService?: ServiceDetail;
  services?: ServiceDetail[];
  products?: Product[];
  onNavigateToService?: (id: string) => void;
  onNavigateToList?: () => void;
}

export const ServicesView = ({
  initialServiceId = null,
  onNavigateHome,
  onOpenConsultation,
  previewService,
  services,
  products,
  onNavigateToService,
  onNavigateToList,
}: ServicesViewProps) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const { settings } = usePublicSettings();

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
  const [activeCategory, setActiveCategory] = useState<ServiceCategoryKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isConsultModalOpen, setIsConsultModalOpen] = useState(false);

  useEffect(() => {
    setActiveServiceId(initialServiceId);
  }, [initialServiceId]);

  const activeService = useMemo(
    () => servicesData.find((s) => s.id === activeServiceId) ?? null,
    [servicesData, activeServiceId],
  );

  const currentRelatedProducts = useMemo(() => {
    if (!activeService) return [];
    if (activeService.relatedProductIds && activeService.relatedProductIds.length > 0) {
      return productsData.filter((p) => activeService.relatedProductIds!.includes(p.id));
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
      <ServiceHeroSection isEn={isEn} onNavigateHome={onNavigateHome} />

      <ServiceCatalogGrid
        services={servicesData}
        locale={locale}
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        onCategoryChange={setActiveCategory}
        onSearchChange={setSearchQuery}
        onSelectService={handleSelectService}
      />

      <ServiceContactBand
        isEn={isEn}
        hotline={hotline}
        onOpenConsultation={handleTriggerConsultation}
      />

      {!onOpenConsultation && (
        <ConsultationModal
          isOpen={isConsultModalOpen}
          onClose={() => setIsConsultModalOpen(false)}
          hotline={hotline}
        />
      )}
    </div>
  );
};
