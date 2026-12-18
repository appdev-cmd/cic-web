import React from 'react';
import { ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { typeCaption, typeLabel } from '@shared/components/Typography';
import { sanitizeHref } from '@/shared/lib/sanitize';
import {
  buildBranchGoogleMapsDirectionsUrl,
  parsePhoneNumbers,
} from '@/web/utils/contactLinks';

interface FooterBranchBlockProps {
  title: string;
  address: string;
  mapEmbedUrl?: string;
  mapQuery?: string;
  phone?: string;
  supportPhone?: string;
  email?: string;
  domain?: string;
  teamview?: string;
  locale: 'vi' | 'en';
}

/**
 * Renders one office/branch contact column in the site footer with clickable
 * Google Maps directions and individually separated dialable phone links.
 */
export const FooterBranchBlock: React.FC<FooterBranchBlockProps> = ({
  title,
  address,
  mapEmbedUrl,
  mapQuery,
  phone,
  supportPhone,
  email,
  domain,
  teamview,
  locale,
}) => {
  const mapsUrl = buildBranchGoogleMapsDirectionsUrl({
    mapEmbedUrl,
    mapSearchQuery: mapQuery,
    address,
  });
  const primaryPhones = parsePhoneNumbers(phone);
  const supportPhones = parsePhoneNumbers(supportPhone);
  const cleanEmail = email?.trim() || '';
  const cleanDomain = domain?.trim() || '';
  const cleanTeamview = teamview?.trim() || '';

  return (
    <div>
      <h3 className={`${typeLabel} text-white mb-6 flex items-center gap-2`}>
        <MapPin size={18} className="text-orange-600 shrink-0" />
        <span>{title}</span>
      </h3>

      <div className={`${typeCaption} space-y-4 text-slate-400`}>
        {mapsUrl ? (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={locale === 'en' ? 'Open directions in Google Maps' : 'Mở chỉ đường trên Google Maps'}
            className="block leading-relaxed text-slate-400 hover:text-orange-500 hover:underline underline-offset-4 transition-colors"
          >
            {address}
          </a>
        ) : (
          <p className="leading-relaxed">{address}</p>
        )}

        <div className="flex flex-col gap-2">
          {primaryPhones.length > 0 && (
            <div className="flex items-start gap-2">
              <Phone size={14} className="text-orange-600 shrink-0 mt-1" />
              <div className="flex flex-col items-start gap-1">
                {primaryPhones.map((item) => (
                  <a
                    key={`${item.telHref}-${item.display}`}
                    href={item.telHref}
                    className="inline-block whitespace-nowrap font-bold text-slate-400 hover:text-orange-500 transition-colors"
                  >
                    {item.display}
                  </a>
                ))}
              </div>
            </div>
          )}

          {supportPhones.length > 0 && (
            <div className="flex items-start gap-2">
              <Phone size={14} className="text-orange-600 shrink-0 mt-1" />
              <div className="flex flex-col items-start gap-1">
                <span className="text-slate-500 font-semibold">
                  {locale === 'en' ? 'Support:' : 'CSKH / Kỹ thuật:'}
                </span>
                {supportPhones.map((item) => (
                  <a
                    key={`support-${item.telHref}-${item.display}`}
                    href={item.telHref}
                    className="inline-block whitespace-nowrap font-bold text-slate-400 hover:text-orange-500 transition-colors"
                  >
                    {item.display}
                  </a>
                ))}
              </div>
            </div>
          )}

          {cleanEmail && (
            <a
              href={`mailto:${cleanEmail}`}
              className="inline-flex items-center gap-2 hover:text-orange-500 transition-colors font-bold w-fit"
            >
              <Mail size={14} className="text-orange-600 shrink-0" />
              <span>{cleanEmail}</span>
            </a>
          )}

          {cleanDomain && (
            <a
              href={sanitizeHref(
                cleanDomain.startsWith('http') ? cleanDomain : `https://${cleanDomain}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 hover:text-orange-500 transition-colors font-bold w-fit"
            >
              <ExternalLink size={14} className="text-orange-600 shrink-0" />
              <span>{cleanDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}</span>
            </a>
          )}

          {cleanTeamview && (
            <a
              href={sanitizeHref(
                cleanTeamview.startsWith('http') ? cleanTeamview : `https://${cleanTeamview}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 hover:text-orange-500 transition-colors font-bold w-fit"
            >
              <ExternalLink size={14} className="text-orange-600 shrink-0" />
              <span>{locale === 'en' ? 'Remote Support' : 'Hỗ trợ từ xa'}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
