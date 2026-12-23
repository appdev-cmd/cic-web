'use client';

import { useRouter } from 'next/navigation';
import type {
  ServiceDomainOption,
  ServicesPageConfigView,
} from '@/features/services/domain/serviceCatalogContract';
import { useI18n } from '@/shared/i18n';
import type { Product } from '@/shared/types';
import { ServicesView } from '@/web/components/ServicesView';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';
import type { ServiceDetail } from './types';

export function ServicesRuntimeView({
  services,
  products,
  initialServiceId,
  activeDomain,
  pageConfig,
}: {
  services: ServiceDetail[];
  products: Product[];
  initialServiceId?: string | null;
  activeDomain?: ServiceDomainOption | null;
  pageConfig?: ServicesPageConfigView;
}) {
  const router = useRouter();
  const { locale } = useI18n();
  const isEn = locale === 'en';

  return (
    <ServicesView
      services={services}
      products={products}
      pageConfig={pageConfig}
      initialServiceId={initialServiceId ?? null}
      activeDomain={activeDomain ?? null}
      onNavigateHome={() => router.push(isEn ? '/en' : '/')}
      onNavigateToList={() => router.push(isEn ? '/en/services' : '/services')}
      onNavigateToService={(id) => {
        const service = services.find((item) => item.id === id);
        if (service) {
          router.push(buildPublicDetailHref(locale, 'services', service.slug ?? service.id));
        }
      }}
    />
  );
}
