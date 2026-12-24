'use client';

import type {
  ProjectsShowcaseBlock,
  ServiceThemeAccent,
} from '@/features/services/domain/serviceLandingContract';
import { LinkedImageFrame } from '@/shared/components/media/LinkedImageFrame';
import { typeH2, typeH3, typeLabel } from '@/shared/components/Typography';
import { MOTION_DURATION, Reveal, RevealItem } from '@shared/motion';
import { getServiceSurfaceClasses, SERVICE_THEME_PALETTES } from '../themeTokens';

interface ProjectsShowcaseBlockProps {
  block: ProjectsShowcaseBlock;
  accent: ServiceThemeAccent;
  onOpenLightbox?: (img: { url: string; caption?: string }) => void;
}

export function ProjectsShowcaseBlock({
  block,
  accent,
  onOpenLightbox,
}: ProjectsShowcaseBlockProps) {
  const p = SERVICE_THEME_PALETTES[accent];
  const surfaceClass = getServiceSurfaceClasses(block.surface, accent);
  const isDark = block.surface === 'dark';

  return (
    <section id={block.id} className={`py-14 md:py-18 scroll-mt-32 ${surfaceClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" distance="sm" className="mb-10 max-w-[920px]">
          {block.eyebrow && (
            <span className={`block ${typeLabel} mb-3 ${isDark ? p.darkAccentText : p.eyebrow}`}>
              {block.eyebrow}
            </span>
          )}
          {block.title && (
            <h2 className={`${typeH2} !normal-case ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {block.title}
            </h2>
          )}
          {block.description && (
            <p className={`mt-3 text-base leading-relaxed max-w-[68ch] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {block.description}
            </p>
          )}
        </Reveal>

        <div className="space-y-12">
          {(block.groups ?? []).map((group) => (
            <div
              key={group.id}
              className={`pt-9 border-t ${isDark ? 'border-white/15' : 'border-slate-200'}`}
            >
              <Reveal variant="up" distance="sm" className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-7">
                <h3 className={`${typeH3} max-w-[760px] ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {group.title}
                </h3>
                {group.badge && (
                  <span className={`self-start whitespace-nowrap px-3.5 py-1.5 rounded-[8px] text-xs font-bold ${p.accentSoftBg} ${p.accentText}`}>
                    {group.badge}
                  </span>
                )}
              </Reveal>

              {(group.featured?.length ?? 0) > 0 && (() => {
                const featCount = group.featured!.length;
                const featGridClass =
                  featCount === 1
                    ? 'grid-cols-1'
                    : featCount === 3
                    ? 'grid-cols-1 md:grid-cols-3'
                    : 'grid-cols-1 md:grid-cols-2';
                return (
                  <div className={`grid gap-6 mb-6 ${featGridClass}`}>
                    {group.featured!.map((proj, idx) => (
                      <RevealItem
                        as="article"
                        key={idx}
                        index={idx}
                        columns={featCount === 3 ? 3 : 2}
                        step={0.08}
                        variant="up"
                        distance="sm"
                        duration={MOTION_DURATION.card}
                        className={`rounded-[10px] overflow-hidden border border-slate-200 bg-white shadow-sm flex flex-col ${
                          featCount === 1 ? 'md:grid md:grid-cols-[1.1fr_1fr] items-center' : ''
                        }`}
                      >
                        {proj.image && (
                          <div className="p-4 pb-0 md:pb-4">
                            <LinkedImageFrame
                              alt={proj.imageCaption || proj.title}
                              href={proj.href}
                              onZoom={() =>
                                onOpenLightbox?.({
                                  url: proj.image!,
                                  caption: proj.imageCaption || proj.title,
                                })
                              }
                              className="rounded-[8px] bg-slate-100"
                              badgePosition="bottom-right"
                              badgeVariant="dark"
                            >
                              <img
                                src={proj.image}
                                alt={proj.imageCaption || proj.title}
                                referrerPolicy="no-referrer"
                                className={`w-full transition-transform duration-300 group-hover:scale-[1.02] ${
                                  block.imageFit === 'cover' ? 'object-cover' : 'object-contain bg-slate-50 p-1'
                                } ${
                                  featCount === 3 ? 'aspect-[16/10]' : 'h-[230px] sm:h-[260px]'
                                }`}
                              />
                            </LinkedImageFrame>
                          </div>
                        )}
                        <div className="p-5 sm:p-6 flex-1">
                          {proj.title && (
                            <h4 className="text-base font-bold text-slate-900 mb-2">
                              {proj.href ? (
                                <a href={proj.href} target="_blank" rel="noopener noreferrer" className={`hover:underline ${p.accentText}`}>
                                  {proj.title}
                                </a>
                              ) : (
                                proj.title
                              )}
                            </h4>
                          )}
                          <p className="text-sm text-slate-600 leading-relaxed">{proj.description}</p>
                        </div>
                      </RevealItem>
                    ))}
                  </div>
                );
              })()}

              {(group.records?.length ?? 0) > 0 && (() => {
                const recCount = group.records!.length;
                return (
                  <Reveal variant="up" distance="sm" delay={0.06}>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {group.records!.map((rec, idx) => {
                        const isLastOdd = recCount > 1 && recCount % 2 === 1 && idx === recCount - 1;
                        return (
                          <li
                            key={idx}
                            className={`rounded-[10px] border border-slate-200 bg-white/90 px-5 py-4 text-sm leading-relaxed ${
                              isLastOdd ? 'md:col-span-2' : ''
                            }`}
                          >
                            {rec.title && (
                              <strong className="block font-bold text-slate-900 mb-1">
                                {rec.href ? (
                                  <a href={rec.href} target="_blank" rel="noopener noreferrer" className={`underline underline-offset-2 ${p.accentText}`}>
                                    {rec.title}
                                  </a>
                                ) : (
                                  rec.title
                                )}
                              </strong>
                            )}
                            <span className="text-slate-600">{rec.description}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </Reveal>
                );
              })()}
            </div>
          ))}
        </div>

        {block.footerNote && (
          <p className={`mt-8 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {block.footerNote}
          </p>
        )}
      </div>
    </section>
  );
}
