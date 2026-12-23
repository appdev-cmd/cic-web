import type { AppLocale } from '@/shared/i18n/config';

interface ServicesCatalogSkeletonProps {
  locale?: AppLocale;
}

/** Loading skeleton aligned 1:1 with ServiceHeroSection + ServiceDomainGrid + ServiceContactBand. */
export function ServicesCatalogSkeleton({ locale = 'vi' }: ServicesCatalogSkeletonProps) {
  const isEn = locale === 'en';

  return (
    <div
      className="min-h-screen bg-white animate-pulse"
      aria-busy="true"
      aria-label={isEn ? 'Loading consulting services' : 'Đang tải danh mục dịch vụ'}
    >
      {/* Light Editorial 2-Column Hero */}
      <section className="pt-7 pb-12 md:pt-8 md:pb-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 mb-6 md:mb-8">
            <div className="h-3.5 w-16 bg-slate-200 rounded" />
            <div className="h-3.5 w-3 bg-slate-100 rounded" />
            <div className="h-3.5 w-16 bg-slate-200 rounded" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-14 items-center">
            <div className="space-y-4">
              <div className="h-3.5 w-44 bg-orange-100 rounded" />
              <div className="space-y-2.5">
                <div className="h-11 w-4/5 bg-slate-200 rounded-lg" />
                <div className="h-11 w-3/5 bg-orange-100 rounded-lg" />
              </div>
              <div className="space-y-2 max-w-[500px] pt-2">
                <div className="h-4 w-full bg-slate-100 rounded" />
                <div className="h-4 w-5/6 bg-slate-100 rounded" />
              </div>
              <div className="pt-3">
                <div className="h-11 w-48 bg-orange-200 rounded-[8px]" />
              </div>
            </div>

            <div className="h-[250px] sm:h-[340px] lg:h-[370px] rounded-tl-[36px] sm:rounded-tl-[56px] rounded-tr-[8px] rounded-br-[36px] sm:rounded-br-[56px] rounded-bl-[8px] bg-slate-100 border border-slate-200/80" />
          </div>
        </div>
      </section>

      {/* 3-Column Practice Group Cards */}
      <section className="py-14 md:py-16 bg-slate-50 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-9">
            <div className="space-y-2.5">
              <div className="h-3.5 w-36 bg-orange-100 rounded" />
              <div className="h-9 w-56 bg-slate-200 rounded-lg" />
            </div>
            <div className="space-y-2 w-full max-w-[380px]">
              <div className="h-4 w-full bg-slate-200/70 rounded" />
              <div className="h-4 w-4/5 bg-slate-200/70 rounded" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={`domain-${index}`}
                className="rounded-[12px] overflow-hidden bg-white border border-slate-200 flex flex-col"
              >
                <div className="h-[220px] w-full bg-slate-100 shrink-0" />
                <div className="p-6 flex flex-col flex-1 space-y-3">
                  <div className="h-3 w-40 bg-slate-100 rounded" />
                  <div className="space-y-1.5">
                    <div className="h-6 w-4/5 bg-slate-200 rounded" />
                    <div className="h-6 w-1/2 bg-slate-200 rounded" />
                  </div>
                  <div className="space-y-1.5 flex-1 pt-1">
                    <div className="h-4 w-full bg-slate-100 rounded" />
                    <div className="h-4 w-5/6 bg-slate-100 rounded" />
                  </div>
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div className="h-4 w-24 bg-orange-100 rounded" />
                    <div className="h-3.5 w-16 bg-slate-100 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Warm Contact Band */}
      <section className="py-12 md:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-orange-50/70 border border-orange-200/70 rounded-[12px] px-6 py-8 sm:px-10 sm:py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
            <div className="space-y-2.5 max-w-xl w-full">
              <div className="h-3.5 w-32 bg-orange-200/70 rounded" />
              <div className="h-7 w-72 max-w-full bg-slate-200 rounded" />
              <div className="h-4 w-full bg-white/80 rounded" />
            </div>
            <div className="flex flex-col items-start lg:items-center gap-3 shrink-0">
              <div className="h-11 w-44 bg-orange-200 rounded-[8px]" />
              <div className="h-4 w-28 bg-orange-200/70 rounded" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
