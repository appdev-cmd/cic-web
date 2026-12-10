import type { SaveDraftSectionInput, StaticPageSectionItem } from './types';

export interface UntranslatedSyncItem {
  sectionKey: string;
  label: string;
}

export interface LocaleSyncStats {
  sectionsUpdated: number;
  imagesUpdated: number;
  itemsAdded: number;
  itemsRemoved: number;
  untranslatedItems: UntranslatedSyncItem[];
  hasChanges: boolean;
}

export interface LocaleMergeResult {
  sections: SaveDraftSectionInput[];
  stats: LocaleSyncStats;
}

const PRIMARY_IMAGE_ALIAS_KEYS = new Set([
  'backgroundImageId',
  'imageId',
  'img',
  'image',
  'imageUrl',
  'logo',
  'background',
]);

const OTHER_MEDIA_KEYS = new Set(['mobileImageId', 'galleryImages']);

const SHARED_CONFIG_KEYS = new Set([
  '_visible',
  'videoUrl',
  'downloadMediaId',
  'profilePdfUrl',
  'primaryCtaId',
  'secondaryCtaId',
  'ctaId',
  'formId',
  'phone',
  'email',
  'syncWithHome',
  'colSpan',
  'objectPosition',
  'view',
  'activeLink',
  '_referenceSources',
  'referenceSource',
  'tickerMode',
  'tickerLimit',
  'tickerNewsIds',
]);

const URL_KEYS = new Set(['link', 'ctaUrl', 'primaryCtaUrl']);

const COLLECTION_KEYS = new Set(['slides', 'items', 'milestones', 'coreValues', 'activities']);

const BRAND_ONLY_SECTIONS = new Set([
  'home.partners',
  'about.partners',
  'about.software_partners',
  'about.hardware_partners',
]);

const EXTERNAL_OR_ANCHOR_RE = /^(https?:\/\/|mailto:|tel:|#)/i;

type PlainRecord = Record<string, unknown>;

function isPlainRecord(value: unknown): value is PlainRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function deepClone<T>(value: T): T {
  return structuredClone(value);
}

function stableSerialize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
  }
  const record = value as PlainRecord;
  const keys = Object.keys(record)
    .filter((k) => record[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableSerialize(record[k])}`).join(',')}}`;
}

function isExternalUrl(value: unknown): boolean {
  return typeof value === 'string' && EXTERNAL_OR_ANCHOR_RE.test(value.trim());
}

