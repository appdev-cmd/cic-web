export type NewsCategoryGroup =
  | 'company'
  | 'specialty'
  | 'international'
  | 'recruitment'
  | 'promotion'
  | 'shareholder'
  | 'other';

export interface NewsCategoryRef {
  id: string;
  alias: string;
  name?: string | null;
  parentId?: string | null;
}

export interface NewsCategorizableItem {
  id: string;
  category?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  parentCategoryId?: string | null;
}

export interface NewsSpotlightItem extends NewsCategorizableItem {
  isHot?: boolean;
  ordering?: number | null;
  rawDate?: string | null;
  date?: string | null;
}

export const NEWS_HERO_MIN_ARTICLES = 4;
export const NEWS_HERO_SIDE_COUNT = 3;

function normalizeToken(value: string | null | undefined): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const SHAREHOLDER_ALIASES = new Set([
  'shareholder',
  'quan-he-co-dong',
  'thong-bao-co-dong',
  'bao-cao-thuong-nien',
  'dieu-le-cong-ty',
  'bao-cao-tai-chinh',
  'investor-relations',
  'notices-investor',
  'annual-report',
  'charter-of-company',
  'financial-statements',
  '11',
  '12',
  '13',
  '14',
  '15',
]);

/** Maps real PostgreSQL news category aliases/IDs/names and legacy keys to canonical groups. */
export function resolveNewsCategoryGroup(
  categoryOrAlias?: string | null,
  categoryName?: string | null
): NewsCategoryGroup {
  const alias = normalizeToken(categoryOrAlias);
  const name = normalizeToken(categoryName);

  if (
    SHAREHOLDER_ALIASES.has(alias) ||
    alias.includes('co-dong') ||
    alias.includes('bao-cao') ||
    alias.includes('dieu-le') ||
    alias.includes('shareholder') ||
    alias.includes('investor') ||
    name.includes('co dong') ||
    name.includes('bao cao') ||
    name.includes('dieu le') ||
    name.includes('investor')
  ) {
    return 'shareholder';
  }
  if (alias === 'company' || alias === 'tin-cong-ty' || alias === '7') {
    return 'company';
  }
  if (alias === 'specialty' || alias === 'tin-chuyen-nganh' || alias === '8') {
    return 'specialty';
  }
  if (alias === 'promotion' || alias === 'tin-khuyen-mai' || alias === '9') {
    return 'promotion';
  }
  if (alias === 'recruitment' || alias === 'tin-tuyen-dung' || alias === '10') {
    return 'recruitment';
  }
  if (alias === 'international' || alias === 'tin-quoc-te' || alias.includes('quoc-te')) {
    return 'international';
  }
  return 'other';
}

export function isShareholderCategory(
  categoryOrAlias?: string | null,
  categoryName?: string | null
): boolean {
  return resolveNewsCategoryGroup(categoryOrAlias, categoryName) === 'shareholder';
}

export function isShareholderNewsItem(item: NewsCategorizableItem): boolean {
  return (
    isShareholderCategory(item.category, item.categoryName) ||
    item.categoryId === '11' ||
    item.parentCategoryId === '11' ||
    isShareholderCategory(item.categoryId, null)
  );
}

/**
 * Single Source of Truth predicate matching a news item against the active category tab
 * (including child categories and legacy short aliases like `company`, `specialty`, etc.).
 */
export function matchesNewsCategory(
  item: NewsCategorizableItem,
  activeCategory: string,
  categories: NewsCategoryRef[] = []
): boolean {
  if (!activeCategory || activeCategory === 'all') return true;

  const selectedCat = categories.find(
    (c) => c.alias === activeCategory || c.id === activeCategory
  );
  const childCats = categories.filter(
    (c) => selectedCat && c.parentId === selectedCat.id
  );
  const childIds = childCats.map((c) => c.id);
  const childAliases = childCats.map((c) => c.alias);

  const isDirectMatch =
    item.category === activeCategory ||
    item.categoryId === activeCategory ||
    Boolean(
      selectedCat &&
        (item.category === selectedCat.alias || item.categoryId === selectedCat.id)
    );

  const isChildMatch =
    childIds.includes(item.categoryId ?? '') ||
    (item.category ? childAliases.includes(item.category) : false);

  const isLegacyMatch =
    (activeCategory === 'company' &&
      (item.category === 'tin-cong-ty' || item.categoryId === '7')) ||
    (activeCategory === 'specialty' &&
      (item.category === 'tin-chuyen-nganh' || item.categoryId === '8')) ||
    (activeCategory === 'promotion' &&
      (item.category === 'tin-khuyen-mai' || item.categoryId === '9')) ||
    (activeCategory === 'recruitment' &&
      (item.category === 'tin-tuyen-dung' || item.categoryId === '10')) ||
    (activeCategory === 'shareholder' &&
      (item.category === 'quan-he-co-dong' ||
        item.categoryId === '11' ||
        isChildMatch));

  return isDirectMatch || isChildMatch || isLegacyMatch;
}

