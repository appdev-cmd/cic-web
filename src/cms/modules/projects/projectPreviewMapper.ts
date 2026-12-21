import type { ProjectDetailViewModel, ProjectListItemViewModel, ProjectRelationLink } from '@/features/projects/types';
import { parseProjectPageConfig } from '@/features/projects/domain/projectLayoutContract';
import { normalizeMediaUrl } from '@/shared/lib/rich-text-normalize';
import type { CmsProject, ProjectRelationOption } from './types';

function formatProjectPeriodText(project: CmsProject): string {
  if (!project.start_year) return 'Chưa cập nhật';
  if (project.is_ongoing) return `${project.start_year} - Hiện tại`;
  if (project.end_year && project.end_year !== project.start_year) {
    return `${project.start_year} - ${project.end_year}`;
  }
  return String(project.start_year);
}

function mapCmsProjectToListItem(project: CmsProject): ProjectListItemViewModel {
  return {
    id: String(project.id),
    title: project.title || 'Chưa có tiêu đề',
    slug: project.alias || `preview-${project.id}`,
    tagline: project.tagline || null,
    summary: project.summary || null,
    image: project.image ? normalizeMediaUrl(project.image) : null,
    sector: project.sector || 'Dự án CIC',
    solution: project.solution || 'Đang cập nhật',
    technologies: project.technologies || [],
    customerName: project.customer_name || 'Đang cập nhật',
    location: project.location || 'Đang cập nhật',
    startYear: project.start_year,
    endYear: project.end_year,
    isOngoing: Boolean(project.is_ongoing),
    isFeatured: Boolean(project.is_featured),
    timeDisplay: formatProjectPeriodText(project),
    layoutMode: project.layout_mode ?? 'classic',
  };
}

export function buildProjectPreviewViewModel(
  project: CmsProject,
  allProjects: readonly CmsProject[] = [],
  productOptions: readonly ProjectRelationOption[] = [],
  serviceOptions: readonly ProjectRelationOption[] = [],
): ProjectDetailViewModel {
  const productById = new Map(productOptions.map((opt) => [String(opt.id), opt]));
  const serviceById = new Map(serviceOptions.map((opt) => [String(opt.id), opt]));

  const linkedProducts: ProjectRelationLink[] = (project.products_related ?? [])
    .map((id) => productById.get(String(id)))
    .filter((opt): opt is ProjectRelationOption => Boolean(opt))
    .map((opt) => ({
      id: Number(opt.id) || String(opt.id),
      label: opt.label,
      view: 'products',
      subLabel: opt.subLabel || 'Giải pháp phần mềm CIC',
      image: opt.image ? normalizeMediaUrl(opt.image) : undefined,
    }));

  const linkedServices: ProjectRelationLink[] = (project.services_related ?? [])
    .map((id) => serviceById.get(String(id)))
    .filter((opt): opt is ProjectRelationOption => Boolean(opt))
    .map((opt) => ({
      id: String(opt.id),
      label: opt.label,
      view: 'services',
      subLabel: opt.subLabel || 'Dịch vụ CIC',
      image: opt.image ? normalizeMediaUrl(opt.image) : undefined,
    }));

  const explicitRelatedLinks = [...linkedProducts, ...linkedServices];
  const fallbackTechLinks: ProjectRelationLink[] = (project.technologies || []).map((tech, idx) => ({
    id: idx + 1,
    label: tech,
    view: 'products',
    subLabel: 'Giải pháp ứng dụng',
  }));

  const relatedProjects = allProjects
    .filter((item) => item.id !== project.id && Boolean(item.published))
    .sort((a, b) => {
      const aSame = a.sector && project.sector && a.sector === project.sector ? 0 : 1;
      const bSame = b.sector && project.sector && b.sector === project.sector ? 0 : 1;
      if (aSame !== bSame) return aSame - bSame;
      return (a.ordering || 999999) - (b.ordering || 999999);
    })
    .slice(0, 3)
    .map(mapCmsProjectToListItem);

  const baseItem = mapCmsProjectToListItem(project);

  return {
    ...baseItem,
    content: project.content || null,
    layoutConfig: parseProjectPageConfig(project.layout_config),
    seoTitle: project.seo_title || project.title || null,
    seoKeyword: project.seo_keyword || null,
    seoDescription: project.seo_description || project.summary || null,
    relatedLinks: explicitRelatedLinks.length > 0 ? explicitRelatedLinks : fallbackTechLinks,
    relatedProjects,
  };
}
