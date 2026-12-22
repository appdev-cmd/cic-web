import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { CIC_EASE, MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { ArrowLeft, Calendar, Clock, MapPin, Download, ArrowRight, ExternalLink } from 'lucide-react';
import type { EventItem, EventRelatedNewsItem, Product } from '@shared/types';
import { cleanEventHtml, getStatusLabel } from '../eventUtils';
import { EventCountdownTimer } from '../shared/EventCountdownTimer';
import { useI18n } from '@/shared/i18n';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';
import { formatVietnamDateTimeParts } from '@/shared/lib/vietnam-time';
import { buildEventRegistrationHref, buildPublicDetailHref } from '@/web/utils/publicLinks';

interface EventDetailViewProps {
  event: EventItem;
  eventsData: EventItem[];
  productsData: Product[];
  relatedNews?: EventRelatedNewsItem[];
  timeLeft: { days: number; hours: number; minutes: number; seconds: number };
  useDirectRegistrationLink?: boolean;
  onBack: () => void;
  onSelectEvent: (event: EventItem) => void;
  onOpenRegistration: (event: EventItem) => void;
  onNavigateToProduct?: (productId: string) => void;
}

export const EventDetailView: React.FC<EventDetailViewProps> = ({
  event,
  eventsData,
  productsData,
  relatedNews,
  timeLeft,
  useDirectRegistrationLink = true,
  onBack,
  onSelectEvent,
  onOpenRegistration,
  onNavigateToProduct,
}) => {
  const { locale } = useI18n();
  const resolvedRelatedEvents = React.useMemo(() => {
    const others = eventsData.filter((e) => e.id !== event.id);
    if (event.relatedEventIds?.length) {
      const order = new Map(event.relatedEventIds.map((id, idx) => [String(id), idx]));
      const picked = others
        .filter((e) => order.has(String(e.id)))
        .sort((a, b) => (order.get(String(a.id)) ?? 999) - (order.get(String(b.id)) ?? 999));
      if (picked.length > 0) return picked.slice(0, 4);
    }
    return others.slice(0, 4);
  }, [eventsData, event.id, event.relatedEventIds]);

  const resolvedRelatedProducts = React.useMemo(() => {
    if (event.relatedProductIds !== undefined) {
      if (!event.relatedProductIds.length) return [];
      const order = new Map(event.relatedProductIds.map((id, idx) => [String(id), idx]));
      return productsData
        .filter((p) => order.has(String(p.id)))
        .sort((a, b) => (order.get(String(a.id)) ?? 999) - (order.get(String(b.id)) ?? 999))
        .slice(0, 4);
    }
    return productsData.slice(0, 4);
  }, [productsData, event.relatedProductIds]);

  const resolvedRelatedNews = React.useMemo(
    () => (relatedNews ?? []).slice(0, 4),
    [relatedNews]
  );
  const startParts = formatVietnamDateTimeParts(event.startDate);
  const endParts = event.endDate ? formatVietnamDateTimeParts(event.endDate) : null;
  const formattedTimeRange = startParts
    ? endParts && endParts.date === startParts.date && endParts.time !== startParts.time
      ? `${startParts.time} – ${endParts.time}`
      : startParts.time
    : '08:30';

  return (
    <motion.div
      key="detail-view"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: MOTION_DURATION.fast, ease: CIC_EASE }}
      className="space-y-6"
    >
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-700 hover:text-orange-600 transition-colors cursor-pointer"
      >
        <ArrowLeft size={16} /> {locale === 'en' ? 'Back to events list' : 'Quay lại danh sách sự kiện'}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-stretch">
        {/* MAIN CONTENT COLUMN - SINGLE UNIFIED CONTAINER (matching robot-web) */}
        <div className="min-w-0">
          <Reveal
            trigger="mount"
            variant="up"
            distance="sm"
            delay={0.06}
            className="bg-white border border-slate-200 shadow-sm rounded-[12px] overflow-hidden"
          >
            {/* Title + Time/Location/Status Strip + Countdown */}
            <div className="p-6 sm:p-8 space-y-6">
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-950 leading-tight tracking-tight">
                {event.title}
              </h1>

              {event.eventType && (
                <p className="border-l-2 border-orange-500 pl-3.5 text-sm sm:text-base text-slate-700 leading-relaxed">
                  <span className="font-bold text-slate-900 mr-1.5">
                    {locale === 'en' ? 'Topic:' : 'Chủ đề:'}
                  </span>
                  <span className="font-medium">{event.eventType}</span>
                </p>
              )}

              {/* Meta 3-column strip matching robot-web */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-b border-slate-100 py-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-white border border-slate-200 flex items-center justify-center shrink-0 rounded-md text-slate-700 shadow-2xs">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                      {locale === 'en' ? 'Date & Time' : 'Thời gian'}
                    </span>
                    <span className="font-bold text-slate-800 text-sm leading-snug block">
                      {event.date}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {locale === 'en' ? 'Starts:' : 'Bắt đầu:'} {formattedTimeRange} (GMT+7)
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-white border border-slate-200 flex items-center justify-center shrink-0 rounded-md text-slate-700 shadow-2xs">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                      {locale === 'en' ? 'Venue Location' : 'Địa điểm tổ chức'}
                    </span>
                    <span className="font-bold text-slate-800 text-sm leading-snug block">
                      {event.location}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-white border border-slate-200 flex items-center justify-center shrink-0 rounded-md text-slate-700 shadow-2xs">
                    <Clock size={18} />
                  </div>
                  <div>
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                      {locale === 'en' ? 'Event Status' : 'Trạng thái sự kiện'}
                    </span>
                    <span className="font-bold text-slate-800 text-sm leading-snug block">
                      {getStatusLabel(event.status, locale)}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {event.status === 'upcoming'
                        ? locale === 'en'
                          ? `${timeLeft.days} days left • ${event.isOpenRegistration ? 'Open for registration' : 'Registration closed'}`
                          : `Còn ${timeLeft.days} ngày • ${event.isOpenRegistration ? 'Mở đăng ký' : 'Đóng đăng ký'}`
                        : event.isOpenRegistration
                          ? locale === 'en'
                            ? 'Registration open'
                            : 'Đang mở đăng ký'
                          : locale === 'en'
                            ? 'Registration closed'
                            : 'Đã kết thúc đăng ký'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Countdown widget if upcoming or ongoing */}
              {(event.status === 'upcoming' || event.status === 'ongoing') && (
                <EventCountdownTimer
                  days={timeLeft.days}
                  hours={timeLeft.hours}
                  minutes={timeLeft.minutes}
                  seconds={timeLeft.seconds}
                  variant="detail"
                />
              )}
            </div>

            {/* LONG FORM DESCRIPTION / RICH ARTICLE CONTENT */}
            <div className="px-6 sm:px-8 pb-8 space-y-5 select-text">
              {/<[a-z][\s\S]*>/i.test(event.longDesc) ? (
                <RichTextContent
                  className="event-rich-content text-slate-800 leading-relaxed font-normal select-text"
                  html={cleanEventHtml(event.longDesc)}
                  workspace={locale === 'en' ? 'en' : 'vi'}
                />
              ) : (
                <>
                  <h2 className="text-xl font-black tracking-tight text-slate-950 select-text">
                    {locale === 'en' ? 'Event Overview' : 'Giới thiệu chương trình'}
                  </h2>
                  <div className="text-slate-600 text-sm leading-relaxed font-medium space-y-4 whitespace-pre-line select-text text-justify">
                    {event.longDesc || event.shortDesc}
                  </div>
                </>
              )}
            </div>
          </Reveal>
        </div>

        {/* FLOATING ACTION SIDEBAR */}
        <div className="min-w-0 space-y-8">
          {/* QUICK CTA BOX */}
          <div className="bg-white border border-slate-950 p-6 shadow-sm lg:sticky lg:top-24 rounded-[10px]">
            <Reveal trigger="mount" variant="fade" delay={0.14} className="space-y-6">
              <div className="text-center pb-4 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                {locale === 'en' ? 'Event Registration' : 'Đăng ký tham dự'}
              </span>
              <h3 className="text-base font-bold text-slate-950 uppercase">
                {locale === 'en' ? 'Reserve your seat' : 'Giữ chỗ sự kiện'}
              </h3>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 p-4 border border-slate-200 rounded-[8px]">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {locale === 'en' ? 'Status' : 'Trạng thái'}
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 ${
                      event.isOpenRegistration ? 'bg-emerald-500' : 'bg-slate-400 animate-none'
                    } rounded-full animate-pulse`}
                  ></span>
                  <span className="text-xs font-bold uppercase text-slate-700">
                    {event.isOpenRegistration
                      ? (locale === 'en' ? 'Online registration open' : 'Đang mở đăng ký trực tuyến')
                      : (locale === 'en' ? 'Online registration closed' : 'Đã dừng đăng ký trực tuyến')}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs font-bold text-slate-600">
                <div className="flex justify-between">
                  <span>{locale === 'en' ? 'Fee:' : 'Chi phí:'}</span>
                  <span className="text-orange-600 font-extrabold">{locale === 'en' ? 'FREE' : 'MIỄN PHÍ'}</span>
                </div>
                <div className="flex justify-between">
                  <span>{locale === 'en' ? 'Format:' : 'Hình thức:'}</span>
                  <span className="text-slate-800">{locale === 'en' ? 'In-person / Hybrid' : 'Trực tiếp / Hybrid'}</span>
                </div>
              </div>

              {event.isOpenRegistration ? (
                event.registrationUrl ? (
                  <a
                    href={event.registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3.5 text-xs font-bold uppercase tracking-wider text-center transition-all flex items-center justify-center gap-2 shadow-sm rounded-[8px] cursor-pointer"
                  >
                    {locale === 'en' ? 'Register Now' : 'Đăng ký ngay'} <ExternalLink size={14} />
                  </a>
                ) : useDirectRegistrationLink ? (
                  <Link
                    href={buildEventRegistrationHref(locale, event.slug || event.id)}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3.5 text-xs font-bold uppercase tracking-wider text-center transition-all flex items-center justify-center gap-2 shadow-sm rounded-[8px] cursor-pointer"
                  >
                    {locale === 'en' ? 'Register Now' : 'Đăng ký ngay tại đây'} <ArrowRight size={14} />
                  </Link>
                ) : (
                  <button
                    onClick={() => onOpenRegistration(event)}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3.5 text-xs font-bold uppercase tracking-wider text-center transition-all flex items-center justify-center gap-2 shadow-sm rounded-[8px] cursor-pointer"
                  >
                    {locale === 'en' ? 'Register Now' : 'Đăng ký ngay tại đây'} <ArrowRight size={14} />
                  </button>
                )
              ) : (
                <button
                  disabled
                  className="w-full bg-slate-200 text-slate-400 py-3.5 text-xs font-bold uppercase tracking-wider text-center cursor-not-allowed rounded-[8px]"
                >
                  {locale === 'en' ? 'Registration Closed' : 'Đã đóng đăng ký'}
                </button>
              )}
            </div>

            {/* DOCUMENT DOWNLOADS */}
            {event.documents && event.documents.length > 0 && (
              <div className="pt-6 border-t border-slate-100 space-y-3.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  {locale === 'en' ? 'Attached Documents' : 'Tài liệu đính kèm'}
                </span>
                <div className="space-y-2">
                  {event.documents.map((doc, idx) => (
                    <a
                      key={idx}
                      href={doc.url && doc.url !== '#' ? doc.url : undefined}
                      download={doc.name}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 hover:border-orange-600 text-xs font-bold text-slate-700 hover:text-orange-600 transition-all rounded-[8px]"
                    >
                      <span className="truncate max-w-[200px]">{doc.name}</span>
                      <span className="text-[9px] text-slate-400 shrink-0 flex items-center gap-1">
                        {doc.size} <Download size={12} />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* NAVIGATE BUTTON */}
            <button
              onClick={onBack}
              className="w-full text-center border border-slate-200 hover:border-slate-950 text-xs font-black uppercase tracking-widest text-slate-600 hover:text-slate-950 py-2.5 transition-all rounded-[8px] cursor-pointer"
            >
              {locale === 'en' ? 'Back to list' : 'Quay về danh sách'}
            </button>
            </Reveal>
          </div>
        </div>

        {/* RELATED EVENTS, PRODUCTS & NEWS CONTAINER */}
        {(resolvedRelatedEvents.length > 0 || resolvedRelatedProducts.length > 0 || resolvedRelatedNews.length > 0) && (
          <div className="lg:col-span-2 mt-2 pt-6 border-t border-slate-200 space-y-8">
            {/* SỰ KIỆN LIÊN QUAN */}
            {resolvedRelatedEvents.length > 0 && (
              <div className="space-y-4 sm:space-y-5">
                <Reveal variant="up" distance="sm">
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 uppercase tracking-tight">
                    {locale === 'en' ? 'Related Events' : 'Sự kiện liên quan'}
                  </h3>
                </Reveal>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                  {resolvedRelatedEvents.map((item, idx) => (
                      <RevealItem
                        key={item.id}
                        index={idx}
                        columns={4}
                        step={0.08}
                        maxDelay={0.28}
                        variant="up"
                        distance="sm"
                        duration={MOTION_DURATION.card}
                        onClick={() => onSelectEvent(item)}
                        className="bg-white hover:bg-white rounded-xl border border-slate-200/80 p-3.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.06)] hover:-translate-y-1 transition-all duration-300 cursor-pointer group flex flex-col gap-3"
                      >
                        <div className="aspect-[16/9] bg-slate-100 overflow-hidden rounded-lg flex items-center justify-center">
                          {item.img?.trim() ? (
                            <img
                              src={item.img.trim()}
                              alt={item.title}
                              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                            />
                          ) : null}
                        </div>
                        <div className="px-1 flex-1 flex flex-col gap-2">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                            <span className="text-orange-600 font-bold">{item.date}</span>
                            <span className="truncate max-w-[130px] text-slate-500">
                              {item.location.split(',')[0]}
                            </span>
                          </div>
                          <h4 className="text-base font-bold text-slate-900 group-hover:text-orange-600 transition-colors leading-snug line-clamp-2">
                            {item.title}
                          </h4>
                          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                            {item.shortDesc}
                          </p>
                          <div className="mt-auto pt-2 flex items-center text-[13px] font-bold text-orange-600 group-hover:translate-x-1 transition-transform">
                            <span>{locale === 'en' ? 'View details' : 'Xem chi tiết'}</span>
                            <span className="ml-1">→</span>
                          </div>
                        </div>
                      </RevealItem>
                    ))}
                </div>
              </div>
            )}

            {/* SẢN PHẨM LIÊN QUAN (Card lớn, ảnh sắc nét, thoáng đẹp) */}
            {resolvedRelatedProducts.length > 0 && (
              <div className="space-y-4 sm:space-y-5">
                <Reveal variant="up" distance="sm">
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 uppercase tracking-tight">
                    {locale === 'en' ? 'Related Products' : 'Sản phẩm liên quan'}
                  </h3>
                </Reveal>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                  {resolvedRelatedProducts.map((prod, idx) => (
                    <RevealItem
                      key={prod.id}
                      index={idx}
                      columns={4}
                      step={0.08}
                      maxDelay={0.28}
                      variant="up"
                      distance="sm"
                      duration={MOTION_DURATION.card}
                      onClick={() => {
                        if (onNavigateToProduct) onNavigateToProduct(String(prod.id));
                      }}
                      className="bg-white border border-slate-200/80 hover:border-orange-500/60 shadow-xs hover:shadow-[0_12px_30px_rgba(0,0,0,0.06)] hover:-translate-y-1 transition-all duration-300 rounded-xl overflow-hidden group flex flex-col justify-between cursor-pointer"
                    >
                      <div className="aspect-[16/10] bg-slate-50/80 border-b border-slate-100 p-4 flex items-center justify-center overflow-hidden">
                        {(prod.img || prod.icon)?.trim() ? (
                          <img
                            src={(prod.img || prod.icon)!.trim()}
                            alt={prod.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">CIC</span>
                        )}
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <h4 className="text-base font-bold text-slate-900 leading-snug group-hover:text-orange-600 transition-colors line-clamp-2">
                            {prod.name}
                          </h4>
                          {(prod.desc || (prod as { description?: string }).description) ? (
                            <p className="text-sm text-slate-600 font-normal leading-relaxed line-clamp-2">
                              {prod.desc || (prod as { description?: string }).description}
                            </p>
                          ) : null}
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold text-orange-600 truncate">
                            {prod.price || (locale === 'en' ? 'Contact for Quote' : 'Liên hệ báo giá')}
                          </span>
                          <span className="text-[13px] font-bold text-slate-600 group-hover:text-orange-600 group-hover:translate-x-0.5 transition-all shrink-0">
                            {locale === 'en' ? 'Details →' : 'Chi tiết →'}
                          </span>
                        </div>
                      </div>
                    </RevealItem>
                  ))}
                </div>
              </div>
            )}

            {/* TIN TỨC LIÊN QUAN */}
            {resolvedRelatedNews.length > 0 && (
              <div className="space-y-4 sm:space-y-5">
                <Reveal variant="up" distance="sm">
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 uppercase tracking-tight">
                    {locale === 'en' ? 'Related News' : 'Tin tức liên quan'}
                  </h3>
                </Reveal>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                  {resolvedRelatedNews.map((item) => {
                    const formattedDate = formatVietnamDateTimeParts(item.date)?.date || item.date;
                    return (
                      <Link
                        key={item.id}
                        href={buildPublicDetailHref(locale, 'news', item.slug || item.id)}
                        className="bg-white hover:bg-white rounded-xl border border-slate-200/80 p-3.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.06)] hover:-translate-y-1 transition-all duration-300 group flex flex-col gap-3"
                      >
                        <div className="aspect-[16/9] bg-slate-100 overflow-hidden rounded-lg flex items-center justify-center">
                          {item.image?.trim() ? (
                            <img
                              src={item.image.trim()}
                              alt={item.title}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                            />
                          ) : (
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">CIC</span>
                          )}
                        </div>
                        <div className="px-1 flex-1 flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                            <span className="text-orange-600 font-bold">{formattedDate}</span>
                            {item.categoryName ? (
                              <span className="truncate max-w-[140px] text-slate-500">
                                {item.categoryName}
                              </span>
                            ) : null}
                          </div>
                          <h4 className="text-base font-bold text-slate-900 group-hover:text-orange-600 transition-colors leading-snug line-clamp-2">
                            {item.title}
                          </h4>
                          {item.summary ? (
                            <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                              {item.summary}
                            </p>
                          ) : null}
                          <div className="mt-auto pt-2 flex items-center text-[13px] font-bold text-orange-600 group-hover:translate-x-1 transition-transform">
                            <span>{locale === 'en' ? 'Read more' : 'Đọc thêm'}</span>
                            <span className="ml-1">→</span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};
