export interface PageBuilderMediaSpec {
  /** Compact corner badge text, e.g. "1920×760 (~2.5:1)" */
  shortBadge: string;
  /** Extra-compact badge for small thumbnails, e.g. "~9:10 · 800×860" */
  compactBadge: string;
  ratio: string;
  recommendedSize: string;
  fit: 'cover' | 'contain';
  tip: string;
}

const HOME_HERO_SPEC: PageBuilderMediaSpec = {
  shortBadge: '1920×760 (~2.5:1)',
  compactBadge: '~2.5:1 · 1920×760',
  ratio: '~2.5:1',
  recommendedSize: '1920×760 px',
  fit: 'cover',
  tip: 'Ảnh nền phủ kín khung (cover). Chừa ~15% mép trên/dưới và đặt chủ thể lệch vùng giữa–phải.',
};

const HOME_ECOSYSTEM_SPEC: PageBuilderMediaSpec = {
  shortBadge: '1600×900 (16:9)',
  compactBadge: '16:9 · 1600×900',
  ratio: '16:9',
  recommendedSize: '1600×900 px',
  fit: 'cover',
  tip: 'Ảnh ngang tỉ lệ chuẩn 16:9 (cover) đặt phủ kín phần trên thẻ chi tiết, không có chữ đè lên ảnh.',
};

const AWARD_SPEC: PageBuilderMediaSpec = {
  shortBadge: '600×600 (1:1)',
  compactBadge: '1:1 · 600×600',
  ratio: '1:1',
  recommendedSize: '600×600 px',
  fit: 'contain',
  tip: 'Hiển thị nguyên khung (không cắt). Nên dùng ảnh PNG nền trong suốt hoặc nền trắng.',
};

const PARTNER_LOGO_SPEC: PageBuilderMediaSpec = {
  shortBadge: '360×120 (~3:1)',
  compactBadge: '3:1 · 360×120',
  ratio: '~3:1',
  recommendedSize: '360×120 px',
  fit: 'contain',
  tip: 'Logo ngang giữ nguyên khung (không cắt). Nên dùng PNG/SVG nền trong suốt, cắt sát viền.',
};

const ABOUT_HERO_SPEC: PageBuilderMediaSpec = {
  shortBadge: '1920×480 (~4:1)',
  compactBadge: '4:1 · 1920×480',
  ratio: '~4:1',
  recommendedSize: '1920×480 px',
  fit: 'cover',
  tip: 'Banner ngang rộng (~4:1, cover). Ảnh nền nên thoáng vùng giữa vì tiêu đề căn giữa.',
};

const ABOUT_STRATEGY_SPEC: PageBuilderMediaSpec = {
  shortBadge: '800×1000 (4:5)',
  compactBadge: '4:5 · 800×1000',
  ratio: '4:5',
  recommendedSize: '800×1000 px',
  fit: 'cover',
  tip: 'Khung ảnh dọc 4:5 (cover).',
};

const ABOUT_EXPERIENCE_SPEC: PageBuilderMediaSpec = {
  shortBadge: '1200×675 (16:9)',
  compactBadge: '16:9 · 1200×675',
  ratio: '16:9',
  recommendedSize: '1200×675 px',
  fit: 'cover',
  tip: 'Khung ảnh ngang 16:9 (cover).',
};

const ABOUT_BENTO_WIDE_SPEC: PageBuilderMediaSpec = {
  shortBadge: '1600×760 (~2:1)',
  compactBadge: '2:1 · 1600×760',
  ratio: '~2:1',
  recommendedSize: '1600×760 px',
  fit: 'cover',
  tip: 'Ô rộng Bento Grid (ngang ~2:1), ảnh phủ kín khung.',
};

const ABOUT_BENTO_SQUARE_SPEC: PageBuilderMediaSpec = {
  shortBadge: '900×900 (1:1)',
  compactBadge: '1:1 · 900×900',
  ratio: '1:1',
  recommendedSize: '900×900 px',
  fit: 'cover',
  tip: 'Ô vuông Bento Grid (1:1), ảnh phủ kín khung.',
};

const ABOUT_OFFERINGS_SPEC: PageBuilderMediaSpec = {
  shortBadge: '820×400 (~2:1)',
  compactBadge: '2:1 · 820×400',
  ratio: '~2:1',
  recommendedSize: '820×400 px',
  fit: 'cover',
  tip: 'Ảnh minh họa thẻ Sản phẩm & Dịch vụ tỉ lệ ngang ~2:1 (cover). Tránh chi tiết quan trọng ở góc dưới bên trái vì có khung biểu tượng nổi.',
};

export function getPageBuilderMediaSpec(
  sectionKey: string | undefined,
  path: Array<string | number> = []
): PageBuilderMediaSpec | null {
  if (!sectionKey) return null;

  switch (sectionKey) {
    case 'home.hero':
      return HOME_HERO_SPEC;
    case 'home.ecosystem':
      return HOME_ECOSYSTEM_SPEC;
    case 'home.awards':
    case 'about.awards':
      return AWARD_SPEC;
    case 'home.partners':
    case 'home.developed_software':
      return PARTNER_LOGO_SPEC;
    case 'about.partners': {
      const rootKey = path[0];
      if (rootKey === 'galleryImages' || rootKey === 'activities') {
        const slotIdx = Number(path[1]);
        return slotIdx === 0 || slotIdx === 3 ? ABOUT_BENTO_WIDE_SPEC : ABOUT_BENTO_SQUARE_SPEC;
      }
      return PARTNER_LOGO_SPEC;
    }
    case 'about.hero':
      return ABOUT_HERO_SPEC;
    case 'about.strategy':
      return ABOUT_STRATEGY_SPEC;
    case 'about.offerings':
      return ABOUT_OFFERINGS_SPEC;
    case 'about.experience':
      return ABOUT_EXPERIENCE_SPEC;
    default:
      return null;
  }
}
