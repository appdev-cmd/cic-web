'use client';

import { useEffect } from 'react';
import { AlertTriangle, Home, RefreshCw, ShieldAlert } from 'lucide-react';

export default function RootError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  useEffect(() => {
    console.error('Route rendering error', { digest: error.digest, message: error.message });
  }, [error]);

  const isEn = typeof window !== 'undefined' && window.location.pathname.startsWith('/en');

  return (
    <main
      className="relative isolate min-h-[calc(100vh-80px)] overflow-hidden bg-slate-50/60 flex items-center"
      role="alert"
      aria-labelledby="error-boundary-title"
    >
      {/* Background radial glow & subtle engineering grid */}
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_20%_20%,rgba(249,115,22,0.10),transparent_36%),radial-gradient(circle_at_80%_75%,rgba(15,23,42,0.06),transparent_34%)]" />
      <div className="absolute inset-0 -z-10 opacity-[0.03] [background-image:linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] [background-size:32px_32px]" />

      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
        <div className="grid w-full items-center gap-10 rounded-2xl border border-slate-200/90 bg-white p-8 sm:p-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 shadow-sm">
          <div className="order-2 text-center lg:order-1 lg:text-left">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-orange-700">
              <ShieldAlert className="h-4 w-4 text-orange-600" />
              <span>{isEn ? 'CONNECTION INTERRUPTED' : 'GIÁN ĐOẠN KẾT NỐI TẠM THỜI'}</span>
            </div>

            <h1
              id="error-boundary-title"
              className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-950 leading-tight"
            >
              {isEn ? 'Unable to load this page right now' : 'Không thể tải dữ liệu trang lúc này'}
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-slate-600 lg:mx-0">
              {isEn
                ? 'The server connection took longer than expected or encountered an unexpected interruption. Please reload the page or return to the homepage.'
                : 'Kết nối tới máy chủ dữ liệu phản hồi chậm hơn dự kiến hoặc tạm thời bị gián đoạn. Vui lòng bấm tải lại trang hoặc quay về trang chủ.'}
            </p>

            {error?.digest && (
              <p className="mt-3 text-xs font-mono text-slate-400">
                Mã tham chiếu: <span className="font-semibold text-slate-500">{error.digest}</span>
              </p>
            )}

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <button
                type="button"
                onClick={() => reset()}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#FC5115] px-6 py-3 text-sm font-bold text-white shadow-md shadow-orange-600/20 transition hover:-translate-y-0.5 hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>{isEn ? 'Try Again' : 'Thử tải lại'}</span>
              </button>

              <a
                href={isEn ? '/en' : '/'}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 cursor-pointer"
              >
                <Home className="h-4 w-4" />
                <span>{isEn ? 'Back to Homepage' : 'Về trang chủ'}</span>
              </a>
            </div>
          </div>

          <div className="order-1 flex items-center justify-center lg:order-2" aria-hidden="true">
            <div className="relative flex aspect-square w-full max-w-[280px] sm:max-w-[320px] items-center justify-center">
              <div className="absolute inset-[8%] rounded-full border border-orange-200/80 bg-orange-50/50" />
              <div className="absolute inset-[20%] rounded-full border border-dashed border-orange-300 motion-safe:animate-[spin_28s_linear_infinite]" />
              <div className="absolute left-[14%] top-[20%] h-3 w-3 rounded-full bg-[#FC5115] shadow-[0_0_20px_rgba(252,81,21,0.6)]" />
              <div className="absolute bottom-[18%] right-[15%] h-2.5 w-2.5 rounded-full bg-slate-800" />
              <div className="relative flex flex-col items-center justify-center rounded-2xl border border-orange-200 bg-white/95 p-6 shadow-md">
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-orange-50 text-[#FC5115]">
                  <AlertTriangle className="h-8 w-8" />
                </div>
                <span className="mt-3 text-xs font-black uppercase tracking-widest text-slate-400">
                  CIC TECH SYSTEM
                </span>
                <span className="mt-1 text-2xl font-black tracking-tight text-slate-900">503 / RETRY</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
