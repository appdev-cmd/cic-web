'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, Play } from 'lucide-react';
import { typeH2, typeProse } from '@shared/components/Typography';
import type { HomeIntroModel } from '@shared/page-content/models';
import { sanitizeHtmlContent, sanitizeHref, sanitizeInlineTextHtml } from '@/shared/lib/sanitize';
import { useI18n } from '@/shared/i18n';
import { buildLocalizedStaticHref } from '@/web/utils/publicLinks';

function formatIntroHeadingHtml(rawTitle?: string): string {
  if (!rawTitle) {
    return 'Hơn 35 năm <span class="text-orange-600">đồng hành</span><br class="hidden md:block" /> cùng kỹ thuật Việt Nam';
  }
  if (/<[a-z][\s\S]*>/i.test(rawTitle)) {
    return sanitizeHtmlContent(rawTitle);
  }
  for (const kw of ['đồng hành', 'Partnering', 'partnering']) {
    if (rawTitle.includes(kw)) {
      const [before, ...rest] = rawTitle.split(kw);
      const after = rest.join(kw);
      const beforeHtml = before?.trim() ? `${sanitizeInlineTextHtml(before)} ` : '';
      const afterHtml = after.trim() ? ` ${sanitizeInlineTextHtml(after)}` : '';
      return `${beforeHtml}<span class="text-orange-600">${kw}</span>${afterHtml}`;
    }
  }
  return sanitizeInlineTextHtml(rawTitle);
}

const DEFAULT_YOUTUBE_ID = 'hdLFK_09-tU';

function resolveIntroVideo(rawUrl?: string): {
  youtubeId: string | null;
  embedSrc: string;
  thumbMax: string;
  thumbFallback: string;
} {
  const trimmed = (rawUrl || '').trim();
  const buildYouTube = (id: string, startSec?: string | null) => {
    const startParam = startSec && /^\d+$/.test(startSec) ? `start=${startSec}&` : '';
    return {
      youtubeId: id,
      embedSrc: `https://www.youtube.com/embed/${id}?${startParam}autoplay=1`,
      thumbMax: `https://img.youtube.com/vi/${id}/maxresdefault.jpg`,
      thumbFallback: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
    };
  };

  if (!trimmed) {
    return buildYouTube(DEFAULT_YOUTUBE_ID, '448');
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const start = parsed.searchParams.get('start') || parsed.searchParams.get('t')?.replace(/s$/i, '');

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) return buildYouTube(id, start);
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) return buildYouTube(vParam, start);
      const segments = parsed.pathname.split('/').filter(Boolean);
      if ((segments[0] === 'embed' || segments[0] === 'shorts') && segments[1] && /^[a-zA-Z0-9_-]{6,20}$/.test(segments[1])) {
        return buildYouTube(segments[1], start);
      }
    }

    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return {
        youtubeId: null,
        embedSrc: trimmed,
        thumbMax: '',
        thumbFallback: '',
      };
    }
  } catch {
    // Fall back to default CIC YouTube video below
  }

  return buildYouTube(DEFAULT_YOUTUBE_ID, '448');
}

export interface HomeIntroSectionProps {
  introData?: HomeIntroModel;
  editMode?: boolean;
  setCurrentView: (view: any) => void;
  setActiveLink: (link: any) => void;
  setAboutSubTab: (tab: any) => void;
}

