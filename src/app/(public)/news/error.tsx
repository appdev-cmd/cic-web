'use client';

import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

export default function NewsError({ reset }: { reset: () => void }) {
  const isEn = typeof window !== 'undefined' && window.location.pathname.startsWith('/en');

  return (
    <main className="min-h-[75vh] bg-slate-50/50 flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200/90 bg-white p-8 sm:p-10 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-[#FC5115]">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-orange-700 border border-orange-200/70">
          {isEn ? 'NEWSROOM DATA NOTICE' : 'THÔNG BÁO TẢI DỮ LIỆU TIN TỨC'}
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
          {isEn ? 'Unable to load News articles' : 'Không thể tải chuyên mục Tin tức'}
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600">
          {isEn
            ? 'The news database is temporarily busy or connection timed out. Please click retry to reload.'
            : 'Kết nối tới cơ sở dữ liệu tin tức tạm thời phản hồi chậm. Vui lòng nhấn thử lại để tải lại bài viết.'}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#FC5115] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-orange-600 transition cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{isEn ? 'Try Again' : 'Thử tải lại'}</span>
          </button>
          <a
            href={isEn ? '/en' : '/'}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <Home className="h-4 w-4" />
            <span>{isEn ? 'Homepage' : 'Về trang chủ'}</span>
          </a>
        </div>
      </div>
    </main>
  );
}
