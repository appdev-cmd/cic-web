import type { ProjectLayoutMode, ProjectPageConfig } from './domain/projectLayoutContract';

export type ProjectListItemViewModel = {
  id: string;
  title: string;
  slug: string;
  tagline: string | null;
  summary: string | null;
  image: string | null;
  sector: string | null;
  solution: string | null;
  technologies: string[];
  customerName: string | null;
  location: string | null;
  startYear: number | null;
  endYear: number | null;
  isOngoing: boolean;
  isFeatured: boolean;
  timeDisplay: string;
  layoutMode?: ProjectLayoutMode;
};

export type ProjectRelationLink = {
  id: string | number;
  slug?: string;
  label: string;
  view: 'products' | 'services';
  subLabel?: string;
  image?: string;
};

export type ProjectDetailViewModel = ProjectListItemViewModel & {
  content: string | null;
  layoutConfig?: ProjectPageConfig | null;
  seoTitle: string | null;
  seoKeyword: string | null;
  seoDescription: string | null;
  relatedLinks: ProjectRelationLink[];
  relatedProjects: ProjectListItemViewModel[];
};

// Legacy compatibility
export type ProjectViewModel = ProjectListItemViewModel;