export const HomeIntroSection: React.FC<HomeIntroSectionProps> = ({
  introData,
  editMode = false,
  setCurrentView,
  setActiveLink,
  setAboutSubTab,
}) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  return (
    <section data-page-builder-section-key="home.intro" id="about" className="py-10 sm:py-12 bg-white/40 relative overflow-hidden z-10 border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
          >
            <h2
              data-page-builder-config-path={JSON.stringify(['title'])}
              className={`${typeH2} text-[#0b1b36] mb-4 sm:mb-5 normal-case`}
              dangerouslySetInnerHTML={{ __html: formatIntroHeadingHtml(introData?.title) }}
            />
            <div className={`${typeProse} space-y-4 text-slate-600 mb-10 text-justify`}>
              {(introData?.paragraphs && introData.paragraphs.length > 0
                ? introData.paragraphs
                : [
                    'Thành lập từ năm 1990 trực thuộc Bộ Xây dựng, Công ty Cổ phần Công nghệ và Tư vấn CIC tự hào là đơn vị tiên phong trong lĩnh vực chuyển giao công nghệ phần mềm và tư vấn kỹ thuật tại Việt Nam.',
                    'Suốt hơn 35 năm, chúng tôi luôn đi đầu ứng dụng ICT, mang đến dịch vụ tư vấn chuyên sâu cho hàng nghìn doanh nghiệp, đối tác trong nước và quốc tế.',
                  ]
              ).map((p, idx) => (
                <p
                  key={idx}
                  data-page-builder-config-path={JSON.stringify(['paragraphs', idx])}
                  dangerouslySetInnerHTML={{ __html: sanitizeInlineTextHtml(p || '') }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              {(() => {
                const defaultAboutHref = buildLocalizedStaticHref(locale, '/gioi-thieu', '/en/about');
                const resolvedPrimaryHref = introData?.primaryCtaUrl
                  ? sanitizeHref(introData.primaryCtaUrl, defaultAboutHref)
                  : defaultAboutHref;
                const isExternalPrimary = /^https?:\/\//i.test(resolvedPrimaryHref) || Boolean(introData?.primaryCtaNewTab);
                const primaryClassName =
                  'px-4 py-2 sm:px-5 sm:py-2.5 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-bold uppercase tracking-wider text-xs transition-all active:scale-95 shadow-sm shadow-orange-600/20 border-2 border-orange-600 btn-modern-interaction flex items-center gap-2 cursor-pointer';
                const primaryContent = (
                  <>
                    <span>{introData?.primaryCtaLabel || (isEn ? 'Explore CIC Journey' : 'Khám phá hành trình CIC')}</span>{' '}
                    <ArrowRight size={15} />
                  </>
                );

                return isExternalPrimary ? (
                  <a
                    href={resolvedPrimaryHref}
                    target={introData?.primaryCtaNewTab ? '_blank' : undefined}
                    rel={introData?.primaryCtaNewTab ? 'noopener noreferrer' : undefined}
                    data-page-builder-cta-key={JSON.stringify(['primaryCtaId'])}
                    onClick={(e) => {
                      if (editMode) e.preventDefault();
                    }}
                    className={primaryClassName}
                  >
                    {primaryContent}
                  </a>
                ) : (
                  <Link
                    href={resolvedPrimaryHref}
                    data-page-builder-cta-key={JSON.stringify(['primaryCtaId'])}
                    onClick={(e) => {
                      if (editMode) e.preventDefault();
                    }}
                    className={primaryClassName}
                  >
                    {primaryContent}
                  </Link>
                );
              })()}
              <a 
                href={
                  introData?.profilePdfUrl && introData.profilePdfUrl.trim() && introData.profilePdfUrl.trim() !== '/cic_profile.pdf'
                    ? introData.profilePdfUrl.trim()
                    : "https://www.cic.com.vn/flipbooks/index.html?pdf=CICProfile2024Final.pdf"
                }
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 sm:px-5 sm:py-2.5 bg-white text-slate-900 rounded-lg font-bold uppercase tracking-wider text-xs transition-all active:scale-95 shadow-sm border border-slate-200 hover:bg-slate-100 hover:border-slate-300 btn-modern-interaction flex items-center gap-2 cursor-pointer"
              >
                {isEn ? "Company Profile" : "Hồ sơ năng lực"} <ArrowUpRight size={15} />
              </a>
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8, delay: 0.2 }}
            data-page-builder-video-path={JSON.stringify(['videoUrl'])}
            className="relative rounded-xl sm:rounded-2xl overflow-hidden shadow-xl border border-slate-200/90 aspect-video bg-slate-900"
          >
            {(() => {
              const video = resolveIntroVideo(introData?.videoUrl);
              if (!isVideoPlaying && video.youtubeId) {
                return (
                  <div
                    className="group relative w-full h-full cursor-pointer"
                    onClick={() => setIsVideoPlaying(true)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setIsVideoPlaying(true); } }}
                    role="button"
                    tabIndex={0}
                    aria-label={isEn ? "Play CIC introduction video" : "Phát video giới thiệu CIC"}
                  >
                    <img
                      src={video.thumbMax}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = video.thumbFallback;
                      }}
                      alt={isEn ? "CIC introduction video" : "Video giới thiệu CIC"}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover scale-[1.18] group-hover:scale-[1.25] transition-transform duration-500 ease-out origin-center"
                    />
                    <div className="absolute inset-0 bg-transparent group-hover:bg-slate-950/15 transition-all flex items-center justify-center">
                      <div className="relative">
                        <div className="relative w-14 h-14 md:w-16 md:h-16 bg-orange-600 text-white rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-all duration-300">
                          <Play size={22} fill="white" className="ml-0.5" />
                        </div>
                        <div className="absolute inset-0 w-14 h-14 md:w-16 md:h-16 bg-orange-600 rounded-[8px] animate-ping opacity-20"></div>
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <iframe
                  className="w-full h-full"
                  src={video.embedSrc}
                  title={isEn ? "CIC introduction video" : "Video giới thiệu CIC"}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              );
            })()}
          </motion.div>
        </div>
      </div>
    </section>
  );
};
