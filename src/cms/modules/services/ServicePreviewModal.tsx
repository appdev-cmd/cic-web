'use client';

import React, { useMemo } from 'react';
import { ServicesView } from '@/web/components/ServicesView';
import { CmsWebsitePreviewDialog } from '../../components/CmsWebsitePreviewDialog';
import type { ServicesModuleData } from '../../data/EditorialContentDataSource';
import { buildServicePreviewContext } from './servicePreviewMapper';
import type { ServiceItem } from './types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  service: ServiceItem | null;
  allServices?: ServiceItem[];
  productOptions?: ServicesModuleData['productOptions'];
}

export const ServicePreviewModal: React.FC<Props> = ({
  isOpen,
  onClose,
  service,
  allServices = [],
  productOptions = [],
}) => {
  const ctx = useMemo(
    () => (service ? buildServicePreviewContext(service, allServices, productOptions) : null),
    [service, allServices, productOptions],
  );

  return (
    <CmsWebsitePreviewDialog
      isOpen={isOpen && Boolean(ctx)}
      title="Xem trước trên Website"
      subtitle={service ? `/dich-vu/${service.slug || service.id}` : undefined}
      ariaLabel="Xem trước dịch vụ"
      view="services"
      onClose={onClose}
    >
      {ctx && (
        <ServicesView
          initialServiceId={ctx.previewService.id}
          previewService={ctx.previewService}
          services={ctx.services}
          products={ctx.products}
          onNavigateHome={() => undefined}
        />
      )}
    </CmsWebsitePreviewDialog>
  );
};
