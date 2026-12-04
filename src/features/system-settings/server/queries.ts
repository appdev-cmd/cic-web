import 'server-only';
import { cache } from 'react';
import { unstable_cache, revalidateTag } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import { APPROVED_SETTINGS_BY_KEY, APPROVED_SETTINGS_MANIFEST } from '../domain/settingsManifest';
import type { CmsBranch, CmsSettingsData, PublicSystemSettings, SettingsLocale } from '../domain/model';

const SETTING_LABELS: Record<string, string> = {
  // 1. Thương hiệu
  site_name: 'Tên website',
  main_title: 'Hậu tố tiêu đề trang',
  logo: 'Logo giao diện sáng',
  logo_white: 'Logo giao diện tối',
  favicon: 'Biểu tượng trang (Favicon)',

  // 2. SEO mặc định
  title: 'Tiêu đề trang mặc định (Meta Title)',
  meta_des: 'Mô tả trang mặc định (Meta Description)',
  meta_key: 'Từ khóa tìm kiếm (Meta Keywords)',
  og_image: 'Ảnh đại diện khi chia sẻ mạng xã hội',
  robots_txt: 'Cấu hình Robots.txt',

  // 3. Doanh nghiệp & liên hệ
  legal_name: 'Tên doanh nghiệp / Pháp nhân',
  tax_id: 'Mã số thuế (MST)',
  tel: 'Hotline chính',
  tel2: 'Hotline kỹ thuật / CSKH',
  admin_name: 'Người phụ trách quản trị',
  admin_email: 'Email nhận thông báo hệ thống',
  public_email: 'Email liên hệ công khai',
  domain: 'Địa chỉ tên miền chính',
  address: 'Địa chỉ trụ sở chính',

  // 4. Chân trang & mạng xã hội
  footer_bottom: 'Thông tin bản quyền chân trang',
  zalo_url: 'Đường dẫn Zalo OA',
  facebook: 'Trang Facebook Fanpage',
  linkedin_url: 'Trang LinkedIn doanh nghiệp',
  youtube: 'Kênh YouTube chính thức',
  twitter: 'Tài khoản Twitter / X',
  bct_badge_url: 'Chứng nhận Bộ Công Thương',

  // 5. Đo lường & tiếp thị
  google_analytics: 'Google Analytics 4 (GA4 ID)',
  gtm_id: 'Google Tag Manager (GTM ID)',
  google_ads_id: 'Google Ads Conversion ID',
  meta_pixel_id: 'Meta Pixel ID (Facebook Pixel)',
  teamview: 'Đường dẫn hỗ trợ từ xa',
};

