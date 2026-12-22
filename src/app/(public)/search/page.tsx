import type { Metadata } from 'next';
import { searchPublishedContent } from '@/features/search/server/queries';
import { BILINGUAL_ROUTE_PAIRS } from '@/lib/seo/pageMetadata';
import { buildFunctionPageMetadata } from '@/lib/seo/functionSeoMetadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string }> }): Promise<Metadata> {
  const query = (await searchParams).q ?? '';
  return buildFunctionPageMetadata({
    moduleKey: 'products',
    viewKey: 'search',
    locale: 'vi',
    fallbackTitle: 'Tìm kiếm',
    fallbackDescription: 'Tìm kiếm phần mềm, dịch vụ tư vấn, dự án, tin tức và sự kiện tại CIC Technology.',
    tier3Title: query ? `Tìm kiếm: "${query}"` : undefined,
    path: BILINGUAL_ROUTE_PAIRS.search.vi,
    alternatePaths: BILINGUAL_ROUTE_PAIRS.search,
    forceNoIndex: true,
  });
}

const labels = { product: 'Sản phẩm', project: 'Dự án', service: 'Dịch vụ', news: 'Tin tức', event: 'Sự kiện' };
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) { const query = (await searchParams).q ?? ''; const results = await searchPublishedContent(query); return <section className="mx-auto max-w-5xl px-6 py-16"><h1 className="text-4xl font-extrabold">Tìm kiếm</h1><form className="mt-8 flex gap-3"><input name="q" defaultValue={query} aria-label="Từ khóa tìm kiếm" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3" /><button className="rounded-lg bg-orange-600 px-5 py-3 font-bold text-white">Tìm kiếm</button></form>{query && <p className="mt-6 text-sm text-slate-500">{results.length} kết quả cho “{query}”</p>}<div className="mt-6 space-y-4">{results.map((item) => <a key={`${item.type}-${item.id}`} href={item.href} {...(item.isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="block rounded-xl border border-slate-200 p-5 transition hover:border-orange-500"><span className="text-xs font-bold uppercase text-orange-600">{labels[item.type]}</span><h2 className="mt-1 text-lg font-bold">{item.title}</h2>{item.summary && <p className="mt-2 line-clamp-2 text-sm text-slate-600">{item.summary}</p>}</a>)}{query && results.length === 0 && <p className="rounded-xl bg-slate-50 p-6 text-slate-600">Không tìm thấy nội dung phù hợp.</p>}</div></section>; }
