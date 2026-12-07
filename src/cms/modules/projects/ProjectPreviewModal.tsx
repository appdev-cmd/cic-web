'use client';

import React, { useMemo } from 'react';
import { ProjectDetailRuntimeView } from '@/web/features/projects/ProjectDetailRuntimeView';
import { CmsWebsitePreviewDialog } from '../../components/CmsWebsitePreviewDialog';
import { buildProjectPreviewViewModel } from './projectPreviewMapper';
import type { CmsProject, ProjectRelationOption } from './types';

interface Props {
  project: CmsProject | null;
  allProjects?: CmsProject[];
  productOptions?: ProjectRelationOption[];
  serviceOptions?: ProjectRelationOption[];
  onClose: () => void;
}

export const ProjectPreviewModal: React.FC<Props> = ({
  project,
  allProjects = [],
  productOptions = [],
  serviceOptions = [],
  onClose,
}) => {
  const previewViewModel = useMemo(
    () =>
      project
        ? buildProjectPreviewViewModel(project, allProjects, productOptions, serviceOptions)
        : null,
    [project, allProjects, productOptions, serviceOptions],
  );

  return (
    <CmsWebsitePreviewDialog
      isOpen={Boolean(previewViewModel)}
      title="Xem trước trên Website"
      subtitle={project ? `/du-an/${project.alias || project.id}` : undefined}
      ariaLabel="Xem trước dự án"
      view="projects"
      onClose={onClose}
    >
      {previewViewModel && <ProjectDetailRuntimeView project={previewViewModel} />}
    </CmsWebsitePreviewDialog>
  );
};