const SETTING_DESCRIPTIONS: Record<string, string> = {
  site_name: 'Tên hiển thị chính của website trên thanh tiêu đề và email gửi đi.',
  main_title: 'Phần tên thương hiệu được ghép ở cuối tiêu đề các trang con (ví dụ: | CIC Technology).',
  logo: 'Logo phiên bản màu chuẩn hiển thị trên nền sáng (dùng chung cho cả Tiếng Việt & English).',
  logo_white: 'Logo phiên bản sáng màu hiển thị trên nền tối (dùng chung cho cả Tiếng Việt & English).',
  favicon: 'Biểu tượng nhỏ hiển thị trên tab trình duyệt (.ico hoặc .png 32x32 / 48x48).',
  title: 'Tiêu đề mặc định khi các trang con chưa cấu hình tiêu đề riêng.',
  meta_des: 'Đoạn mô tả ngắn hiển thị trên kết quả tìm kiếm Google (khuyên dùng 150-160 ký tự).',
  meta_key: 'Các từ khóa tìm kiếm chính của website, phân tách bởi dấu phẩy.',
  og_image: 'Hình ảnh mặc định khi gửi link qua Zalo, Facebook, LinkedIn (chuẩn 1200x630px).',
  robots_txt: 'Tập tin điều hướng công cụ tìm kiếm thu thập dữ liệu (Robots.txt).',
  legal_name: 'Tên công ty đầy đủ theo Giấy phép Đăng ký Kinh doanh.',
  tax_id: 'Mã số thuế của doanh nghiệp hiển thị tại chân trang.',
  tel: 'Số hotline hiển thị ở đầu trang và nút gọi nhanh.',
  tel2: 'Số điện thoại hỗ trợ kỹ thuật hoặc tư vấn dịch vụ.',
  admin_name: 'Họ tên cán bộ phụ trách quản trị website.',
  admin_email: 'Email nhận thông báo khi có khách hàng gửi liên hệ hoặc đăng ký.',
  public_email: 'Email hiển thị công khai cho khách hàng liên hệ.',
  domain: 'Địa chỉ website chính thức (ví dụ: https://www.cic.com.vn). Phiên bản tiếng Anh tự dùng hậu tố /en.',
  address: 'Địa chỉ trụ sở doanh nghiệp hiển thị ở chân trang.',
  footer_bottom: 'Nội dung bản quyền ở chân trang website (hỗ trợ văn bản và định dạng).',
  zalo_url: 'Đường dẫn mở chat Zalo Official Account của công ty.',
  facebook: 'Đường dẫn tới trang Fanpage Facebook chính thức.',
  linkedin_url: 'Đường dẫn tới trang LinkedIn doanh nghiệp.',
  youtube: 'Đường dẫn tới kênh YouTube của công ty.',
  twitter: 'Đường dẫn tới tài khoản mạng xã hội Twitter / X.',
  bct_badge_url: 'Đường dẫn xác thực Đã Thông Báo / Đã Đăng Ký với Bộ Công Thương.',
  google_analytics: 'Mã theo dõi lượt truy cập Google Analytics 4 (định dạng G-XXXXXXXXXX, áp dụng toàn site).',
  gtm_id: 'Mã vùng chứa Google Tag Manager (định dạng GTM-XXXXXXX, áp dụng toàn site).',
  google_ads_id: 'Mã đo lường chuyển đổi Google Ads (định dạng AW-XXXXXXXXX).',
  meta_pixel_id: 'Mã đo lường chuyển đổi Facebook / Meta Pixel.',
  teamview: 'Đường dẫn tải hoặc kết nối hỗ trợ kỹ thuật trực tuyến.',
};

const mapBranch = (row: Record<string, unknown>): CmsBranch => ({
  id: String(row.id),
  code: String(row.code ?? ''),
  name: String(row.name ?? ''),
  address: String(row.address ?? ''),
  phone: String(row.phone ?? ''),
  email: String(row.email ?? ''),
  fax: String(row.fax ?? ''),
  workingHours: String(row.working_hours ?? ''),
  mapEmbedUrl: String(row.map_embed_url ?? ''),
  mapSearchQuery: String(row.map_search_query ?? ''),
  isHeadOffice: Boolean(row.is_head_office),
  published: Boolean(row.published),
  ordering: Number(row.ordering ?? 0),
});

export async function getCmsSystemSettingsData(): Promise<CmsSettingsData> {
  const sql = getPostgresClient();
  const keys = APPROVED_SETTINGS_MANIFEST.map((item) => item.key);
  const [rows, branches] = await Promise.all([
    sql`SELECT name, value, value_en FROM cic_config WHERE lower(btrim(name)) IN ${sql(keys)} ORDER BY ordering NULLS LAST, id`,
    sql`SELECT id, workspace, code, name, address, phone, email, fax, working_hours, map_embed_url, map_search_query, is_head_office, published, ordering FROM cic_branches ORDER BY workspace, ordering, id`,
  ]);

  const rowMap = new Map(
    rows.map((row) => [String(row.name).trim().toLowerCase(), row] as const),
  );

  const settings = APPROVED_SETTINGS_MANIFEST.map((item) => {
    const row = rowMap.get(item.key);
    const viValue = String(row?.value ?? '');
    const enValue = item.bilingual ? String(row?.value_en ?? '') : viValue;
    return {
      key: item.key,
      label: SETTING_LABELS[item.key] ?? item.key,
      description: SETTING_DESCRIPTIONS[item.key] ?? `Cấu hình ${SETTING_LABELS[item.key] ?? item.key}.`,
      group: item.group,
      type: item.type,
      bilingual: item.bilingual,
      value: viValue,
      valueEn: enValue,
      publicReadable: item.publicReadable,
      maxLength: item.validation.maxLength,
    };
  });

  const siteName = String(rowMap.get('site_name')?.value ?? '').trim() || 'CIC Technology';
  const domain = String(rowMap.get('domain')?.value ?? '').trim() || 'https://www.cic.com.vn';

  return {
    siteName,
    domain,
    settings,
    branches: {
      vi: branches.filter((row) => row.workspace === 'vi').map(mapBranch),
      en: branches.filter((row) => row.workspace === 'en').map(mapBranch),
    },
  };
}

