import type { HomePartnerGroup, HomePartnerItemModel, HomePartnersModel } from './models';

export interface IndexedHomePartnerItem<T> {
  item: T;
  originalIndex: number;
}

export interface SplitHomePartnerRowsResult<T> {
  partnersRow: Array<IndexedHomePartnerItem<T>>;
  clientsRow: Array<IndexedHomePartnerItem<T>>;
}

export const DEFAULT_HOME_PARTNERS_ITEMS: readonly HomePartnerItemModel[] = [
  { id: "partner-autodesk", name: "Autodesk", logo: "/images/home/partners/autodesk.png", imageId: "/images/home/partners/autodesk.png", group: "partner" },
  { id: "partner-bentley-systems", name: "Bentley Systems", logo: "/images/home/partners/bentley-systems.png", imageId: "/images/home/partners/bentley-systems.png", group: "partner" },
  { id: "partner-csi", name: "CSI", logo: "/images/home/partners/csi.svg", imageId: "/images/home/partners/csi.svg", group: "partner" },
  { id: "partner-hexagon", name: "Hexagon", logo: "/images/home/partners/hexagon.png", imageId: "/images/home/partners/hexagon.png", group: "partner" },
  { id: "partner-ansys", name: "Ansys", logo: "/images/home/partners/ansys.png", imageId: "/images/home/partners/ansys.png", group: "partner" },
  { id: "partner-idea-statica", name: "IDEA StatiCa", logo: "/images/home/partners/idea-statica.png", imageId: "/images/home/partners/idea-statica.png", group: "partner" },
  { id: "partner-dnv", name: "DNV", logo: "/images/home/partners/dnv.png", imageId: "/images/home/partners/dnv.png", group: "partner" },
  { id: "partner-matterport", name: "Matterport", logo: "/images/home/partners/matterport.png", imageId: "/images/home/partners/matterport.png", group: "partner" },
  { id: "partner-gstarcad", name: "GstarCAD", logo: "/images/home/partners/gstarcad.png", imageId: "/images/home/partners/gstarcad.png", group: "partner" },
  { id: "partner-dji", name: "DJI", logo: "/images/home/partners/dji.png", imageId: "/images/home/partners/dji.png", group: "partner" },
  { id: "partner-ptv-group", name: "PTV Group", logo: "/images/home/partners/ptv-group.png", imageId: "/images/home/partners/ptv-group.png", group: "partner" },
  { id: "partner-zx-lidars", name: "ZX Lidars", logo: "/images/home/partners/zx-lidars.png", imageId: "/images/home/partners/zx-lidars.png", group: "partner" },
  { id: "partner-opera", name: "Opera", logo: "/images/home/partners/opera.png", imageId: "/images/home/partners/opera.png", group: "partner" },
  { id: "partner-microsoft", name: "Microsoft", logo: "/images/home/partners/microsoft.png", imageId: "/images/home/partners/microsoft.png", group: "partner" },
  { id: "partner-aveva", name: "AVEVA", logo: "/images/home/partners/aveva.svg", imageId: "/images/home/partners/aveva.svg", group: "partner" },
  { id: "partner-allplan", name: "ALLPLAN", logo: "/images/home/partners/allplan.png", imageId: "/images/home/partners/allplan.png", group: "partner" },
  { id: "partner-glodon-cubicost", name: "Glodon - Cubicost", logo: "/images/home/partners/glodon-cubicost.svg", imageId: "/images/home/partners/glodon-cubicost.svg", group: "partner" },
  { id: "partner-graitec", name: "GRAITEC", logo: "/images/home/partners/graitec.png", imageId: "/images/home/partners/graitec.png", group: "partner" },
  { id: "partner-prokon", name: "PROKON", logo: "/images/home/partners/prokon.png", imageId: "/images/home/partners/prokon.png", group: "partner" },
  { id: "partner-rocscience", name: "Rocscience", logo: "/images/home/partners/rocscience.png", imageId: "/images/home/partners/rocscience.png", group: "partner" },
  { id: "partner-seequent", name: "Seequent", logo: "/images/home/partners/seequent.png", imageId: "/images/home/partners/seequent.png", group: "partner" },
  { id: "partner-chcnav", name: "CHCNAV", logo: "/images/home/partners/chcnav.png", imageId: "/images/home/partners/chcnav.png", group: "partner" },
  { id: "partner-teledyne-flir", name: "Teledyne FLIR", logo: "/images/home/partners/teledyne-flir.png", imageId: "/images/home/partners/teledyne-flir.png", group: "partner" },
  { id: "partner-wingtra", name: "Wingtra", logo: "/images/home/partners/wingtra.png", imageId: "/images/home/partners/wingtra.png", group: "partner" },
  { id: "client-vc-group", name: "VC Group", logo: "/images/home/partners/vc-group.jpg", imageId: "/images/home/partners/vc-group.jpg", group: "client" },
  { id: "client-vingroup", name: "Vingroup", logo: "/images/about/clients/vingroup.png", imageId: "/images/about/clients/vingroup.png", group: "client" },
  { id: "client-viettel", name: "Viettel", logo: "/images/about/clients/viettel.png", imageId: "/images/about/clients/viettel.png", group: "client" },
  { id: "client-evn", name: "EVN", logo: "/images/about/clients/evn.png", imageId: "/images/about/clients/evn.png", group: "client" },
  { id: "client-petrovietnam", name: "Petrovietnam", logo: "/images/about/clients/petrovietnam.jpg", imageId: "/images/about/clients/petrovietnam.jpg", group: "client" },
  { id: "client-vietsovpetro", name: "Vietsovpetro", logo: "/images/about/clients/vietsovpetro.png", imageId: "/images/about/clients/vietsovpetro.png", group: "client" },
  { id: "client-fpt", name: "FPT", logo: "/images/about/clients/fpt.png", imageId: "/images/about/clients/fpt.png", group: "client" },
  { id: "client-coteccons", name: "Coteccons", logo: "/images/about/clients/coteccons.png", imageId: "/images/about/clients/coteccons.png", group: "client" },
  { id: "client-hoa-binh", name: "Hòa Bình", logo: "/images/about/clients/hoa-binh.png", imageId: "/images/about/clients/hoa-binh.png", group: "client" },
  { id: "client-coninco", name: "CONINCO", logo: "/images/about/clients/coninco.jpg", imageId: "/images/about/clients/coninco.jpg", group: "client" },
  { id: "client-vncc", name: "VNCC", logo: "/images/about/clients/vncc.png", imageId: "/images/about/clients/vncc.png", group: "client" },
  { id: "client-tedi", name: "TEDI", logo: "/images/about/clients/tedi.png", imageId: "/images/about/clients/tedi.png", group: "client" },
  { id: "client-fecon", name: "FECON", logo: "/images/about/clients/fecon.png", imageId: "/images/about/clients/fecon.png", group: "client" },
  { id: "client-vinaconex", name: "Vinaconex", logo: "/images/about/clients/vinaconex.png", imageId: "/images/about/clients/vinaconex.png", group: "client" },
  { id: "client-ricons", name: "Ricons", logo: "/images/about/clients/ricons.png", imageId: "/images/about/clients/ricons.png", group: "client" },
  { id: "client-samsung", name: "Samsung", logo: "/images/about/clients/samsung.jpg", imageId: "/images/about/clients/samsung.jpg", group: "client" },
  { id: "client-doosan", name: "DOOSAN", logo: "/images/about/clients/doosan.jpg", imageId: "/images/about/clients/doosan.jpg", group: "client" },
  { id: "client-hyundai", name: "Hyundai", logo: "/images/about/clients/hyundai.png", imageId: "/images/about/clients/hyundai.png", group: "client" },
  { id: "client-bitexco", name: "Bitexco", logo: "/images/about/clients/bitexco.png", imageId: "/images/about/clients/bitexco.png", group: "client" },
  { id: "client-nagecco", name: "NAGECCO", logo: "/images/about/clients/nagecco.jpg", imageId: "/images/about/clients/nagecco.jpg", group: "client" },
  { id: "client-incosaf", name: "INCOSAF", logo: "/images/home/partners/incosaf.png", imageId: "/images/home/partners/incosaf.png", group: "client" },
  { id: "client-vcc", name: "VCC", logo: "/images/home/partners/vcc.jpg", imageId: "/images/home/partners/vcc.jpg", group: "client" },
  { id: "client-viwase", name: "VIWASE", logo: "/images/home/partners/viwase.jpg", imageId: "/images/home/partners/viwase.jpg", group: "client" },
  { id: "client-dai-hoc-xay-dung", name: "Đại học Xây dựng", logo: "/images/about/clients/dai-hoc-xay-dung.jpg", imageId: "/images/about/clients/dai-hoc-xay-dung.jpg", group: "client" },
];

