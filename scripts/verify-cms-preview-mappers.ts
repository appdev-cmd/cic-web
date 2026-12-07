/**
 * CMS Preview Mappers Verification Suite
 * Ensures Service, Event, Project, and Product preview mappers wire real DB records,
 * preserve explicit selection order, exclude self/unpublished/deleted items,
 * and normalize legacy media URLs without falling back to static mocks.
 */

import { buildServicePreviewContext } from '../src/cms/modules/services/servicePreviewMapper';
import { buildEventPreviewContext } from '../src/cms/modules/events/eventPreviewMapper';
import { buildProjectPreviewViewModel } from '../src/cms/modules/projects/projectPreviewMapper';
import { buildProductPreviewContext } from '../src/cms/modules/products/productPreviewMapper';
import type { ServiceItem } from '../src/cms/modules/services/types';
import type { EventItem, RelatedProductItem } from '../src/cms/modules/events/types';
import type { CmsProject } from '../src/cms/modules/projects/types';
import type { CmsProductListItem, ProductItem } from '../src/cms/modules/products/types';

let passed = 0;

function assert(condition: boolean, message: string): void {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`✅ PASSED: ${message}`);
}

function makeService(overrides: Partial<ServiceItem>): ServiceItem {
  return {
    id: '14',
    title: 'Dịch vụ mẫu',
    slug: 'dich-vu-mau',
    summary: 'Tóm tắt',
    description: '<p>Nội dung</p>',
    thumbnail_url: 'upload_images/s14.jpg',
    meta_title: '',
    meta_description: '',
    meta_keywords: '',
    editorial_status: 'published',
    display_order: 1,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    related_product_ids: [],
    ...overrides,
  };
}

