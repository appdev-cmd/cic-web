import type { AppLocale } from '@/shared/i18n/config';

interface ServiceDetailSkeletonProps {
  locale?: AppLocale;
}

/** Loading skeleton aligned 1:1 with ServiceDetailContent (article + sticky consultation sidebar). */
export function ServiceDetailSkeleton({ locale = 'vi' }: ServiceDetailSkeletonProps) {
  const isEn = locale === 'en';

  return (
    <div
      className="min-h-screen bg-slate-50/60 pt-8 pb-20 animate-pulse"
      aria-busy="true"
      aria-label={isEn ? 'Loading service details' : 'Đang tải chi tiết dịch vụ'}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/90 pb-5">
          <div className="h-8 w-44 bg-white border border-slate-200 rounded-[8px]" />
          <div className="flex items-center gap-2">
            <div className="h-3.5 w-16 bg-slate-200 rounded" />
            <div className="h-3.5 w-3 bg-slate-200 rounded" />
            <div className="h-3.5 w-16 bg-slate-200 rounded" />
            <div className="h-3.5 w-3 bg-slate-200 rounded" />
            <div className="h-3.5 w-32 bg-slate-200 rounded" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_312px] gap-7 items-start">
          {/* Main Article Column */}
          <div className="space-y-6 bg-white border border-slate-200/90 p-6 sm:p-8 rounded-[16px]">
            <div className="space-y-3 border-b border-slate-100 pb-5">
              <div className="h-8 w-4/5 bg-slate-200 rounded-lg" />
              <div className="border-l-4 border-orange-200 bg-slate-50 pl-3 py-2 rounded-r-md space-y-1.5">
                <div className="h-3.5 w-full bg-slate-200 rounded" />
                <div className="h-3.5 w-3/4 bg-slate-200 rounded" />
              </div>
            </div>

            <div className="aspect-[16/9] w-full bg-slate-100 rounded-[12px]" />

            <div className="space-y-3">
              <div className="h-4 w-full bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-200 rounded" />
              <div className="h-4 w-5/6 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-100 rounded" />
              <div className="h-4 w-4/5 bg-slate-100 rounded" />
              <div className="h-4 w-3/4 bg-slate-100 rounded" />
            </div>
          </div>

          {/* Right Sticky Consultation Sidebar */}
          <div className="bg-white border border-slate-200/90 p-5 rounded-[14px] space-y-3.5">
            <div className="h-5 w-40 bg-slate-200 rounded" />
            <div className="h-3.5 w-full bg-slate-100 rounded" />
            <div className="space-y-2.5 pt-1">
              <div className="h-10 w-full bg-slate-100 rounded-lg" />
              <div className="h-10 w-full bg-slate-100 rounded-lg" />
              <div className="h-10 w-full bg-slate-100 rounded-lg" />
              <div className="h-20 w-full bg-slate-100 rounded-lg" />
            </div>
            <div className="h-10 w-full bg-orange-200 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
