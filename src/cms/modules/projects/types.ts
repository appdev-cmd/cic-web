import type { ProjectLayoutMode } from '@/features/projects/domain/projectLayoutContract';

export interface CmsProject {
  id: string;
  title: string;
  alias: string;
  tagline: string;
  summary: string;
  content: string;
  layout_mode?: ProjectLayoutMode;
  layout_config?: string;
  layout_config_en?: string;
  sector: string;
  solution: string;
  technologies: string[];
  customer_name: string;
  location: string;
  start_year: number | null;
  end_year: number | null;
  is_ongoing: boolean;
  image: string;
  products_related: string[];
  services_related: string[];
  is_featured: boolean;
  published: boolean;
  ordering: number;
  seo_title: string;
  seo_keyword: string;
  seo_description: string;
  title_en?: string;
  alias_en?: string;
  tagline_en?: string;
  summary_en?: string;
  content_en?: string;
  sector_en?: string;
  solution_en?: string;
  location_en?: string;
  seo_title_en?: string;
  seo_keyword_en?: string;
  seo_description_en?: string;
  created_time: string;
  updated_time: string;
}

export interface ProjectsModuleData {
  projects: CmsProject[];
  productOptions: ProjectRelationOption[];
  serviceOptions: ProjectRelationOption[];
}

export interface ProjectRelationOption {
  id: string;
  label: string;
  subLabel?: string;
  image?: string;
}