function isEmptyString(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function isNumericStatValue(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && /^[+-]?[\d.,+\s%]+$/.test(trimmed);
}

function normalizeReferences(
  refs: StaticPageSectionItem['references']
): { entityType: string; entityId: string; position: number }[] | undefined {
  if (!refs || refs.length === 0) return undefined;
  return refs.map((ref, idx) => ({
    entityType: ref.entityType,
    entityId: String(ref.entityId),
    position: ref.position && ref.position > 0 ? ref.position : idx + 1,
  }));
}

interface SyncTracker {
  imagesUpdated: number;
  itemsAdded: number;
  itemsRemoved: number;
  untranslatedItems: UntranslatedSyncItem[];
}

function syncMediaFields(source: PlainRecord, target: PlainRecord, tracker: SyncTracker): void {
  const sourceHasPrimaryImage = Array.from(PRIMARY_IMAGE_ALIAS_KEYS).some(
    (key) => source[key] !== undefined
  );

  if (sourceHasPrimaryImage) {
    let anyPrimaryChanged = false;
    for (const key of PRIMARY_IMAGE_ALIAS_KEYS) {
      const nextVal = source[key];
      const prevVal = target[key];
      if (nextVal !== undefined) {
        if (stableSerialize(nextVal) !== stableSerialize(prevVal)) {
          anyPrimaryChanged = true;
        }
        target[key] = deepClone(nextVal);
      } else if (key in target) {
        // Remove stale sibling alias on target so resolvers pick up the synced image
        anyPrimaryChanged = true;
        delete target[key];
      }
    }
    if (anyPrimaryChanged) {
      tracker.imagesUpdated += 1;
    }
  }

  for (const key of OTHER_MEDIA_KEYS) {
    if (source[key] !== undefined) {
      if (stableSerialize(source[key]) !== stableSerialize(target[key])) {
        tracker.imagesUpdated += 1;
      }
      target[key] = deepClone(source[key]);
    }
  }
}

function syncSharedScalarAndUrlFields(source: PlainRecord, target: PlainRecord): void {
  for (const key of SHARED_CONFIG_KEYS) {
    if (source[key] !== undefined) {
      target[key] = deepClone(source[key]);
    }
  }

  for (const key of URL_KEYS) {
    const srcUrl = source[key];
    if (typeof srcUrl !== 'string') continue;
    const tgtUrl = target[key];
    if (isExternalUrl(srcUrl) || isEmptyString(tgtUrl)) {
      target[key] = srcUrl;
    }
    // Preserve existing target URLs (especially localized /en/... routes)
  }
}

function resolveItemLabel(item: PlainRecord, fallback: string): string {
  for (const key of ['title', 'name', 'label', 'year', 'tag']) {
    const val = item[key];
    if (typeof val === 'string' && val.trim()) {
      const plain = val.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (plain) return plain.slice(0, 80);
    }
  }
  return fallback;
}

function isPureBrandLogoItem(sectionKey: string, item: PlainRecord): boolean {
  if (!BRAND_ONLY_SECTIONS.has(sectionKey)) return false;
  return isEmptyString(item.title) && isEmptyString(item.description) && isEmptyString(item.label);
}

const TEXT_ALIAS_PEER: Record<string, readonly string[]> = {
  sub: ['subtitle'],
  subtitle: ['sub'],
  desc: ['description'],
  description: ['desc'],
  badge: ['tag', 'eyebrow'],
  tag: ['badge', 'eyebrow'],
  eyebrow: ['badge', 'tag'],
};

function hasTextAliasOnTarget(target: PlainRecord, key: string): boolean {
  const peers = TEXT_ALIAS_PEER[key];
  if (!peers) return false;
  return peers.some((peer) => !isEmptyString(target[peer]));
}

function mergeCollectionItem(
  sectionKey: string,
  collectionKey: string,
  sourceItem: PlainRecord,
  targetItem: PlainRecord,
  tracker: SyncTracker
): PlainRecord {
  const merged = deepClone(targetItem);

  syncMediaFields(sourceItem, merged, tracker);
  syncSharedScalarAndUrlFields(sourceItem, merged);

  if (collectionKey === 'milestones' && sourceItem.year !== undefined) {
    merged.year = deepClone(sourceItem.year);
  }

  if (collectionKey === 'items') {
    if (sourceItem.value !== undefined && (sectionKey === 'home.stats' || isNumericStatValue(sourceItem.value))) {
      merged.value = deepClone(sourceItem.value);
    }
    if (sourceItem.suffix !== undefined) {
      merged.suffix = deepClone(sourceItem.suffix);
    }
  }

  // Ensure id is preserved/aligned cleanly
  if (sourceItem.id !== undefined && isEmptyString(merged.id)) {
    merged.id = deepClone(sourceItem.id);
  }

  // Fallback-copy missing localized fields only when target has neither the field nor an equivalent alias
  for (const [key, value] of Object.entries(sourceItem)) {
    if (merged[key] === undefined && value !== undefined && !hasTextAliasOnTarget(merged, key)) {
      merged[key] = deepClone(value);
    }
  }

  return merged;
}

function mergeCollectionArray(
  sectionKey: string,
  collectionKey: string,
  sourceArr: unknown[],
  targetArr: unknown[],
  tracker: SyncTracker
): unknown[] {
  const usedTargetIndices = new Set<number>();

  const findTargetMatch = (srcItem: PlainRecord, srcIndex: number): number => {
    const srcId = typeof srcItem.id === 'string' || typeof srcItem.id === 'number'
      ? String(srcItem.id).trim()
      : '';
    if (srcId) {
      const idMatchIdx = targetArr.findIndex(
        (tgt, idx) =>
          !usedTargetIndices.has(idx) &&
          isPlainRecord(tgt) &&
          String(tgt.id ?? '').trim() === srcId
      );
      if (idMatchIdx !== -1) return idMatchIdx;
    }

    // Fallback to index match when ids are missing (slides, awards, offerings)
    if (!srcId && srcIndex < targetArr.length && !usedTargetIndices.has(srcIndex)) {
      const candidate = targetArr[srcIndex];
      if (isPlainRecord(candidate) && isEmptyString(candidate.id)) {
        return srcIndex;
      }
    }

    // Secondary fallback: if source has id (or target had no ids), match by index when unused
    if (srcIndex < targetArr.length && !usedTargetIndices.has(srcIndex)) {
      const candidate = targetArr[srcIndex];
      if (isPlainRecord(candidate)) {
        const tgtId = String(candidate.id ?? '').trim();
        if (!tgtId || !srcId) {
          return srcIndex;
        }
      }
    }

    return -1;
  };

  const mergedArr: unknown[] = sourceArr.map((srcItem, idx) => {
    if (!isPlainRecord(srcItem)) {
      return deepClone(srcItem);
    }

    const matchIdx = findTargetMatch(srcItem, idx);
    if (matchIdx !== -1) {
      usedTargetIndices.add(matchIdx);
      const tgtItem = targetArr[matchIdx];
      if (isPlainRecord(tgtItem)) {
        return mergeCollectionItem(sectionKey, collectionKey, srcItem, tgtItem, tracker);
      }
    }

    // New item added on source that did not exist on target
    tracker.itemsAdded += 1;
    if (collectionKey === 'activities' || !isPureBrandLogoItem(sectionKey, srcItem)) {
      const fallbackName =
        collectionKey === 'slides' ? `Slide ${idx + 1}` : `${collectionKey} #${idx + 1}`;
      tracker.untranslatedItems.push({
        sectionKey,
        label: resolveItemLabel(srcItem, fallbackName),
      });
    }
    return deepClone(srcItem);
  });

  const unmatchedTargetCount = targetArr.length - usedTargetIndices.size;
  if (unmatchedTargetCount > 0) {
    tracker.itemsRemoved += unmatchedTargetCount;
  }

  return mergedArr;
}

function mergeSectionConfig(
  sectionKey: string,
  sourceConfig: PlainRecord,
  targetConfig: PlainRecord,
  tracker: SyncTracker
): PlainRecord {
  const merged = deepClone(targetConfig);

  syncMediaFields(sourceConfig, merged, tracker);
  syncSharedScalarAndUrlFields(sourceConfig, merged);

  for (const key of COLLECTION_KEYS) {
    if (Array.isArray(sourceConfig[key])) {
      const targetArr = Array.isArray(targetConfig[key]) ? targetConfig[key] : [];
      merged[key] = mergeCollectionArray(
        sectionKey,
        key,
        sourceConfig[key],
        targetArr,
        tracker
      );
    }
  }

  return merged;
}

/**
 * Pure merge engine syncing language-neutral media, ordering, visibility, numeric stats,
 * and dynamic data source configs from a source locale page (typically VI) to a target
 * locale page (typically EN) while preserving all existing target translations and SEO.
 */
export function mergePageStructureAndMedia(
  sourceSections: StaticPageSectionItem[],
  targetSections: StaticPageSectionItem[]
): LocaleMergeResult {
  const tracker: SyncTracker = {
    imagesUpdated: 0,
    itemsAdded: 0,
    itemsRemoved: 0,
    untranslatedItems: [],
  };

  const sortedSource = [...sourceSections].sort((a, b) => a.position - b.position);
  const targetByKey = new Map<string, StaticPageSectionItem>();
  for (const sec of targetSections) {
    targetByKey.set(sec.sectionKey, sec);
  }

  const matchedKeys = new Set<string>();
  const mergedSections: SaveDraftSectionInput[] = [];
  let sectionsUpdated = 0;

  sortedSource.forEach((srcSec, idx) => {
    const position = idx + 1;
    const tgtSec = targetByKey.get(srcSec.sectionKey);

    if (!tgtSec) {
      sectionsUpdated += 1;
      tracker.untranslatedItems.push({
        sectionKey: srcSec.sectionKey,
        label: srcSec.sectionKey,
      });
      mergedSections.push({
        sectionKey: srcSec.sectionKey,
        sectionType: srcSec.sectionType,
        position,
        config: deepClone(srcSec.config ?? {}),
        references: normalizeReferences(srcSec.references),
      });
      return;
    }

    matchedKeys.add(srcSec.sectionKey);
    const mergedConfig = mergeSectionConfig(
      srcSec.sectionKey,
      srcSec.config ?? {},
      tgtSec.config ?? {},
      tracker
    );
    const mergedRefs =
      srcSec.references !== undefined
        ? normalizeReferences(srcSec.references)
        : normalizeReferences(tgtSec.references);

    const beforeComparable = stableSerialize({
      position: tgtSec.position,
      sectionType: tgtSec.sectionType,
      config: tgtSec.config ?? {},
      references: normalizeReferences(tgtSec.references) ?? [],
    });
    const afterComparable = stableSerialize({
      position,
      sectionType: srcSec.sectionType || tgtSec.sectionType,
      config: mergedConfig,
      references: mergedRefs ?? [],
    });

    if (beforeComparable !== afterComparable) {
      sectionsUpdated += 1;
    }

    mergedSections.push({
      sectionKey: srcSec.sectionKey,
      sectionType: srcSec.sectionType || tgtSec.sectionType,
      position,
      config: mergedConfig,
      references: mergedRefs,
    });
  });

  // Defensively retain any target-only sections at the end without altering their text
  for (const tgtSec of targetSections) {
    if (!matchedKeys.has(tgtSec.sectionKey)) {
      mergedSections.push({
        sectionKey: tgtSec.sectionKey,
        sectionType: tgtSec.sectionType,
        position: mergedSections.length + 1,
        config: deepClone(tgtSec.config ?? {}),
        references: normalizeReferences(tgtSec.references),
      });
    }
  }

  return {
    sections: mergedSections,
    stats: {
      sectionsUpdated,
      imagesUpdated: tracker.imagesUpdated,
      itemsAdded: tracker.itemsAdded,
      itemsRemoved: tracker.itemsRemoved,
      untranslatedItems: tracker.untranslatedItems,
      hasChanges: sectionsUpdated > 0,
    },
  };
}
