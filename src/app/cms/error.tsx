'use client';

import Link from 'next/link';
import { AlertCircle, LogIn, RotateCcw } from 'lucide-react';

export default function CmsError() {
  const handleHardReload = () => {
    window.location.reload();
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4 dark:bg-slate-950">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <AlertCircle className="mx-auto h-9 w-9 text-orange-600" aria-hidden="true" />
        <h1 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Không thể tải dữ liệu CMS
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Kết nối máy chủ tạm thời gián đoạn hoặc phiên làm việc đã hết hạn sau thời gian chờ. Vui lòng tải lại trang.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleHardReload}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Tải lại trang
          </button>
          <Link
            href="/cms/login"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Đăng nhập lại
          </Link>
        </div>
      </section>
    </main>
  );
}
