'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, Clock, ExternalLink, MapPin, MessageSquare } from 'lucide-react';
import type { EventItemViewModel } from '@/features/events/types';
import { mapViewModelToPublicEvent } from './EventsRuntimeView';
import { EventRegistrationView } from './components/registration/EventRegistrationView';
import { getStatusBadgeStyle, getStatusLabel } from './components/eventUtils';
import {
  buildConsultationHref,
  buildPublicDetailHref,
} from '@/web/utils/publicLinks';

interface EventRegistrationRouteViewProps {
  event: EventItemViewModel;
  locale: 'vi' | 'en';
}

export function EventRegistrationRouteView({
  event,
  locale,
}: EventRegistrationRouteViewProps) {
  const router = useRouter();
  const isEn = locale === 'en';
  const mappedEvent = useMemo(
    () => mapViewModelToPublicEvent(event, locale),
    [event, locale]
  );
  const detailHref = buildPublicDetailHref(
    locale,
    'events',
    mappedEvent.slug || mappedEvent.id
  );
  const consultationHref = buildConsultationHref(locale);

  const showSystemForm =
    mappedEvent.isOpenRegistration && !mappedEvent.registrationUrl;

  return (
    <div className="pt-8 pb-12 relative min-h-screen bg-[#F5F6F8] text-slate-900 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {showSystemForm ? (
          <EventRegistrationView
            event={mappedEvent}
            fromDetail={true}
            onCancel={() => router.push(detailHref)}
          />
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            <Link
              href={detailHref}
              className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-700 hover:text-orange-600 transition-colors"
            >
              <ArrowLeft size={16} />
              <span>
                {isEn ? 'Back to event details' : 'Quay lại chi tiết sự kiện'}
              </span>
            </Link>

            <div className="bg-white border border-slate-200 rounded-[12px] shadow-sm p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-[10px] bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                    <Calendar className="text-orange-600" size={24} />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600 block">
                      {isEn ? 'Event Registration' : 'Đăng ký tham dự sự kiện'}
                    </span>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 leading-snug">
                      {mappedEvent.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <Clock size={13} className="text-orange-600" />
                        {mappedEvent.date}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin size={13} className="text-orange-600" />
                        {mappedEvent.location.split(',')[0]}
                      </span>
                    </div>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 text-[11px] font-bold uppercase tracking-wider shrink-0 rounded-[6px] ${getStatusBadgeStyle(
                    mappedEvent.status
                  )}`}
                >
                  {getStatusLabel(mappedEvent.status, locale)}
                </span>
              </div>

              {mappedEvent.isOpenRegistration && mappedEvent.registrationUrl ? (
                <div className="space-y-5">
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {isEn
                      ? 'Registration for this event is handled through an external registration portal. Please click the button below to complete your registration.'
                      : 'Sự kiện này tiếp nhận đăng ký qua cổng đăng ký riêng của Ban tổ chức. Vui lòng bấm nút bên dưới để mở biểu mẫu đăng ký.'}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <a
                      href={mappedEvent.registrationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 text-xs font-bold uppercase tracking-wider rounded-[8px] shadow-sm transition-colors"
                    >
                      <span>
                        {isEn ? 'Open Registration Portal' : 'Mở cổng đăng ký'}
                      </span>
                      <ExternalLink size={14} />
                    </a>
                    <Link
                      href={detailHref}
                      className="inline-flex items-center justify-center gap-2 bg-white border border-slate-200 hover:border-slate-400 text-slate-700 px-6 py-3 text-xs font-bold uppercase tracking-wider rounded-[8px] transition-colors"
                    >
                      {isEn ? 'View Event Details' : 'Xem chi tiết sự kiện'}
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {isEn
                      ? 'Online registration for this event is currently closed. You can review the event details or contact CIC specialists for related solutions and upcoming sessions.'
                      : 'Cổng đăng ký trực tuyến cho sự kiện này hiện đã đóng. Anh/chị có thể xem lại thông tin sự kiện hoặc liên hệ đội ngũ CIC để được tư vấn giải pháp và cập nhật các chương trình sắp tới.'}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <Link
                      href={detailHref}
                      className="inline-flex items-center justify-center gap-2 bg-white border border-slate-200 hover:border-slate-400 text-slate-700 px-6 py-3 text-xs font-bold uppercase tracking-wider rounded-[8px] transition-colors"
                    >
                      <ArrowLeft size={14} />
                      <span>
                        {isEn ? 'Back to Event Details' : 'Quay lại chi tiết sự kiện'}
                      </span>
                    </Link>
                    <Link
                      href={consultationHref}
                      className="inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 text-xs font-bold uppercase tracking-wider rounded-[8px] shadow-sm transition-colors"
                    >
                      <MessageSquare size={14} />
                      <span>
                        {isEn ? 'Request Consultation' : 'Liên hệ tư vấn'}
                      </span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
