'use client';

import React from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  MapPin,
} from 'lucide-react';
import type { EventItem } from '@/shared/types';
import type { NewsRelatedProject } from '../../types';
import { useI18n } from '@/shared/i18n';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { decodeHtmlEntities } from '@/shared/lib/content';
import { buildPublicDetailHref } from '@/web/utils/publicLinks';

interface NewsRelatedContentProps {
  relatedProjects: NewsRelatedProject[];
  relatedEvents: EventItem[];
  onNavigateToProject?: (projectId: string) => void;
  onNavigateToEvent?: (eventId: string) => void;
}

export function NewsRelatedContent({
  relatedProjects,
  relatedEvents,
  onNavigateToProject: _onNavigateToProject,
  onNavigateToEvent: _onNavigateToEvent,
}: NewsRelatedContentProps) {
  const { locale } = useI18n();

  if (relatedProjects.length === 0 && relatedEvents.length === 0) return null;

  return (
    <section className="bg-transparent border-0 p-0 shadow-none space-y-8">
      {/* 1. Related Projects Section (3-column compact cards matching robot-web) */}
      {relatedProjects.length > 0 && (
        <div className="space-y-4">
          <Reveal variant="up" distance="sm">
            <h3 className="text-lg sm:text-xl font-bold uppercase tracking-tight text-slate-900 flex items-center gap-2.5">
              <span className="w-1 h-5 rounded-full bg-orange-600 shrink-0" />
              <span>{locale === 'en' ? 'Related Projects' : 'Dự án liên quan'}</span>
            </h3>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {relatedProjects.map((proj, idx) => (
              <RevealItem
                key={proj.id}
                index={idx}
                columns={3}
                step={0.1}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                className="flex"
              >
                <Link
                  href={buildPublicDetailHref(locale, 'projects', proj.id)}
                  className="w-full bg-white border border-slate-200 hover:border-orange-500 rounded-[10px] overflow-hidden flex flex-col shadow-xs hover:shadow-sm transition-all cursor-pointer group"
                >
                  <div className="w-full h-36 relative overflow-hidden bg-slate-100">
                    {proj.img?.trim() ? (
                      <img
                        src={proj.img.trim()}
                        alt={decodeHtmlEntities(proj.name)}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : null}
                  </div>
                  <div className="p-3.5 flex flex-col flex-1 space-y-2">
                    <span className="text-xs text-slate-500 line-clamp-1 block truncate">
                      {decodeHtmlEntities(proj.sector || proj.customer) || (locale === 'en' ? 'Featured Project' : 'Dự án tiêu biểu')}
                    </span>
                    <h4 className="text-base font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                      {decodeHtmlEntities(proj.name)}
                    </h4>
                    <div className="mt-auto pt-2.5 border-t border-slate-100 flex items-center text-[13px] font-bold text-orange-600 gap-1">
                      <span>{locale === 'en' ? 'Read more' : 'Đọc tiếp'}</span>
                      <ChevronRight size={14} />
                    </div>
                  </div>
                </Link>
              </RevealItem>
            ))}
          </div>
        </div>
      )}

      {/* 2. Related Events Section (3-column compact cards matching robot-web) */}
      {relatedEvents.length > 0 && (
        <div className="space-y-4">
          <Reveal variant="up" distance="sm">
            <h3 className="text-lg sm:text-xl font-bold uppercase tracking-tight text-slate-900 flex items-center gap-2.5">
              <span className="w-1 h-5 rounded-full bg-orange-600 shrink-0" />
              <span>{locale === 'en' ? 'Related Events' : 'Sự kiện liên quan'}</span>
            </h3>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {relatedEvents.map((evt, idx) => (
              <RevealItem
                key={evt.id}
                index={idx}
                columns={3}
                step={0.1}
                variant="up"
                distance="sm"
                duration={MOTION_DURATION.card}
                className="flex"
              >
                <Link
                  href={buildPublicDetailHref(locale, 'events', evt.slug || evt.id)}
                  className="w-full bg-white border border-slate-200 hover:border-orange-500 rounded-[10px] overflow-hidden flex flex-col shadow-xs hover:shadow-sm transition-all cursor-pointer group"
                >
                  <div className="w-full h-36 relative overflow-hidden bg-slate-900">
                    {evt.img?.trim() ? (
                      <img
                        src={evt.img.trim()}
                        alt={decodeHtmlEntities(evt.title)}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center text-orange-500 font-black text-base">
                        CIC
                      </div>
                    )}
                  </div>
                  <div className="p-3.5 flex flex-col flex-1 space-y-2">
                    <span className="text-xs text-slate-500 line-clamp-1 flex items-center gap-1">
                      <MapPin size={12} className="text-orange-600 shrink-0" />
                      <span className="truncate">{decodeHtmlEntities(evt.location)}</span>
                    </span>
                    <h4 className="text-base font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-snug">
                      {decodeHtmlEntities(evt.title)}
                    </h4>
                    <div className="mt-auto pt-2.5 border-t border-slate-100 flex items-center text-[13px] font-bold text-orange-600 gap-1">
                      <span>{locale === 'en' ? 'Read more' : 'Đọc tiếp'}</span>
                      <ChevronRight size={14} />
                    </div>
                  </div>
                </Link>
              </RevealItem>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
