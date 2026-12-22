import {
  buildQueryString,
  readSearchParamPositiveInt,
  readSearchParamString,
  type SearchParamsInput,
} from './urlFilterSync';

export interface ServiceUrlFilters {
  domain: string;
  q: string;
}

export function parseServiceUrlFilters(params: SearchParamsInput): ServiceUrlFilters {
  return {
    domain: readSearchParamString(params, 'domain', 'category') || 'all',
    q: readSearchParamString(params, 'q', 'search'),
  };
}

export function serializeServiceUrlFilters(filters: ServiceUrlFilters): string {
  return buildQueryString({
    domain: filters.domain && filters.domain !== 'all' ? filters.domain : null,
    q: filters.q.trim() || null,
  });
}

export interface ProjectUrlFilters {
  sector: string;
  solution: string;
  client: string;
  q: string;
  page: number;
}

export function parseProjectUrlFilters(params: SearchParamsInput): ProjectUrlFilters {
  return {
    sector: readSearchParamString(params, 'sector') || 'ALL',
    solution: readSearchParamString(params, 'solution') || 'ALL',
    client: readSearchParamString(params, 'client', 'customer') || 'ALL',
    q: readSearchParamString(params, 'q', 'search'),
    page: readSearchParamPositiveInt(params, 'page', 1),
  };
}

export function serializeProjectUrlFilters(filters: ProjectUrlFilters): string {
  return buildQueryString({
    sector: filters.sector && filters.sector !== 'ALL' ? filters.sector : null,
    solution: filters.solution && filters.solution !== 'ALL' ? filters.solution : null,
    client: filters.client && filters.client !== 'ALL' ? filters.client : null,
    q: filters.q.trim() || null,
    page: filters.page > 1 ? filters.page : null,
  });
}

export const DEFAULT_SHAREHOLDER_DOC_TYPE = 'Tất cả tài liệu';

export interface NewsUrlFilters {
  category: string;
  q: string;
  year: number;
  docType: string;
  page: number;
}

export function parseNewsUrlFilters(params: SearchParamsInput): NewsUrlFilters {
  return {
    category: readSearchParamString(params, 'category') || 'all',
    q: readSearchParamString(params, 'q', 'search'),
    year: readSearchParamPositiveInt(params, 'year', 0),
    docType: readSearchParamString(params, 'docType') || DEFAULT_SHAREHOLDER_DOC_TYPE,
    page: readSearchParamPositiveInt(params, 'page', 1),
  };
}

export function serializeNewsUrlFilters(
  filters: NewsUrlFilters,
  options?: { includeShareholderParams?: boolean },
): string {
  const includeShareholder = Boolean(options?.includeShareholderParams);
  return buildQueryString({
    category: filters.category && filters.category !== 'all' ? filters.category : null,
    q: filters.q.trim() || null,
    year: includeShareholder && filters.year > 0 ? filters.year : null,
    docType:
      includeShareholder &&
      filters.docType &&
      filters.docType !== DEFAULT_SHAREHOLDER_DOC_TYPE &&
      filters.docType !== 'all'
        ? filters.docType
        : null,
    page: filters.page > 1 ? filters.page : null,
  });
}

export type EventStatusFilterValue = 'all' | 'upcoming' | 'ongoing' | 'past';
export type EventSortFilterValue = 'newest' | 'oldest';

export interface EventUrlFilters {
  status: EventStatusFilterValue;
  q: string;
  sort: EventSortFilterValue;
  page: number;
}

const VALID_EVENT_STATUSES = new Set<EventStatusFilterValue>([
  'all',
  'upcoming',
  'ongoing',
  'past',
]);

export function parseEventUrlFilters(params: SearchParamsInput): EventUrlFilters {
  const rawStatus = readSearchParamString(params, 'status').toLowerCase() as EventStatusFilterValue;
  const status: EventStatusFilterValue = VALID_EVENT_STATUSES.has(rawStatus) ? rawStatus : 'all';
  const rawSort = readSearchParamString(params, 'sort').toLowerCase();
  const sort: EventSortFilterValue = rawSort === 'oldest' ? 'oldest' : 'newest';

  return {
    status,
    q: readSearchParamString(params, 'q', 'search'),
    sort,
    page: readSearchParamPositiveInt(params, 'page', 1),
  };
}

export function serializeEventUrlFilters(filters: EventUrlFilters): string {
  return buildQueryString({
    status: filters.status && filters.status !== 'all' ? filters.status : null,
    q: filters.q.trim() || null,
    sort: filters.sort === 'oldest' ? 'oldest' : null,
    page: filters.page > 1 ? filters.page : null,
  });
}
