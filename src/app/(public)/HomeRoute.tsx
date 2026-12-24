'use client';

import { usePathname, useRouter } from 'next/navigation';
import { HomeView } from '@/web/components/HomeView';
import { getLegacyHomePageContent } from '@/shared/page-content/legacyPageContent';
import type { HomePageModel } from '@/shared/page-content/models';
import type { ContactPageConfigView } from '@/features/contact/domain/contactPageConfig';

interface HomeRouteProps {
  initialContent?: HomePageModel;
  contactPageConfig?: ContactPageConfigView;
}

export function HomeRoute({ initialContent, contactPageConfig }: HomeRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const isEn = pathname === '/en' || pathname.startsWith('/en/');
  const prefix = isEn ? '/en' : '';

  const navigate = (view: string) => {
    if (view === 'home') {
      router.push(isEn ? '/en' : '/');
      return;
    }
    if (view === 'about') {
      router.push(isEn ? '/en/about' : '/gioi-thieu');
      return;
    }
    router.push(`${prefix}/${view}`);
  };

  const noop = () => undefined;
  const content = initialContent ?? getLegacyHomePageContent(isEn ? 'en' : 'vi');

  return (
    <HomeView
      content={content}
      contactPageConfig={contactPageConfig}
      setCurrentView={navigate}
      setActiveLink={noop}
      setActiveServiceId={(id) => id && router.push(`${prefix}/services/${id}`)}
      setActiveProjectId={(id) => id && router.push(`${prefix}/projects/${id}`)}
      setPreSelectedNewsCategory={() => router.push(`${prefix}/news`)}
      onSelectNews={(slugOrId) => slugOrId && router.push(`${prefix}/news/${slugOrId}`)}
      setAboutSubTab={() => router.push(isEn ? '/en/about' : '/gioi-thieu')}
      setActiveEventId={(id) => {
        if (!id) return;
        const target = String(id).trim();
        if (target.startsWith('/')) {
          router.push(target);
        } else {
          router.push(`${prefix}/events/${target}`);
        }
      }}
      setIsRegisteringEvent={noop}
    />
  );
}
