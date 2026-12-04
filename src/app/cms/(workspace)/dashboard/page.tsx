import { renderCmsModuleContent } from '../../CmsFoundationRoute';

export const maxDuration = 30;

export default async function CmsDashboardPage() {
  return renderCmsModuleContent('dashboard', '/cms/dashboard');
}
