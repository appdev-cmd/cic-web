'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from '@/shared/i18n';
import type { Product } from '@/shared/types';
import { ServicesView } from '@/web/components/ServicesView';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';
import type { ServiceDetail } from './types';

export function ServicesRuntimeView({
  services,
  products,
  initialServiceId,
}: {
  services: ServiceDetail[];
  products: Product[];
  initialServiceId?: string | null;
}) {
  const router = useRouter();
  const { locale } = useI18n();
  const isEn = locale === 'en';

  return (
    <ServicesView
      services={services}
      products={products}
      initialServiceId={initialServiceId ?? null}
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