function makeEvent(overrides: Partial<EventItem>): EventItem {
  return {
    id: '10',
    title: 'Sự kiện chính',
    alias: 'su-kien-chinh',
    summary: 'Tóm tắt',
    content: '<p>Nội dung</p>',
    image: '/images/ev.jpg',
    time_event: '2026-12-20T08:30:00+07:00',
    end_time: '2026-12-20T17:00:00+07:00',
    place: 'Hà Nội',
    specific_time: '08:30 - 17:00',
    chu_de: 'BIM',
    link_dangky: '',
    editorial_status: 'published',
    published: true,
    is_hot: false,
    show_in_home: true,
    ordering: 1,
    event_related: [],
    news_related: [],
    products_related: [],
    seo_title: '',
    seo_keyword: '',
    seo_description: '',
    created_time: '2026-01-01T00:00:00Z',
    updated_time: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeProject(overrides: Partial<CmsProject>): CmsProject {
  return {
    id: '100',
    title: 'Dự án chính',
    alias: 'du-an-chinh',
    tagline: '',
    summary: 'Tóm tắt',
    content: '<p>Chi tiết</p>',
    sector: 'Hạ tầng giao thông',
    solution: 'BIM CDE',
    technologies: ['Revit', 'SIGNAX'],
    customer_name: 'Chủ đầu tư A',
    location: 'Hà Nội',
    start_year: 2024,
    end_year: 2026,
    is_ongoing: false,
    image: 'upload_images/p100.jpg',
    products_related: [],
    services_related: [],
    is_featured: true,
    published: true,
    ordering: 1,
    seo_title: '',
    seo_keyword: '',
    seo_description: '',
    created_time: '2026-01-01T00:00:00Z',
    updated_time: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function run(): void {
  console.log('=== Running CMS Preview Mappers Verification ===\n');

  // 1. Service preview mapper
  const sSelf = makeService({ id: '14', title: 'Kiểm kê KNK', related_product_ids: ['202', '201'] });
  const sOtherPub = makeService({ id: '15', title: 'Tư vấn BIM' });
  const sDraft = makeService({ id: '16', title: 'Nháp chưa xuất bản', editorial_status: 'draft' });
  const sDeleted = makeService({ id: '17', title: 'Đã xóa', is_deleted: true });
  const svcCtx = buildServicePreviewContext(
    sSelf,
    [sSelf, sOtherPub, sDraft, sDeleted],
    [
      { id: '201', label: 'Phần mềm A', image: 'upload_images/pa.png', published: true },
      { id: '202', label: 'Phần mềm B', image: '/banner_hero/pb.png', published: true },
      { id: '203', label: 'Sản phẩm nháp', image: '', published: false },
    ],
  );
  assert(
    svcCtx.services.length === 2 &&
      svcCtx.services[0]?.id === '14' &&
      svcCtx.services[1]?.id === '15',
    'Service mapper keeps self + published peers and excludes draft/deleted/duplicate self',
  );
  assert(
    svcCtx.previewService.image === 'https://www.cic.com.vn/upload_images/s14.jpg' &&
      svcCtx.previewService.relatedProductIds?.join(',') === '202,201',
    'Service mapper normalizes thumbnail URL and maps relatedProductIds',
  );
  assert(
    svcCtx.products.length === 2 &&
      svcCtx.products[0]?.img === 'https://www.cic.com.vn/upload_images/pa.png',
    'Service mapper filters unpublished products and normalizes images',
  );

  // 2. Event preview mapper
  const evSelf = makeEvent({
    id: '10',
    event_related: ['12', '11'],
    products_related: ['302'],
  });
  const ev11 = makeEvent({ id: '11', title: 'Sự kiện 11' });
  const ev12 = makeEvent({ id: '12', title: 'Sự kiện 12' });
  const evDraft = makeEvent({ id: '13', title: 'Sự kiện nháp', published: false, editorial_status: 'draft' });
  const evProducts: RelatedProductItem[] = [
    { id: '301', name: 'SP 301', code: '301', image: '/images/301.png' },
    { id: '302', name: 'SP 302', code: '302', image: 'upload_images/302.png' },
  ];
  const evCtx = buildEventPreviewContext(evSelf, [evSelf, ev11, ev12, evDraft], evProducts);
  assert(
    evCtx.events.map((e) => e.id).join(',') === '10,12,11',
    'Event mapper prioritizes explicitly linked event_related in exact order and excludes draft',
  );
  assert(
    evCtx.products.length === 1 &&
      evCtx.products[0]?.id === 302 &&
      evCtx.products[0]?.img === 'https://www.cic.com.vn/upload_images/302.png',
    'Event mapper selects linked products_related and normalizes media URLs',
  );

  // 3. Project preview mapper
  const projSelf = makeProject({
    id: '100',
    sector: 'Giao thông',
    products_related: ['501'],
    services_related: ['14'],
  });
  const projSameSector = makeProject({ id: '101', title: 'DA cùng ngành', sector: 'Giao thông', ordering: 2 });
  const projOtherSector = makeProject({ id: '102', title: 'DA khác ngành', sector: 'Năng lượng', ordering: 1 });
  const projDraft = makeProject({ id: '103', title: 'DA nháp', published: false });
  const projVm = buildProjectPreviewViewModel(
    projSelf,
    [projSelf, projOtherSector, projSameSector, projDraft],
    [{ id: '501', label: 'PLAXIS 3D', subLabel: 'Bentley', image: 'upload_images/plaxis.png' }],
    [{ id: '14', label: 'Tư vấn KNK', image: 'upload_images/s14.jpg' }],
  );
  assert(
    projVm.relatedLinks.length === 2 &&
      projVm.relatedLinks[0]?.view === 'products' &&
      projVm.relatedLinks[0]?.label === 'PLAXIS 3D' &&
      projVm.relatedLinks[1]?.view === 'services' &&
      projVm.relatedLinks[1]?.label === 'Tư vấn KNK',
    'Project mapper resolves real products_related and services_related links',
  );
  assert(
    projVm.relatedProjects.map((p) => p.id).join(',') === '101,102',
    'Project mapper prioritizes same-sector published projects and excludes draft/self',
  );

  // 4. Product preview mapper
  const prodForm: ProductItem = {
    id: '400',
    sku: 'SKU-400',
    title: 'IDEA StatiCa',
    name: 'IDEA StatiCa',
    alias: 'idea-statica',
    short_description: 'Thiết kế liên kết thép',
    product_type: '1',
    category_id: '10',
    category_ids: ['10'],
    brand_id: '20',
    brand_name: 'IDEA StatiCa',
    application_areas: ['30'],
    price: 'Liên hệ',
    currency: 'VND',
    unit: 'License',
    origin: 'EU',
    warranty: '12 tháng',
    availability_signal: 'in_stock',
    image: '/images/idea.png',
    products_relates: ['402', '401'],
    editorial_status: 'published',
    updated_time: '2026-01-01T00:00:00Z',
  };
  const catalogList: CmsProductListItem[] = [
    {
      id: '400', title: 'IDEA StatiCa', name: 'IDEA StatiCa', sku: '400', alias: 'idea-statica',
      short_description: '', image: '', category_id: '10', brand_id: '20', product_type: '1',
      application_areas: [], editorial_status: 'published', published: true, updated_time: '',
    },
    {
      id: '401', title: 'ETABS', name: 'ETABS', sku: '401', alias: 'etabs',
      short_description: 'Kết cấu nhà cao tầng', image: 'upload_images/etabs.png', category_id: '10',
      brand_id: '21', product_type: '1', application_areas: ['30'], editorial_status: 'published', published: true, updated_time: '',
    },
    {
      id: '402', title: 'SAP2000', name: 'SAP2000', sku: '402', alias: 'sap2000',
      short_description: 'Phân tích kết cấu', image: 'upload_images/sap.png', category_id: '10',
      brand_id: '21', product_type: '1', application_areas: ['30'], editorial_status: 'published', published: true, updated_time: '',
    },
    {
      id: '403', title: '[Du lieu da bi xoa] Old', sku: '403', alias: 'old',
      short_description: '', image: '', category_id: '10', brand_id: '21', product_type: '1',
      application_areas: [], editorial_status: 'draft', published: false, updated_time: '',
    },
  ];
  const prodCtx = buildProductPreviewContext(prodForm, catalogList, {
    categories: [{ id: '10', name: 'Kết cấu', slug: 'ket-cau' }],
    brands: [{ id: '20', name: 'IDEA' }, { id: '21', name: 'CSI' }],
    applications: [{ id: '30', name: 'Nhà cao tầng' }] as never,
    productTypes: [{ id: '1', name: 'Phần mềm' }] as never,
  });
  assert(
    prodCtx.previewProduct.relatedProductIds?.join(',') === '402,401' &&
      prodCtx.products.map((p) => p.id).join(',') === '400,402,401',
    'Product mapper excludes duplicate self/deleted/draft and orders linked related products cleanly',
  );

  console.log(`\n🎉 ALL ${passed} CMS PREVIEW MAPPER ASSERTIONS PASSED!`);
}

run();