export function getDefaultHomePartners(locale: 'vi' | 'en'): HomePartnersModel {
  if (locale === 'en') {
    return {
      title: 'Strategic Partners & Key Clients',
      subtitle: 'Partnering with 100+ global technology leaders and trusted by 4,000+ enterprises and institutions across Vietnam',
      items: DEFAULT_HOME_PARTNERS_ITEMS,
    };
  }
  return {
    title: 'Đối tác chiến lược & Khách hàng tiêu biểu',
    subtitle: 'Hợp tác cùng hơn 100 hãng công nghệ hàng đầu thế giới và đồng hành với 4.000+ doanh nghiệp, tổ chức tại Việt Nam',
    items: DEFAULT_HOME_PARTNERS_ITEMS,
  };
}

export function getHomePartnerRowLabels(locale: 'vi' | 'en'): { partners: string; clients: string } {
  if (locale === 'en') {
    return {
      partners: '100+ Global Technology Partners',
      clients: '4,000+ Key Clients & VC Group',
    };
  }
  return {
    partners: '100+ Đối tác công nghệ toàn cầu',
    clients: '4.000+ Khách hàng tiêu biểu & Tổ hợp VC Group',
  };
}

/**
 * Partition home partner items into two rows while preserving each item's original array index
 * so CMS visual-editing paths (`items[originalIndex].logo`) remain accurate.
 */
export function splitHomePartnerRows<T extends { group?: HomePartnerGroup }>(
  items: readonly T[]
): SplitHomePartnerRowsResult<T> {
  const indexed: Array<IndexedHomePartnerItem<T>> = items.map((item, originalIndex) => ({
    item,
    originalIndex,
  }));

  const hasExplicitGroup = indexed.some((entry) => entry.item.group === 'partner' || entry.item.group === 'client');

  if (hasExplicitGroup) {
    const clientsRow = indexed.filter((entry) => entry.item.group === 'client');
    const partnersRow = indexed.filter((entry) => entry.item.group !== 'client');
    if (partnersRow.length > 0 && clientsRow.length > 0) {
      return { partnersRow, clientsRow };
    }
  }

  if (indexed.length < 2) {
    return { partnersRow: indexed, clientsRow: [] };
  }

  const splitAt = Math.ceil(indexed.length / 2);
  return {
    partnersRow: indexed.slice(0, splitAt),
    clientsRow: indexed.slice(splitAt),
  };
}
