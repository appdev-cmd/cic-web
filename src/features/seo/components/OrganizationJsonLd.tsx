import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import { CANONICAL_SITE_URL } from '@/lib/seo/siteUrl';
import { JsonLdScript } from '@/lib/seo/jsonLd';

function publicUrl(value?: string): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return `${CANONICAL_SITE_URL}${trimmed}`;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function primaryPhone(raw?: string | null): string | undefined {
  const first = (raw || '')
    .split(/(?:\s*[/;|,]\s*|\s+[-–—]\s+)/)
    .map((p) => p.trim())
    .find((p) => p.replace(/\D/g, '').length >= 8);
  return first || undefined;
}

export async function OrganizationJsonLd({ locale = 'vi' }: { locale?: 'vi' | 'en' } = {}) {
  const settings = await getPublicSystemSettings(locale);
  const values = settings.values;
  const headOffice = settings.branches.find((branch) => branch.isHeadOffice);
  const otherBranches = settings.branches.filter((branch) => !branch.isHeadOffice);
  const name = values.legal_name?.trim() || values.site_name?.trim();
  if (!name) return null;

  const sameAs = ['facebook', 'youtube', 'linkedin_url', 'twitter', 'zalo_url']
    .map((key) => publicUrl(values[key]))
    .filter((url): url is string => Boolean(url));
  const email = headOffice?.email?.trim() || values.public_email?.trim();
  const telephone = primaryPhone(headOffice?.phone) || primaryPhone(values.tel);
  const address = headOffice?.address?.trim() || values.address?.trim();
  const logo = publicUrl(values.logo);

  const contactPoints: Record<string, unknown>[] = [];
  if (email || telephone) {
    contactPoints.push({
      '@type': 'ContactPoint',
      contactType: 'customer service',
      areaServed: 'VN',
      ...(email ? { email } : {}),
      ...(telephone ? { telephone } : {}),
    });
  }
  for (const branch of otherBranches) {
    const branchTel = primaryPhone(branch.phone);
    const branchEmail = branch.email?.trim();
    if (branchTel || branchEmail) {
      contactPoints.push({
        '@type': 'ContactPoint',
        contactType: branch.name || 'branch office',
        areaServed: 'VN',
        ...(branchEmail ? { email: branchEmail } : {}),
        ...(branchTel ? { telephone: branchTel } : {}),
      });
    }
  }

  const organization = {
    '@type': 'Organization',
    '@id': `${CANONICAL_SITE_URL}/#organization`,
    name,
    url: CANONICAL_SITE_URL,
    ...(logo ? { logo: { '@type': 'ImageObject', url: logo } } : {}),
    ...(contactPoints.length ? { contactPoint: contactPoints } : {}),
    ...(address ? { address: { '@type': 'PostalAddress', streetAddress: address, addressCountry: 'VN' } } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };

  return <JsonLdScript id="organization-schema" data={{
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      {
        '@type': 'WebSite',
        '@id': `${CANONICAL_SITE_URL}/#website`,
        url: CANONICAL_SITE_URL,
        name: values.site_name?.trim() || name,
        publisher: { '@id': `${CANONICAL_SITE_URL}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${CANONICAL_SITE_URL}${locale === 'en' ? '/en' : ''}/search?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  }} />;
}
