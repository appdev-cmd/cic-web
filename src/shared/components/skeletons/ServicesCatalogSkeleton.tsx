import type { AppLocale } from '@/shared/i18n/config';

interface ServicesCatalogSkeletonProps {
  locale?: AppLocale;
}

/** Loading skeleton aligned 1:1 with ServiceHeroSection + ServiceCatalogGrid + ServiceContactBand. */
export function ServicesCatalogSkeleton({ locale = 'vi' }: ServicesCatalogSkeletonProps) {
  const isEn = locale === 'en';

  return (
    <div
      className="min-h-screen bg-white animate-pulse"
      aria-busy="true"
      aria-label={isEn ? 'Loading consulting services' : 'Đang tải danh mục dịch vụ'}
    >
      {/* Split Hero Section + 3-Tile Architectural Collage */}
      <section className="pt-8 md:pt-10 pb-10 md:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 mb-7">
            <div className="h-3.5 w-16 bg-slate-200 rounded" />
            <div className="h-3.5 w-3 bg-slate-100 rounded" />
            <div className="h-3.5 w-16 bg-slate-200 rounded" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div className="space-y-4">
              <div className="space-y-2.5">
                <div className="h-10 w-4/5 bg-slate-200 rounded-lg" />
                <div className="h-10 w-3/5 bg-orange-100 rounded-lg" />
              </div>
              <div className="space-y-2 max-w-[490px] pt-1">
                <div className="h-4 w-full bg-slate-100 rounded" />
                <div className="h-4 w-5/6 bg-slate-100 rounded" />
              </div>
              <div className="pt-3">
                <div className="h-11 w-44 bg-orange-200 rounded-lg" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1.62fr_1fr] gap-2.5 sm:h-[336px]">
              <div className="rounded-[12px] bg-slate-100 border border-slate-200/60 h-[230px] sm:h-full" />
              <div className="grid grid-cols-2 sm:grid-cols-1 sm:grid-rows-2 gap-2.5 h-full">
                <div className="rounded-[12px] bg-slate-100 border border-slate-200/60 h-[148px] sm:h-full" />
                <div className="rounded-[12px] bg-slate-100 border border-slate-200/60 h-[148px] sm:h-full" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Heading, Domain Filter Pills + Search, and 6-Column Bento Grid */}
      <section className="pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 space-y-2">
            <div className="h-8 w-56 bg-slate-200 rounded-lg" />
            <div className="h-4 w-96 max-w-full bg-slate-100 rounded" />
          </div>

          <div className="border-y border-slate-200 py-4 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="h-9 w-24 rounded-lg bg-orange-200" />
              <div className="h-9 w-28 rounded-lg bg-slate-100 border border-slate-200" />
              <div className="h-9 w-32 rounded-lg bg-slate-100 border border-slate-200" />
              <div className="h-9 w-28 rounded-lg bg-slate-100 border border-slate-200" />
              <div className="h-9 w-24 rounded-lg bg-slate-100 border border-slate-200" />
            </div>
            <div className="w-full lg:w-[290px] h-10 bg-slate-100 border border-slate-200 rounded-lg shrink-0" />
          </div>

          <div className="h-3.5 w-44 bg-slate-100 rounded mb-6" />

          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            {Array.from({ length: 2 }).map((_, index) => (
              <div
                key={`featured-${index}`}
                className="md:col-span-3 min-h-[328px] rounded-[14px] border border-slate-200 bg-slate-200/90 p-6 flex flex-col justify-between"
              >
                <div className="h-6 w-28 bg-white/70 rounded-full" />
                <div className="flex items-end justify-between gap-4 pt-24">
                  <div className="space-y-2.5 flex-1">
                    <div className="h-6 w-4/5 bg-slate-300 rounded" />
                    <div className="h-4 w-full bg-slate-300/80 rounded" />
                    <div className="h-4 w-2/3 bg-slate-300/80 rounded" />
                  </div>
                  <div className="w-10 h-10 rounded-full bg-orange-200 shrink-0" />
                </div>
              </div>
            ))}

            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={`card-${index}`}
                className="md:col-span-2 rounded-[14px] overflow-hidden bg-white border border-slate-200/90 flex flex-col"
              >
                <div className="h-[188px] w-full bg-slate-100 shrink-0" />
                <div className="p-5 flex flex-col flex-1 space-y-3">
                  <div className="h-3 w-24 bg-orange-100 rounded" />
                  <div className="space-y-1.5">
                    <div className="h-5 w-full bg-slate-200 rounded" />
                    <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  </div>
                  <div className="space-y-1.5 flex-1 pt-1">
                    <div className="h-3.5 w-full bg-slate-100 rounded" />
                    <div className="h-3.5 w-5/6 bg-slate-100 rounded" />
                  </div>
                  <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between">
                    <div className="h-3.5 w-24 bg-slate-200 rounded" />
                    <div className="w-8 h-8 rounded-full bg-slate-100" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Contact Band */}
      <section className="pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-50 border border-slate-200/90 border-l-4 border-l-orange-300 rounded-[14px] px-6 py-8 sm:px-10 sm:py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
            <div className="space-y-2.5 max-w-xl w-full">
              <div className="h-7 w-72 max-w-full bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-100 rounded" />
              <div className="h-4 w-4/5 bg-slate-100 rounded" />
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 shrink-0">
              <div className="h-11 w-40 bg-orange-200 rounded-lg" />
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white border border-slate-200" />
                <div className="space-y-1.5">
                  <div className="h-3 w-20 bg-slate-200 rounded" />
                  <div className="h-4 w-28 bg-slate-200 rounded" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
