import type { ReactNode } from 'react';
import {
  isCtaCmsPath,
  isCustomerRequestsCmsPath,
  isEmailTemplatesCmsPath,
  isFormsCmsPath,
  isFunctionSeoCmsPath,
  isMenuCmsPath,
  isNewsCategoryCmsPath,
  isNotificationsCmsPath,
  isProductApplicationCmsPath,
  isProductBrandCmsPath,
  isProductCategoryCmsPath,
  isProductTypeCmsPath,
  isSalesOwnerCmsPath,
  isStaticPagesCmsPath,
  resolveCmsModule,
} from '@/cms/routing';
import { renderCmsModuleContent } from '../../CmsFoundationRoute';

export const maxDuration = 30;

interface CmsCatchAllPageProps {
  params: Promise<{ path: string[] }>;
}

async function resolveLazyRoute(cmsPath: string): Promise<ReactNode | undefined> {
  if (isNotificationsCmsPath(cmsPath)) {
    const { NotificationsRoute } = await import('@/cms/modules/notifications/NotificationsRoute');
    return <NotificationsRoute />;
  }
  if (isFunctionSeoCmsPath(cmsPath)) {
    const { FunctionSeoRoute } = await import('@/cms/modules/function_seo/FunctionSeoRoute');
    return <FunctionSeoRoute />;
  }
  if (isMenuCmsPath(cmsPath)) {
    const { MenuRoute } = await import('@/cms/modules/menu/MenuRoute');
    return <MenuRoute />;
  }
  if (isStaticPagesCmsPath(cmsPath)) {
    const { StaticPagesRoute } = await import('@/cms/modules/static_pages/StaticPagesRoute');
    return <StaticPagesRoute />;
  }
  if (isNewsCategoryCmsPath(cmsPath)) {
    const { NewsCategoriesRoute } = await import('@/cms/modules/news_categories/NewsCategoriesRoute');
    return <NewsCategoriesRoute />;
  }
  if (cmsPath === '/cms/articles' || cmsPath === '/cms/news' || cmsPath.startsWith('/cms/news/')) {
    const { NewsRoute } = await import('@/cms/modules/news/NewsRoute');
    return <NewsRoute />;
  }
  if (isProductCategoryCmsPath(cmsPath)) {
    const { ProductCategoriesRoute } = await import('@/cms/modules/product_categories/ProductCategoriesRoute');
    return <ProductCategoriesRoute />;
  }
  if (isProductBrandCmsPath(cmsPath)) {
    const { ProductBrandsRoute } = await import('@/cms/modules/product_brands/ProductBrandsRoute');
    return <ProductBrandsRoute />;
  }
  if (isProductApplicationCmsPath(cmsPath)) {
    const { ProductApplicationsRoute } = await import('@/cms/modules/product_applications/ProductApplicationsRoute');
    return <ProductApplicationsRoute />;
  }
  if (isProductTypeCmsPath(cmsPath)) {
    const { ProductTypesRoute } = await import('@/cms/modules/product_types/ProductTypesRoute');
    return <ProductTypesRoute />;
  }
  if (isSalesOwnerCmsPath(cmsPath)) {
    const { SalesOwnersRoute } = await import('@/cms/modules/sales_owners/SalesOwnersRoute');
    return <SalesOwnersRoute />;
  }
  if (cmsPath === '/cms/products' || cmsPath === '/cms/catalog' || cmsPath.startsWith('/cms/products/')) {
    const { ProductsRoute } = await import('@/cms/modules/products/ProductsRoute');
    return <ProductsRoute />;
  }
  if (cmsPath === '/cms/services' || cmsPath.startsWith('/cms/services/')) {
    const { ServicesRoute } = await import('@/cms/modules/services/ServicesRoute');
    return <ServicesRoute />;
  }
  if (cmsPath === '/cms/events' || cmsPath.startsWith('/cms/events/')) {
    const { EventsRoute } = await import('@/cms/modules/events/EventsRoute');
    return <EventsRoute />;
  }
  if (cmsPath === '/cms/projects' || cmsPath.startsWith('/cms/projects/')) {
    const { ProjectsRoute } = await import('@/cms/modules/projects/ProjectsRoute');
    return <ProjectsRoute />;
  }
  if (isEmailTemplatesCmsPath(cmsPath)) {
    const { EmailTemplatesRoute } = await import('@/cms/modules/email_templates/EmailTemplatesRoute');
    return <EmailTemplatesRoute />;
  }
  if (isCustomerRequestsCmsPath(cmsPath)) {
    const { CustomerRequestsRoute } = await import('@/cms/modules/customer_interaction/customer_requests/CustomerRequestsRoute');
    return <CustomerRequestsRoute />;
  }
  if (isFormsCmsPath(cmsPath)) {
    const { FormsRoute } = await import('@/cms/modules/customer_interaction/forms/FormsRoute');
    return <FormsRoute />;
  }
  if (isCtaCmsPath(cmsPath)) {
    const { CtaRoute } = await import('@/cms/modules/customer_interaction/cta/CtaRoute');
    return <CtaRoute />;
  }
  return undefined;
}

export default async function CmsCatchAllPage({ params }: CmsCatchAllPageProps) {
  const { path } = await params;
  const cmsPath = `/cms/${path.join('/')}`;
  const moduleContent = await resolveLazyRoute(cmsPath);
  return renderCmsModuleContent(resolveCmsModule(cmsPath), cmsPath, moduleContent);
}
