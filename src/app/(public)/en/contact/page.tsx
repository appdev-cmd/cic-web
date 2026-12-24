import type { Metadata } from 'next';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import { getPublicContactPageConfig } from '@/features/contact/server/pageConfig';
import { ContactView } from '@/web/components/ContactView';
import { getPublicContactContentFromConfiguration } from '@/shared/configuration/publicWebsiteConfiguration';
import type { ContactPageModel } from '@/shared/page-content/models';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildFunctionPageMetadata({
    moduleKey: 'contact',
    viewKey: 'contact',
    locale: 'en',
    fallbackTitle: 'Contact CIC — Enterprise Consultation',
    fallbackDescription:
      'Headquarters, branch locations, and inquiry submission channels for CIC engineering technologies and services.',
    path: BILINGUAL_ROUTE_PAIRS.contact.en,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.contact,
  });
}

export default async function EnContactPage() {
  const [settings, pageConfig] = await Promise.all([
    getPublicSystemSettings('en'),
    getPublicContactPageConfig('en'),
  ]);

  const publishedBranches = settings.branches
    .filter((b) => b.published)
    .sort((a, b) => a.ordering - b.ordering);

  const contactContent: ContactPageModel =
    publishedBranches.length > 0
      ? {
          branches: {
            title: pageConfig.branchesTitle,
            branches: publishedBranches.map((b) => {
              const searchQuery = b.mapSearchQuery || b.address;
              return {
                id: b.id,
                name: b.name,
                address: b.address,
                phone: b.phone,
                email: b.email,
                fax: b.fax || undefined,
                workingHours: b.workingHours,
                mapUrl:
                  b.mapEmbedUrl ||
                  `https://www.google.com/maps?q=${encodeURIComponent(searchQuery)}&output=embed`,
                searchQuery,
              };
            }),
          },
        }
      : getPublicContactContentFromConfiguration('en');

  return (
    <ContactView
      content={contactContent}
      pageConfig={pageConfig}
      socialChannels={{
        zaloUrl: settings.values.zalo_url,
        hotline: settings.values.tel,
        hotline2: settings.values.tel2,
        publicEmail: settings.values.public_email || settings.values.admin_email,
      }}
    />
  );
}
