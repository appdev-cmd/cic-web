import type { ContactPageModel } from '../page-content/models';

interface PublicBranchConfiguration {
  id: string;
  code: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  fax?: string;
  workingHours: string;
  mapEmbedUrl?: string;
  mapSearchQuery?: string;
  published: boolean;
  ordering: number;
}

/** 
 * DEPRECATED / SAFE_TO_REMOVE: 
 * Static fallback branches retained only when PostgreSQL database is unseeded or unreachable.
 * The primary source of truth is PostgreSQL `cic_branches` consumed via `getPublicSystemSettings('vi')`.
 */
export const demoPublicBranches: PublicBranchConfiguration[] = [
  {
    id: 'branch_hanoi',
    code: 'ha-noi',
    name: 'Trụ sở chính Hà Nội',
    address: 'Tầng 4, Tòa nhà VG Building, Số 235 Nguyễn Trãi, Phường Khương Đình, Hà Nội',
    phone: '(84-24) 39 761 381 - (84-24) 39 741 313',
    email: 'info@cic.com.vn',
    workingHours: 'Thứ 2 - Thứ 6: 08:00 - 17:00',
    mapSearchQuery: 'CIC Technology VG Building 235 Nguyen Trai Ha Noi',
    published: true,
    ordering: 0,
  },
  {
    id: 'branch_hcm',
    code: 'ho-chi-minh',
    name: 'Chi nhánh TP. Hồ Chí Minh',
    address: 'Số 36 Nguyễn Huy Lượng, Phường Bình Thạnh, Thành phố Hồ Chí Minh',
    phone: '088 645 2020 - (+84 28) 62899022 - (+84 28) 62899033',
    email: 'cichcm@cic.com.vn',
    workingHours: 'Thứ 2 - Thứ 6: 08:00 - 17:00',
    mapSearchQuery: '36 Nguyen Huy Luong Binh Thanh Ho Chi Minh City',
    published: true,
    ordering: 1,
  },
];

const demoPublicBranchesEn: PublicBranchConfiguration[] = [
  {
    id: 'branch_hanoi_en',
    code: 'hanoi-head-office',
    name: 'Hanoi Head Office',
    address: 'VG Building, No. 235 Nguyen Trai, Khuong Dinh Ward, Ha Noi',
    phone: '(+84 24) 39 761 381 / (+84 24) 39 741 313',
    email: 'info@cic.com.vn',
    workingHours: 'Mon - Fri: 08:00 - 17:00',
    mapSearchQuery: 'CIC Technology VG Building 235 Nguyen Trai Ha Noi',
    published: true,
    ordering: 0,
  },
  {
    id: 'branch_hcm_en',
    code: 'ho-chi-minh-branch',
    name: 'Ho Chi Minh Branch',
    address: 'No. 36 Nguyen Huy Luong, Binh Thanh Ward, Ho Chi Minh City',
    phone: '(+84 28) 628 99 022 / (+84 28) 628 99 033',
    email: 'cichcm@cic.com.vn',
    workingHours: 'Mon - Fri: 08:00 - 17:00',
    mapSearchQuery: '36 Nguyen Huy Luong Binh Thanh Ho Chi Minh City',
    published: true,
    ordering: 1,
  },
];

export function getPublicContactContentFromConfiguration(locale: 'vi' | 'en' = 'vi'): ContactPageModel {
  const sourceBranches = locale === 'en' ? demoPublicBranchesEn : demoPublicBranches;
  return {
    branches: {
      title: locale === 'vi' ? 'Bản đồ & Chi nhánh' : 'Locations & Offices',
      branches: sourceBranches
        .filter((branch) => branch.published)
        .sort((left, right) => left.ordering - right.ordering)
        .map((branch) => {
          const searchQuery = branch.mapSearchQuery || branch.address;
          return {
            id: branch.id,
            name: branch.name,
            address: branch.address,
            phone: branch.phone,
            email: branch.email,
            fax: branch.fax,
            workingHours: branch.workingHours,
            mapUrl: branch.mapEmbedUrl || `https://www.google.com/maps?q=${encodeURIComponent(searchQuery)}&output=embed`,
            searchQuery,
          };
        }),
    },
  };
}
