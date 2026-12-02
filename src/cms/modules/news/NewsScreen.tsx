'use client';
import { useCmsWorkspaceLocale } from '@/cms/context/CmsWorkspaceLocaleContext';
import type { getCmsNews } from '@/features/news/server/cms-queries';
import { NewsManager } from './NewsManager';
type Data=Awaited<ReturnType<typeof getCmsNews>>;
export function NewsScreen({data,capabilities}:Readonly<{data:Partial<Record<'vi'|'en',Data>>;capabilities:{create:boolean;edit:boolean;delete:boolean}}>){const locale=useCmsWorkspaceLocale();const current=data[locale]??data.vi??data.en!;return <NewsManager key={locale} workspaceLocale={locale} data={current} capabilities={capabilities}/>;}
