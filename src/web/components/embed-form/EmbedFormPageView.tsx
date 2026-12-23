'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Mail, Phone, ShieldCheck } from 'lucide-react';
import { decodeHtmlEntities } from '@/shared/lib/content';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';
import { parsePhoneNumbers } from '@/web/utils/contactLinks';
import type { LoadedEmbedFormPageData } from '@/features/embed-form/server/loadEmbedFormContext';
import { EmbedFormEntityCard } from './EmbedFormEntityCard';
import { CicEmbedFormWidget } from '@/shared/components/embed-form/CicEmbedFormWidget';

interface EmbedFormPageViewProps {
  data: LoadedEmbedFormPageData;
}

export function EmbedFormPageView({ data }: EmbedFormPageViewProps) {
  const { locale, cta, entity, support } = data;
  const isEn = locale === 'en';
  const hotlineNumbers = useMemo(() => parsePhoneNumbers(support.hotline), [support.hotline]);

  const backHref = entity
    ? buildPublicDetailHref(locale, entity.entityType, entity.slug || entity.id)
    : isEn
      ? '/en'
      : '/';

  const pageTitle = decodeHtmlEntities(cta.pageTitle);
  const description = cta.description ? decodeHtmlEntities(cta.description) : '';

  return (
    <div className="pt-8 pb-16 min-h-screen bg-[#F5F6F8] text-slate-900 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header / Back Navigation */}
        <div className="border-b border-slate-200 pb-6 space-y-2.5">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-orange-600 transition-colors"
          >
            <ArrowLeft size={15} />
            <span>
              {entity
                ? isEn
                  ? 'Back to content'
                  : 'Quay lại nội dung'
                : isEn
                  ? 'Back to home'
                  : 'Quay lại trang chủ'}
            </span>
          </Link>

          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-slate-950 mt-1">
              {pageTitle}
            </h1>
            {description ? (
              <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
                {description}
              </p>
            ) : null}
          </div>
        </div>

        {/* Main 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT: Entity context + Support channels */}
          <div className="lg:col-span-5 space-y-5">
            {entity ? <EmbedFormEntityCard entity={entity} locale={locale} /> : null}

            <div className="bg-white border border-slate-200 rounded-[12px] p-6 shadow-sm space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-black uppercase tracking-wider text-slate-950 flex items-center gap-2">
                  <span className="w-1 h-4 rounded-full bg-orange-600 shrink-0" />
                  <span>{isEn ? 'Direct Support Channels' : 'Kênh hỗ trợ trực tiếp'}</span>
                </h2>
              </div>

              <div className="space-y-3.5 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                    <Phone size={16} className="text-orange-600" />
                  </div>
                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Hotline
                    </span>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {hotlineNumbers.length > 0 ? (
                        hotlineNumbers.map((item, idx) => (
                          <React.Fragment key={`${item.telHref}-${idx}`}>
                            {idx > 0 ? (
                              <span className="text-slate-300" aria-hidden="true">
                                /
                              </span>
                            ) : null}
                            <a
                              href={item.telHref}
                              className="font-bold text-slate-900 hover:text-orange-600 transition-colors"
                            >
                              {item.display}
                            </a>
                          </React.Fragment>
                        ))
                      ) : (
                        <span className="font-bold text-slate-900">{support.hotline}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                    <Mail size={16} className="text-orange-600" />
                  </div>
                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Email
                    </span>
                    <a
                      href={`mailto:${support.email}`}
                      className="font-bold text-slate-900 hover:text-orange-600 transition-colors break-all"
                    >
                      {support.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                    <Clock size={16} className="text-orange-600" />
                  </div>
                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {isEn ? 'Working Hours' : 'Thời gian làm việc'}
                    </span>
                    <span className="font-medium text-slate-700 text-xs sm:text-sm">
                      {support.workingHours ||
                        (isEn
                          ? 'Mon – Fri: 08:00 – 17:30 (GMT+7)'
                          : 'Thứ 2 – Thứ 6: 08:00 – 17:30')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-start gap-2.5">
                <ShieldCheck size={18} className="text-orange-600 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isEn
                    ? 'Your information is strictly confidential in accordance with ISO/IEC 27001 and personal data protection regulations.'
                    : 'Thông tin của anh/chị được bảo mật tuyệt đối theo tiêu chuẩn ISO/IEC 27001 và Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.'}
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT: Embedded CIC Form */}
          <div className="lg:col-span-7">
            <div className="bg-white border border-slate-200 rounded-[12px] shadow-sm p-5 sm:p-8">
              <CicEmbedFormWidget embedFormKey={cta.embedFormKey} locale={locale} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
