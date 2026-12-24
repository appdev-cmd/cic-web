'use client';

import React from 'react';
import { Phone, Mail } from 'lucide-react';
import {
  DEFAULT_CONTACT_PAGE_CONFIG,
  pickContactPageConfigView,
  type ContactPageConfigView,
} from '@/features/contact/domain/contactPageConfig';
import { SYSTEM_CTA_IDS, SYSTEM_FORM_IDS } from '@/shared/customerInteractionContract';
import { sanitizeHtmlContent, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import { Reveal } from '@shared/motion';
import { useI18n } from '@/shared/i18n';
import { usePublicSettings } from '@/shared/context/PublicSettingsContext';
import { ContactRequestFormCard } from '@/web/features/contact/ContactRequestFormCard';

function formatContactHeadingHtml(rawTitle?: string): string {
  if (!rawTitle) {
    return 'Sẵn sàng kiến tạo <br /> <span class="text-orange-600">Tương lai số</span>';
  }
  if (/<[a-z][\s\S]*>/i.test(rawTitle)) {
    return sanitizeHtmlContent(rawTitle);
  }
  for (const kw of ['Tương lai số', 'the Digital Future', 'Digital Future']) {
    if (rawTitle.includes(kw)) {
      const [before] = rawTitle.split(kw);
      return `${sanitizeInlineTextHtml(before ?? '')}<br /> <span class="text-orange-600">${kw}</span>`;
    }
  }
  return sanitizeInlineTextHtml(rawTitle);
}

interface HomeContactSectionProps {
  contactCta?: {
    title?: string;
    description?: string;
    phone?: string;
    email?: string;
    submitLabel?: string;
    formId?: string;
  };
  contactPageConfig?: ContactPageConfigView;
}

export const HomeContactSection: React.FC<HomeContactSectionProps> = ({
  contactCta,
  contactPageConfig,
}) => {
  const { locale } = useI18n();
  const { settings } = usePublicSettings();
  const isEn = locale === 'en';

  const resolvedPhone =
    contactCta?.phone?.trim() || settings?.values?.tel?.trim() || '024 3976 1381';
  const resolvedEmail =
    contactCta?.email?.trim() ||
    settings?.values?.public_email?.trim() ||
    settings?.values?.admin_email?.trim() ||
    'info@cic.com.vn';
  const resolvedFormId = contactCta?.formId?.trim() || SYSTEM_FORM_IDS.homeContact;
  const resolvedFormConfig =
    contactPageConfig ?? pickContactPageConfigView(DEFAULT_CONTACT_PAGE_CONFIG, isEn ? 'en' : 'vi');

  return (
    <section
      data-page-builder-section-key="home.contact_cta"
      id="contact"
      className="py-12 sm:py-16 border-t border-slate-200/60 bg-slate-100/40 overflow-hidden relative z-10"
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-orange-600 opacity-5 blur-[150px] rounded-full translate-x-1/2 -translate-y-1/2" />
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-[0.95fr_1.05fr] gap-10 lg:gap-12 items-center">
          <Reveal variant="left" distance="md">
            <h2
              data-page-builder-config-path={JSON.stringify(['title'])}
              className="text-3xl md:text-5xl font-black text-slate-950 mb-5 leading-[1.1] tracking-tighter"
              dangerouslySetInnerHTML={{ __html: formatContactHeadingHtml(contactCta?.title) }}
            />
            <p
              data-page-builder-config-path={JSON.stringify(['description'])}
              className="text-slate-600 text-base mb-10 max-w-xl font-medium leading-relaxed"
              dangerouslySetInnerHTML={{
                __html: sanitizeInlineTextHtml(
                  contactCta?.description ||
                    (isEn
                      ? 'Our team of engineering specialists is ready to listen and deliver tailored technology solutions for your enterprise.'
                      : 'Đội ngũ chuyên gia của chúng tôi luôn sẵn sàng lắng nghe và cung cấp những giải pháp công nghệ tối ưu nhất cho doanh nghiệp của bạn.'),
                ),
              }}
            />

            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-[8px] bg-white border border-slate-200/80 flex items-center justify-center text-orange-600 flex-shrink-0 shadow-xs">
                  <Phone size={22} />
                </div>
                <div>
                  <div className="text-slate-500 font-bold uppercase text-[11px] tracking-wider mb-1">
                    {isEn ? 'Consultation Hotline' : 'Hotline tư vấn'}
                  </div>
                  <div className="text-xl text-slate-950 font-black">{resolvedPhone}</div>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-[8px] bg-white border border-slate-200/80 flex items-center justify-center text-orange-600 flex-shrink-0 shadow-xs">
                  <Mail size={22} />
                </div>
                <div>
                  <div className="text-slate-500 font-bold uppercase text-[11px] tracking-wider mb-1">
                    {isEn ? 'Contact Email' : 'Email liên hệ'}
                  </div>
                  <div className="text-xl text-slate-950 font-black">{resolvedEmail}</div>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal variant="right" distance="md" delay={0.14}>
            <ContactRequestFormCard
              isEn={isEn}
              pageConfig={resolvedFormConfig}
              fieldIdPrefix="home-contact"
              formId={resolvedFormId}
              formName={isEn ? 'Homepage Consultation' : 'Tư vấn trang chủ'}
              sectionKey="home.contact_cta.form"
              sourceContext={{
                pageType: 'home',
                pageId: 'home',
                pageTitle: isEn ? 'Home' : 'Trang chủ',
                placementKey: 'home.contact_section',
                ctaId: SYSTEM_CTA_IDS.homeContact,
              }}
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
};
