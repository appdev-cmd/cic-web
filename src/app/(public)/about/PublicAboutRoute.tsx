'use client';

import { useRouter } from 'next/navigation';
import { AboutView } from '@/web/components/AboutView';
import { getLegacyAboutCapacityContent, getLegacyAboutPageContent } from '@/shared/page-content/legacyPageContent';
import type { AboutCapacityModel, AboutPageModel } from '@/shared/page-content/models';
import type { FlipbookDocumentModel } from '@/features/flipbook/domain/flipbookContract';
import { useI18n } from '@/shared/i18n';
import { buildAboutTabHref, buildLocalizedStaticHref } from '@/web/utils/publicLinks';

interface PublicAboutRouteProps {
  activeTab: 'overview' | 'structure' | 'experience';
  pageSections?: readonly {
    sectionKey: string;
    config: Record<string, unknown>;
    references?: readonly { entityType: string; entityIds: readonly string[] }[];
  }[];
  aboutContent?: AboutPageModel;
  capacityContent?: AboutCapacityModel;
  profileDoc?: FlipbookDocumentModel | null;
}

export function PublicAboutRoute({
  activeTab,
  pageSections,
  aboutContent,
  capacityContent,
  profileDoc,
}: PublicAboutRouteProps) {
  const router = useRouter();
  const { locale } = useI18n();

  const handleTabChange = (tab: 'overview' | 'structure' | 'experience') => {
    router.push(buildAboutTabHref(locale, tab));
  };

  return (
    <AboutView
      activeTab={activeTab}
      setActiveTab={handleTabChange}
      onNavigateToContact={() => router.push(buildLocalizedStaticHref(locale, '/contact', '/en/contact'))}
      aboutContent={aboutContent ?? getLegacyAboutPageContent()}
      capacityContent={capacityContent ?? getLegacyAboutCapacityContent()}
      pageSections={pageSections}
      profileDoc={profileDoc}
    />
  );
}
