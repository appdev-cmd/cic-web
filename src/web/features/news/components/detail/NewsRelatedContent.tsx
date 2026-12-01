'use client';

import React from 'react';
import {
  Building2,
  Calendar,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import type { EventItem } from '@/shared/types';
import type { NewsRelatedProject } from '../../types';
import { useI18n } from '@/shared/i18n';
import { decodeHtmlEntities } from '@/shared/lib/content';

interface NewsRelatedContentProps {
  relatedProjects: NewsRelatedProject[];
  relatedEvents: EventItem[];
  onNavigateToProject?: (projectId: string) => void;
  onNavigateToEvent?: (eventId: string) => void;
}

export function NewsRelatedContent({
  relatedProjects,
  relatedEvents,
  onNavigateToProject,
  onNavigateToEvent,
}: NewsRelatedContentProps) {
  const { locale } = useI18n();

  if (relatedProjects.length === 0 && relatedEvents.length === 0) return null;

  return (
    <section className="bg-transparent border-0 p-0 shadow-none space-y-8">
      {/* 1. Related Projects Section (Card lớn, ảnh sắc nét, chữ to rõ) */}
      {relatedProjects.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-950 flex items-center gap-2">
            <Building2 size={20} className="text-orange-600" />
            <span>{locale === 'en' ? 'Related Projects' : 'Dự án liên quan'}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {relatedProjects.map((proj) => (
              <div
                key={proj.id}
                onClick={() => onNavigateToProject?.(proj.id)}
                className="bg-white border border-slate-200/90 hover:border-orange-500/70 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer group hover:-translate-y-0.5 duration-200 flex flex-col justify-between"
              >
                <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                  <img
                    src={proj.img || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80'}
                    alt={decodeHtmlEntities(proj.name)}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <span className="inline-block text-xs font-bold px-2.5 py-0.5 bg-orange-50 text-orange-600 rounded-md">
                      {decodeHtmlEntities(proj.sector) || (locale === 'en' ? 'Featured Project' : 'Dự án tiêu biểu')}
                    </span>
                    <h4 className="text-base font-bold text-slate-950 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                      {decodeHtmlEntities(proj.name)}
                    </h4>
                    {proj.customer && (
                      <p className="text-sm text-slate-500 line-clamp-1">
                        {decodeHtmlEntities(proj.customer)}
                      </p>
                    )}
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center text-sm font-bold text-orange-600 group-hover:translate-x-1 transition-transform">
                    <span>{locale === 'en' ? 'View Project Details' : 'Xem chi tiết dự án'}</span>
                    <ChevronRight size={15} className="ml-0.5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Related Events Section (Card lớn, ảnh sắc nét + badge ngày, chữ to rõ) */}
      {relatedEvents.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-950 flex items-center gap-2">
            <Calendar size={20} className="text-orange-600" />
            <span>{locale === 'en' ? 'Related Events' : 'Sự kiện liên quan'}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {relatedEvents.map((evt) => (
              <div
                key={evt.id}
                onClick={() => onNavigateToEvent?.(evt.slug || String(evt.id))}
                className="bg-white border border-slate-200/90 hover:border-orange-500/70 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer group hover:-translate-y-0.5 duration-200 flex flex-col justify-between"
              >
                <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                  {evt.img?.trim() ? (
                    <img
                      src={evt.img.trim()}
                      alt={decodeHtmlEntities(evt.title)}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center text-orange-500 font-black text-lg">
                      CIC
                    </div>
                  )}
                  <div className="absolute top-3 left-3 px-3 py-1.5 bg-orange-600 text-white rounded-lg text-center shadow-md">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider leading-none">
                      {evt.date.split('/')[1] ? (locale === 'en' ? `M${evt.date.split('/')[1]}` : `Thg ${evt.date.split('/')[1]}`) : (locale === 'en' ? 'Event' : 'Sự kiện')}
                    </span>
                    <span className="block text-base font-black leading-tight mt-0.5">
                      {evt.date.split('/')[0]}
                    </span>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <h4 className="text-base font-bold text-slate-950 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                      {decodeHtmlEntities(evt.title)}
                    </h4>
                    <p className="text-sm text-slate-500 flex items-center gap-1.5">
                      <MapPin size={14} className="text-orange-600 shrink-0" />
                      <span className="line-clamp-1">{decodeHtmlEntities(evt.location)}</span>
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center text-sm font-bold text-orange-600 group-hover:translate-x-1 transition-transform">
                    <span>{locale === 'en' ? 'View Event Details' : 'Xem chi tiết sự kiện'}</span>
                    <ChevronRight size={15} className="ml-0.5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
