'use client';

import { ArrowUpRight, Phone } from 'lucide-react';
import { Reveal } from '@shared/motion';
import { formatHotlineHref } from './serviceHelpers';

interface ServiceContactBandProps {
  isEn: boolean;
  hotline: string;
  onOpenConsultation: () => void;
}

export function ServiceContactBand({ isEn, hotline, onOpenConsultation }: ServiceContactBandProps) {
  return (
    <section className="pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="up" distance="sm">
          <div className="bg-slate-50 border border-slate-200/90 border-l-4 border-l-orange-600 rounded-[14px] px-6 py-8 sm:px-10 sm:py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight leading-snug">
                {isEn
                  ? 'Partner with CIC to build future-ready solutions.'
                  : 'Cùng CIC kiến tạo giải pháp cho tương lai.'}
              </h2>
              <p className="mt-2.5 text-[15px] text-slate-600 leading-relaxed">
                {isEn
                  ? 'Our engineering specialists are ready to advise on digital transformation roadmaps, BIM deployment, and tailored technology solutions for your enterprise.'
                  : 'Đội ngũ chuyên gia kỹ thuật của CIC sẵn sàng tư vấn lộ trình chuyển đổi số, triển khai BIM và các giải pháp công nghệ phù hợp nhất cho doanh nghiệp của bạn.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-center lg:items-end xl:items-center gap-5 shrink-0">
              <button
                type="button"
                onClick={onOpenConsultation}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm shadow-orange-600/20 transition-colors cursor-pointer"
              >
                <span>{isEn ? 'Request Consultation' : 'Liên hệ tư vấn'}</span>
                <ArrowUpRight size={16} />
              </button>

              <a
                href={formatHotlineHref(hotline)}
                className="inline-flex items-center gap-3 group"
              >
                <span className="w-10 h-10 rounded-full bg-white border border-slate-200 text-orange-600 flex items-center justify-center group-hover:border-orange-300 group-hover:bg-orange-50 transition-colors shrink-0">
                  <Phone size={17} />
                </span>
                <div>
                  <span className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    {isEn ? 'Advisory Hotline' : 'Hotline tư vấn'}
                  </span>
                  <span className="block text-base font-bold text-slate-900 group-hover:text-orange-600 transition-colors">
                    {hotline}
                  </span>
                </div>
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