export function getNewsSortTimestamp(item: {
  rawDate?: string | null;
  date?: string | null;
}): number {
  const raw = item.rawDate ?? item.date ?? '';
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

export function compareNewsByRecency(
  a: Pick<NewsSpotlightItem, 'id' | 'rawDate' | 'date'>,
  b: Pick<NewsSpotlightItem, 'id' | 'rawDate' | 'date'>
): number {
  return (
    getNewsSortTimestamp(b) - getNewsSortTimestamp(a) ||
    Number(b.id) - Number(a.id)
  );
}

export function comparePinnedHotNews(
  a: Pick<NewsSpotlightItem, 'id' | 'ordering' | 'rawDate' | 'date'>,
  b: Pick<NewsSpotlightItem, 'id' | 'ordering' | 'rawDate' | 'date'>
): number {
  const ordA = a.ordering && a.ordering > 0 ? a.ordering : 999;
  const ordB = b.ordering && b.ordering > 0 ? b.ordering : 999;
  if (ordA !== ordB) return ordA - ordB;
  return compareNewsByRecency(a, b);
}

export interface CategorySpotlightResult<T extends NewsSpotlightItem> {
  article: T | null;
  isPinned: boolean;
  eligibleCount: number;
  hasEnoughForHero: boolean;
}

/**
 * Resolves the single spotlight article for a given category scope (shared by Public Web and CMS).
 */
export function resolveCategorySpotlightArticle<T extends NewsSpotlightItem>(
  categoryArticles: T[]
): CategorySpotlightResult<T> {
  const eligible = categoryArticles.filter((item) => !isShareholderNewsItem(item));
  const hasEnoughForHero = eligible.length >= NEWS_HERO_MIN_ARTICLES;
  if (eligible.length === 0) {
    return { article: null, isPinned: false, eligibleCount: 0, hasEnoughForHero: false };
  }
  const pinnedHot = eligible.filter((item) => item.isHot).sort(comparePinnedHotNews);
  if (pinnedHot.length > 0) {
    return {
      article: pinnedHot[0],
      isPinned: true,
      eligibleCount: eligible.length,
      hasEnoughForHero,
    };
  }
  const newest = [...eligible].sort(compareNewsByRecency)[0];
  return {
    article: newest,
    isPinned: false,
    eligibleCount: eligible.length,
    hasEnoughForHero,
  };
}

export interface NewsHeroSelection<T extends NewsSpotlightItem> {
  showHero: boolean;
  mainStory: T | null;
  mainStoryIsPinned: boolean;
  sideStories: T[];
  heroIds: string[];
}

/**
 * Resolves the Hero Newsroom block for the active category (Method A):
 * - Left main card: highest-ranked pinned `isHot` article in the active category, or newest if none pinned.
 * - Right 3 cards: truly newest articles in the active category excluding the main story.
 * - Hidden when Shareholder is active, filters/search are active, or fewer than 4 eligible articles exist.
 */
export function resolveNewsHeroSelection<T extends NewsSpotlightItem>(
  categoryItems: T[],
  options?: { isShareholder?: boolean; hasActiveFilters?: boolean }
): NewsHeroSelection<T> {
  if (options?.isShareholder || options?.hasActiveFilters) {
    return {
      showHero: false,
      mainStory: null,
      mainStoryIsPinned: false,
      sideStories: [],
      heroIds: [],
    };
  }

  const eligible = categoryItems.filter((item) => !isShareholderNewsItem(item));
  if (eligible.length < NEWS_HERO_MIN_ARTICLES) {
    return {
      showHero: false,
      mainStory: null,
      mainStoryIsPinned: false,
      sideStories: [],
      heroIds: [],
    };
  }

  const spotlight = resolveCategorySpotlightArticle(eligible);
  if (!spotlight.article) {
    return {
      showHero: false,
      mainStory: null,
      mainStoryIsPinned: false,
      sideStories: [],
      heroIds: [],
    };
  }

  const mainStory = spotlight.article;
  const sideStories = eligible
    .filter((item) => item.id !== mainStory.id)
    .sort(compareNewsByRecency)
    .slice(0, NEWS_HERO_SIDE_COUNT);

  const heroIds = [mainStory.id, ...sideStories.map((s) => s.id)];

  return {
    showHero: true,
    mainStory,
    mainStoryIsPinned: spotlight.isPinned,
    sideStories,
    heroIds,
  };
}
