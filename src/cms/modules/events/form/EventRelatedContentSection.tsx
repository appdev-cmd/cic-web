import React from 'react';
import { Link2 } from 'lucide-react';
import { SearchableMultiSelect } from '../../../components/SearchableSelect';
import { AiMagicWand } from '@/features/ai-operator/components/AiMagicWand';
import {
  suggestRelatedEventsAction,
  suggestRelatedNewsAction,
  suggestRelatedProductsForNewsAction,
} from '@/features/ai-operator/server/shared-actions';
import type { NewsArticle } from '../../news/types';
import type { EventItem, RelatedProductItem } from '../types';
import type { EventFormValues } from './eventFormState';

interface EventRelatedContentSectionProps {
  currentEventId?: string;
  form: EventFormValues;
  relatedEvents: EventItem[];
  relatedArticles: NewsArticle[];
  relatedProducts: RelatedProductItem[];
  onUpdateField: <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => void;
  onMessage?: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export const EventRelatedContentSection: React.FC<EventRelatedContentSectionProps> = ({
  currentEventId,
  form,
  relatedEvents,
  relatedArticles,
  relatedProducts,
  onUpdateField,
  onMessage,
}) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <div className="mb-4 flex items-center gap-2 font-black dark:text-white">
      <Link2 className="h-5 w-5 text-orange-600" />
      Nội dung liên quan
    </div>
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Sự kiện liên quan ({form.eventRelated.length})
          </label>
          <AiMagicWand
            label="Gợi ý sự kiện"
            size="xs"
            disabled={!form.title.trim() || relatedEvents.length === 0}
            onTrigger={async () => {
              const res = await suggestRelatedEventsAction({
                title: form.title,
                summary: form.summary,
                content: form.content,
                candidateEvents: relatedEvents
                  .filter((e) => e.id !== currentEventId)
                  .map((e) => ({ id: e.id, title: e.title })),
                currentEventId,
              });
              if (res.selectedEventIds.length > 0) {
                onUpdateField(
                  'eventRelated',
                  Array.from(new Set([...form.eventRelated, ...res.selectedEventIds]))
                );
                onMessage?.(`Đã gợi ý ${res.selectedEventIds.length} sự kiện liên quan!`, 'success');
              } else {
                onMessage?.('Không tìm thấy sự kiện nào có liên quan.', 'info');
              }
            }}
          />
        </div>
        <SearchableMultiSelect
          options={relatedEvents
            .filter((item) => item.id !== currentEventId)
            .map((item) => ({ id: item.id, label: item.title }))}
          selectedIds={form.eventRelated}
          onChange={(ids) => onUpdateField('eventRelated', ids)}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Tin tức liên quan ({form.newsRelated.length})
          </label>
          <AiMagicWand
            label="Gợi ý tin tức"
            size="xs"
            disabled={!form.title.trim() || relatedArticles.length === 0}
            onTrigger={async () => {
              const res = await suggestRelatedNewsAction({
                title: form.title,
                categoryName: 'Sự kiện',
                summary: form.summary,
                content: form.content,
                candidateArticles: relatedArticles.map((a) => ({ id: a.id, title: a.title })),
                currentArticleId: null,
              });
              if (res.selectedNewsIds.length > 0) {
                onUpdateField(
                  'newsRelated',
                  Array.from(new Set([...form.newsRelated, ...res.selectedNewsIds]))
                );
                onMessage?.(`Đã gợi ý ${res.selectedNewsIds.length} bài tin tức liên quan!`, 'success');
              } else {
                onMessage?.('Không tìm thấy tin tức nào có liên quan.', 'info');
              }
            }}
          />
        </div>
        <SearchableMultiSelect
          options={relatedArticles.map((item) => ({ id: item.id, label: item.title }))}
          selectedIds={form.newsRelated}
          onChange={(ids) => onUpdateField('newsRelated', ids)}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Sản phẩm liên quan ({form.productsRelated.length})
          </label>
          <AiMagicWand
            label="Gợi ý sản phẩm"
            size="xs"
            disabled={!form.title.trim() || relatedProducts.length === 0}
            onTrigger={async () => {
              const res = await suggestRelatedProductsForNewsAction({
                title: form.title,
                categoryName: 'Hội thảo',
                content: form.content,
                candidateProducts: relatedProducts.map((p) => ({ id: p.id, name: p.name })),
              });
              if (res.selectedProductIds.length > 0) {
                onUpdateField(
                  'productsRelated',
                  Array.from(new Set([...form.productsRelated, ...res.selectedProductIds]))
                );
                onMessage?.(`Đã gợi ý ${res.selectedProductIds.length} sản phẩm liên quan!`, 'success');
              } else {
                onMessage?.('Không tìm thấy sản phẩm nào có liên quan.', 'info');
              }
            }}
          />
        </div>
        <SearchableMultiSelect
          options={relatedProducts.map((item) => ({ id: item.id, label: item.name }))}
          selectedIds={form.productsRelated}
          onChange={(ids) => onUpdateField('productsRelated', ids)}
        />
      </div>
    </div>
  </section>
);
