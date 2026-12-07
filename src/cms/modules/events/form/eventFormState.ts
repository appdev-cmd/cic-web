import type { EventItem } from '../types';
import { toVietnamDateTimeLocalValue, toVietnamIsoTimestamp } from '@/shared/lib/vietnam-time';

export interface EventFormValues {
  title: string;
  chuDe: string;
  alias: string;
  place: string;
  timeEvent: string;
  endTime: string;
  linkDangky: string;
  ordering: number;
  image: string;
  content: string;
  eventRelated: string[];
  newsRelated: string[];
  productsRelated: string[];
  tagsText: string;
  isHot: boolean;
  showInHome: boolean;
  createdTime: string;
  summary: string;
  seoTitle: string;
  seoKeyword: string;
  seoDescription: string;
  titleEn: string;
  aliasEn: string;
  chuDeEn: string;
  placeEn: string;
  summaryEn: string;
  contentEn: string;
  seoTitleEn: string;
  seoKeywordEn: string;
  seoDescriptionEn: string;
}

export interface EventAutoFillUndoSnapshot {
  chuDe: string;
  alias: string;
  summary: string;
  tagsText: string;
  seoTitle: string;
  seoKeyword: string;
  seoDescription: string;
  productsRelated: string[];
  newsRelated: string[];
  eventRelated: string[];
}

export const EVENT_FORM_INPUT_CLASS =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
export const EVENT_FORM_LABEL_CLASS =
  'mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300';

export const slugifyEventAlias = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

export function createInitialEventFormValues(eventToEdit: EventItem | null): EventFormValues {
  return {
    title: eventToEdit?.title || '',
    chuDe: eventToEdit?.chu_de || '',
    alias: eventToEdit?.alias || '',
    place: eventToEdit?.place || '',
    timeEvent: toVietnamDateTimeLocalValue(eventToEdit?.time_event),
    endTime: eventToEdit?.end_time ? toVietnamDateTimeLocalValue(eventToEdit.end_time) : '',
    linkDangky: eventToEdit?.link_dangky || '',
    ordering: eventToEdit?.ordering || 1,
    image: eventToEdit?.image || '',
    content: eventToEdit?.content || '',
    eventRelated: eventToEdit?.event_related || [],
    newsRelated: eventToEdit?.news_related || [],
    productsRelated: eventToEdit?.products_related || [],
    tagsText: Array.isArray(eventToEdit?.tags)
      ? eventToEdit.tags.join(', ')
      : eventToEdit?.tags || '',
    isHot: eventToEdit?.is_hot ?? false,
    showInHome: eventToEdit?.show_in_home ?? false,
    createdTime: toVietnamDateTimeLocalValue(eventToEdit?.created_time),
    summary: eventToEdit?.summary || '',
    seoTitle: eventToEdit?.seo_title || '',
    seoKeyword: eventToEdit?.seo_keyword || '',
    seoDescription: eventToEdit?.seo_description || '',
    titleEn: eventToEdit?.title_en || '',
    aliasEn: eventToEdit?.alias_en || '',
    chuDeEn: eventToEdit?.chu_de_en || '',
    placeEn: eventToEdit?.place_en || '',
    summaryEn: eventToEdit?.summary_en || '',
    contentEn: eventToEdit?.content_en || '',
    seoTitleEn: eventToEdit?.seo_title_en || '',
    seoKeywordEn: eventToEdit?.seo_keyword_en || '',
    seoDescriptionEn: eventToEdit?.seo_description_en || '',
  };
}

export function buildEventPayload(
  form: EventFormValues,
  nextPublished: boolean
): Partial<EventItem> {
  return {
    title: form.title,
    chu_de: form.chuDe,
    alias: form.alias || slugifyEventAlias(form.title),
    place: form.place,
    time_event: toVietnamIsoTimestamp(form.timeEvent),
    end_time: form.endTime ? toVietnamIsoTimestamp(form.endTime) : '',
    specific_time: '',
    link_dangky: form.linkDangky,
    tawk_to: '',
    ordering: Number(form.ordering) || 1,
    image: form.image,
    content: form.content,
    event_related: form.eventRelated,
    news_related: form.newsRelated,
    products_related: form.productsRelated,
    tags: form.tagsText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    published: nextPublished,
    is_hot: form.isHot,
    show_in_home: form.isHot || form.showInHome,
    created_time: form.createdTime,
    summary: form.summary,
    seo_title: form.seoTitle,
    seo_keyword: form.seoKeyword,
    seo_description: form.seoDescription,
    title_en: form.titleEn.trim(),
    alias_en: form.aliasEn.trim() || (form.titleEn.trim() ? slugifyEventAlias(form.titleEn) : ''),
    chu_de_en: form.chuDeEn.trim(),
    place_en: form.placeEn.trim(),
    summary_en: form.summaryEn.trim(),
    content_en: form.contentEn.trim(),
    seo_title_en: form.seoTitleEn.trim(),
    seo_keyword_en: form.seoKeywordEn.trim(),
    seo_description_en: form.seoDescriptionEn.trim(),
  };
}

export function focusEventFormField(fieldKey: string): void {
  setTimeout(() => {
    const el =
      document.getElementById(`field-${fieldKey}`) ||
      document.querySelector(`[name="${fieldKey}"]`) ||
      document.getElementById(`field-${fieldKey}-input`);

    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const highlightTarget = (
      el.tagName.toLowerCase() === 'input' || el.tagName.toLowerCase() === 'textarea'
        ? el
        : el.closest('section') || el
    ) as HTMLElement;

    highlightTarget.classList.add(
      'ring-2',
      'ring-orange-500',
      'ring-offset-2',
      'dark:ring-offset-slate-900',
      'transition-all',
      'duration-300'
    );
    setTimeout(() => {
      highlightTarget.classList.remove(
        'ring-2',
        'ring-orange-500',
        'ring-offset-2',
        'dark:ring-offset-slate-900'
      );
    }, 2200);

    const focusable =
      el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLButtonElement
        ? el
        : el.querySelector<HTMLElement>('input, textarea, button, [tabindex="0"]');

    if (focusable) {
      focusable.focus();
    } else if (el instanceof HTMLElement) {
      el.setAttribute('tabindex', '-1');
      el.focus();
    }
  }, 150);
}
