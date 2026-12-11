'use client';

import { ArrowDownRight, ChevronRight } from 'lucide-react';
import { Reveal } from '@shared/motion';

interface ServiceHeroSectionProps {
  isEn: boolean;
  onNavigateHome?: () => void;
}

export function ServiceHeroSection({ isEn, onNavigateHome }: ServiceHeroSectionProps) {
  const handleScrollToCatalog = () => {
    const el = document.getElementById('danh-muc');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="pt-8 md:pt-10 pb-10 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Breadcrumb */}
        <nav
          aria-label={isEn ? 'Breadcrumb' : 'Điều hướng'}
          className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-7"
        >
          <button
            type="button"
            onClick={() => onNavigateHome?.()}
            className="hover:text-orange-600 transition-colors cursor-pointer"
          >
            {isEn ? 'Home' : 'Trang chủ'}
          </button>
          <ChevronRight size={13} className="text-slate-300 shrink-0" />
          <span className="text-slate-900 font-semibold">{isEn ? 'Services' : 'Dịch vụ'}</span>
        </nav>

        {/* Split Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Left Editorial Column */}
          <Reveal trigger="mount" variant="left" distance="sm">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.14] text-slate-900">
              {isEn ? 'Engineering Expertise.' : 'Chuyên môn kỹ thuật.'}
              <span className="block text-orange-600 mt-1">
                {isEn ? 'Technology Power.' : 'Sức mạnh công nghệ.'}
              </span>
            </h1>

            <p className="mt-4 text-[15px] text-slate-600 leading-relaxed max-w-[490px]">
              {isEn
                ? 'End-to-end engineering consulting spanning BIM implementation, structural simulation, project management software, and sustainable ESG energy solutions.'
                : 'Đồng hành cùng doanh nghiệp xây dựng và hạ tầng trong chuyển đổi số, triển khai BIM chuẩn quốc tế, mô phỏng kỹ thuật và giải pháp phát triển bền vững.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleScrollToCatalog}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm shadow-orange-600/20 transition-all cursor-pointer group"
              >
                <span>{isEn ? 'Explore Services' : 'Khám phá dịch vụ'}</span>
                <ArrowDownRight
                  size={16}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                />
              </button>
            </div>
          </Reveal>

          {/* Right 3-Tile Architectural Collage */}
          <Reveal trigger="mount" variant="up" distance="sm" delay={0.08}>
            <div className="grid grid-cols-1 sm:grid-cols-[1.62fr_1fr] gap-2.5 sm:h-[336px]">
              {/* Tall Left Tile */}
              <div className="rounded-[12px] overflow-hidden bg-slate-100 h-[230px] sm:h-full relative border border-slate-200/60">
                <img
                  src="/images/services/hero-bim-engineer.webp"
                  alt={isEn ? 'CIC engineering and BIM modeling specialists' : 'Đội ngũ kỹ sư BIM và tư vấn kỹ thuật CIC'}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Right Stacked Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-1 sm:grid-rows-2 gap-2.5 h-full">
                <div className="rounded-[12px] overflow-hidden bg-slate-100 h-[148px] sm:h-full relative border border-slate-200/60">
                  <img
                    src="/images/services/hero-bim-team.webp"
                    alt={isEn ? 'CIC BIM Digital Twin Center team' : 'Trung tâm BIM Digital Twin CIC'}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="rounded-[12px] overflow-hidden bg-[#0F172A] relative flex flex-col justify-end p-4 h-[148px] sm:h-full border border-slate-800">
                  <svg
                    viewBox="0 0 180 140"
                    fill="none"
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <g stroke="rgba(255,255,255,0.14)" strokeWidth="0.9">
                      <line x1="20" y1="0" x2="180" y2="95" />
                      <line x1="0" y1="55" x2="180" y2="128" />
                      <line x1="88" y1="0" x2="36" y2="140" />
                      <line x1="145" y1="0" x2="108" y2="140" />
                      <rect x="26" y="18" width="54" height="36" rx="2" strokeDasharray="3 3" />
                      <circle cx="136" cy="40" r="22" />
                    </g>
                    <line x1="26" y1="18" x2="80" y2="54" stroke="#EA580C" strokeOpacity="0.65" strokeWidth="1.2" />
                  </svg>

                  <div className="relative z-10 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" aria-hidden="true" />
                    <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.08em] sm:tracking-[0.14em] uppercase text-white/90 leading-tight">
                      ENGINEER THE FUTURE.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* Hairline Divider with Orange Accent Rule */}
        <div className="mt-10 md:mt-12 h-px bg-slate-200 relative">
          <span className="absolute left-0 top-0 w-[84px] h-[2px] bg-orange-600" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