type SettingsCacheStore = {
  vi?: { data: PublicSystemSettings; exp: number };
  en?: { data: PublicSystemSettings; exp: number };
  inFlight?: Promise<void> | null;
};

declare global {
  var __cicPublicSettingsCache: SettingsCacheStore | undefined;
}

const settingsStore: SettingsCacheStore =
  globalThis.__cicPublicSettingsCache ?? (globalThis.__cicPublicSettingsCache = {});

const FALLBACK_PUBLIC_SETTINGS: PublicSystemSettings = {
  values: {
    site_name: 'CIC Technology',
    main_title: 'CIC',
    title: 'CIC Technology — Đối tác công nghệ chiến lược',
    logo: '/LOGO - 1990-08.png',
    logo_white: '/LOGO - 1990-08.png',
  },
  branches: [],
};

export function invalidatePublicSystemSettingsCache() {
  delete settingsStore.vi;
  delete settingsStore.en;
  try {
    revalidateTag('public-system-settings', 'max');
  } catch {
    // Ignore outside request/action context
  }
}

const fetchBothPublicSystemSettings = unstable_cache(
  async (): Promise<{ vi: PublicSystemSettings; en: PublicSystemSettings }> => {
    const sql = getPostgresClient();
    const allKeys = Array.from(
      new Set(
        APPROVED_SETTINGS_MANIFEST.filter((item) => item.publicReadable).map((item) => item.key),
      ),
    );
    const [rows, branches] = await Promise.all([
      sql`SELECT name, value, value_en FROM cic_config WHERE published IS TRUE AND lower(btrim(name)) IN ${sql(allKeys)} ORDER BY ordering NULLS LAST, id`,
      sql`SELECT id, workspace, code, name, address, phone, email, fax, working_hours, map_embed_url, map_search_query, is_head_office, published, ordering FROM cic_branches WHERE published IS TRUE ORDER BY ordering, id`,
    ]);

    const viValues: Record<string, string> = {};
    const enValues: Record<string, string> = {};

    for (const row of rows) {
      const key = String(row.name).trim().toLowerCase();
      const def = APPROVED_SETTINGS_BY_KEY.get(key);
      const viVal = String(row.value ?? '');
      // Global keys always share the canonical `value` across both locales;
      // bilingual keys prefer `value_en` on EN and fall back to `value` if empty.
      const enVal = def?.bilingual ? String(row.value_en ?? '').trim() || viVal : viVal;
      viValues[key] = viVal;
      enValues[key] = enVal;
    }

    return {
      vi: {
        values: viValues,
        branches: branches.filter((b) => b.workspace === 'vi').map(mapBranch),
      },
      en: {
        values: enValues,
        branches: branches.filter((b) => b.workspace === 'en').map(mapBranch),
      },
    };
  },
  ['public-system-settings-v2'],
  { revalidate: 120, tags: ['public-system-settings'] },
);

const loadBothPublicSystemSettings = async (): Promise<void> => {
  const result = await fetchBothPublicSystemSettings();
  const exp = Date.now() + 120_000;
  settingsStore.vi = { data: result.vi, exp };
  settingsStore.en = { data: result.en, exp };
};

const queryPublicSystemSettings = async (locale: SettingsLocale): Promise<PublicSystemSettings> => {
  const now = Date.now();
  const cached = settingsStore[locale];
  if (cached && cached.exp > now) {
    return cached.data;
  }
  try {
    if (!settingsStore.inFlight) {
      settingsStore.inFlight = loadBothPublicSystemSettings().finally(() => {
        settingsStore.inFlight = null;
      });
    }
    await settingsStore.inFlight;
    return settingsStore[locale]?.data ?? FALLBACK_PUBLIC_SETTINGS;
  } catch (err) {
    console.error('[getPublicSystemSettings fallback]:', err);
    return settingsStore[locale]?.data ?? FALLBACK_PUBLIC_SETTINGS;
  }
};

/** Request/render-scoped deduplication + in-memory cache with in-flight promise sharing. */
export const getPublicSystemSettings = cache(queryPublicSystemSettings);
