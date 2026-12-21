import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_ZIP_PATH =
  'C:\\Users\\Admin\\.gemini\\antigravity\\brain\\155b29b1-7921-4fb4-a41d-1cdc7c366b5f\\.user_uploaded\\media_1797845276940_d9cebe6b.zip';
const zipPath = process.argv[2] || DEFAULT_ZIP_PATH;
const repoRoot = process.cwd();
const outDir = path.join(repoRoot, 'public', 'images', 'home', 'partners');
const outTsPath = path.join(repoRoot, 'src', 'shared', 'page-content', 'homePartnersDefaults.ts');

// Row 1: 24 Global Technology Partners
// Uses explicit preferred relative paths inside the zip (verified full-color, sharp raster/vector on white background).
const GLOBAL_PARTNER_SPECS = [
  // Highlighted Tier 1 (13 flagship vendors)
  { id: 'autodesk', name: 'Autodesk', candidates: ['Đối tác/Các hãng cần nhấn mạnh/00.Autodesk_Logo_2021.svg.png', 'Đối tác/Logo_doi_tac_CIC/Autodesk/Autodesk__01.png'] },
  { id: 'bentley-systems', name: 'Bentley Systems', candidates: ['Đối tác/Các hãng cần nhấn mạnh/002.Bentley.png', 'Đối tác/Logo_doi_tac_CIC/Bentley/02_PNG/Bentley__01.png', 'Đối tác/Logo_doi_tac_CIC/Bentley/01_Vector/Bentley__02.svg'] },
  { id: 'csi', name: 'CSI', candidates: ['Đối tác/Các hãng cần nhấn mạnh/001 CSI.svg', 'Đối tác/Logo_doi_tac_CIC/CSI/02_PNG/CSI__02.png', 'Đối tác/Logo_doi_tac_CIC/CSI/01_Vector/CSI__03.svg'] },
  { id: 'hexagon', name: 'Hexagon', candidates: ['Đối tác/Các hãng cần nhấn mạnh/005 Hexagon.png', 'Đối tác/Logo_doi_tac_CIC/Hexagon/02_PNG/Hexagon__03.png', 'Đối tác/Logo_doi_tac_CIC/Hexagon/01_Vector/Hexagon__04.svg'] },
  { id: 'ansys', name: 'Ansys', candidates: ['Đối tác/Các hãng cần nhấn mạnh/006 Ansys.png', 'Đối tác/Logo_doi_tac_CIC/Ansys/02_PNG/Ansys__01.png', 'Đối tác/Logo_doi_tac_CIC/Ansys/01_Vector/Ansys__02.svg'] },
  { id: 'idea-statica', name: 'IDEA StatiCa', candidates: ['Đối tác/Các hãng cần nhấn mạnh/10.idea.png', 'Đối tác/Logo_doi_tac_CIC/IDEA StatiCa/02_PNG/IDEA StatiCa__01.png', 'Đối tác/Logo_doi_tac_CIC/IDEA StatiCa/01_Vector/IDEA StatiCa__02.svg'] },
  { id: 'dnv', name: 'DNV', candidates: ['Đối tác/Các hãng cần nhấn mạnh/0010 DNV.png', 'Đối tác/Logo_doi_tac_CIC/DNV/02_PNG/DNV__01.png', 'Đối tác/Logo_doi_tac_CIC/DNV/05_WEBP/DNV__02.webp'] },
  { id: 'matterport', name: 'Matterport', candidates: ['Đối tác/Các hãng cần nhấn mạnh/009 Matterport.png', 'Đối tác/Logo_doi_tac_CIC/Matterport/Matterport__01.png'] },
  { id: 'gstarcad', name: 'GstarCAD', candidates: ['Đối tác/Logo_doi_tac_CIC/Gstarsoft/Gstarsoft__02.png', 'Đối tác/Các hãng cần nhấn mạnh/004 GstarCAD.png'] },
  { id: 'dji', name: 'DJI', candidates: ['Đối tác/Các hãng cần nhấn mạnh/37.png', 'Đối tác/Logo_doi_tac_CIC/DJI/DJI__01.png'] },
  { id: 'ptv-group', name: 'PTV Group', candidates: ['Đối tác/Các hãng cần nhấn mạnh/41.png', 'Đối tác/Logo_doi_tac_CIC/PTV Group/PTV Group__01.png', 'Đối tác/Logo_doi_tac_CIC/PTV Group/PTV Group__02.png'] },
  { id: 'zx-lidars', name: 'ZX Lidars', candidates: ['Đối tác/Các hãng cần nhấn mạnh/007 ZXlidar.png', 'Đối tác/Logo_doi_tac_CIC/ZX Lidars/ZX Lidars__01.png', 'Đối tác/Logo_doi_tac_CIC/ZX Lidars/ZX Lidars__02.svg'] },
  { id: 'opera', name: 'Opera', candidates: ['Đối tác/Các hãng cần nhấn mạnh/008 Opera.png', 'Đối tác/Logo_doi_tac_CIC/Opera/Opera__01.png'] },
  // Tier 2 (11 major global tech partners)
  { id: 'microsoft', name: 'Microsoft', candidates: ['Đối tác/Logo_doi_tac_CIC/Microsoft/Microsoft__01.png', 'Đối tác/Logo_doi_tac_CIC/Microsoft/Microsoft__02.png'] },
  { id: 'aveva', name: 'AVEVA', candidates: ['Đối tác/Logo_doi_tac_CIC/AVEVA/AVEVA__01.svg'] },
  { id: 'allplan', name: 'ALLPLAN', candidates: ['Đối tác/Logo_doi_tac_CIC/ALLPLAN/ALLPLAN__01.png', 'Đối tác/Logo_doi_tac_CIC/ALLPLAN/ALLPLAN__02.svg'] },
  { id: 'glodon-cubicost', name: 'Glodon - Cubicost', candidates: ['Đối tác/Logo_doi_tac_CIC/Glodon - Cubicost/Glodon - Cubicost__02.svg'] },
  { id: 'graitec', name: 'GRAITEC', candidates: ['Đối tác/Logo_doi_tac_CIC/GRAITEC/Hexagon__01.png'] },
  { id: 'prokon', name: 'PROKON', candidates: ['Đối tác/Logo_doi_tac_CIC/PROKON/PROKON__01.png', 'Đối tác/Logo_doi_tac_CIC/PROKON/PROKON__02.svg'] },
  { id: 'rocscience', name: 'Rocscience', candidates: ['Đối tác/Logo_doi_tac_CIC/Rocscience/Rocscience__01.png'] },
  { id: 'seequent', name: 'Seequent', candidates: ['Đối tác/Logo_doi_tac_CIC/Seequent/Seequent__01.png'] },
  { id: 'chcnav', name: 'CHCNAV', candidates: ['Đối tác/Logo_doi_tac_CIC/CHCNAV/CHCNAV__02.png'] },
  { id: 'teledyne-flir', name: 'Teledyne FLIR', candidates: ['Đối tác/Logo_doi_tac_CIC/Teledyne FLIR/Teledyne FLIR__01.png'] },
  { id: 'wingtra', name: 'Wingtra', candidates: ['Đối tác/Logo_doi_tac_CIC/Wingtra/GRAITEC__01.png'] },
];

// VC Group member logos newly imported from "Đối tác/Logo tổ hợp VC Group/"
// Skipped: LOGO - SINCE 1990-06.png (CIC's own logo), 10.usco.pdf (PDF),
// and CONINCO / VNCC / NAGECCO / CDC (reused from public/images/about/clients/).
const VC_GROUP_IMPORTS = [
  { outName: 'vc-group.jpg', zipRel: 'Đối tác/Logo tổ hợp VC Group/1.5-VC-Group.jpg' },
  { outName: 'incosaf.png', zipRel: 'Đối tác/Logo tổ hợp VC Group/5. Incosaf.png' },
  { outName: 'vcc.jpg', zipRel: 'Đối tác/Logo tổ hợp VC Group/6. VCC.jpg' },
  { outName: 'viwase.jpg', zipRel: 'Đối tác/Logo tổ hợp VC Group/7.Viwase.jpg' },
  { outName: 'ccbm.jpg', zipRel: 'Đối tác/Logo tổ hợp VC Group/8.CCBM.jpg' },
];

// Row 2: 24 Key Domestic Clients + VC Group Ecosystem
const CLIENT_AND_VC_ITEMS = [
  { id: 'vc-group', name: 'VC Group', logo: '/images/home/partners/vc-group.jpg' },
  { id: 'vingroup', name: 'Vingroup', logo: '/images/about/clients/vingroup.png' },
  { id: 'viettel', name: 'Viettel', logo: '/images/about/clients/viettel.png' },
  { id: 'evn', name: 'EVN', logo: '/images/about/clients/evn.png' },
  { id: 'petrovietnam', name: 'Petrovietnam', logo: '/images/about/clients/petrovietnam.jpg' },
  { id: 'vietsovpetro', name: 'Vietsovpetro', logo: '/images/about/clients/vietsovpetro.png' },
  { id: 'fpt', name: 'FPT', logo: '/images/about/clients/fpt.png' },
  { id: 'coteccons', name: 'Coteccons', logo: '/images/about/clients/coteccons.png' },
  { id: 'hoa-binh', name: 'Hòa Bình', logo: '/images/about/clients/hoa-binh.png' },
  { id: 'coninco', name: 'CONINCO', logo: '/images/about/clients/coninco.jpg' },
  { id: 'vncc', name: 'VNCC', logo: '/images/about/clients/vncc.png' },
  { id: 'tedi', name: 'TEDI', logo: '/images/about/clients/tedi.png' },
  { id: 'fecon', name: 'FECON', logo: '/images/about/clients/fecon.png' },
  { id: 'vinaconex', name: 'Vinaconex', logo: '/images/about/clients/vinaconex.png' },
  { id: 'ricons', name: 'Ricons', logo: '/images/about/clients/ricons.png' },
  { id: 'samsung', name: 'Samsung', logo: '/images/about/clients/samsung.jpg' },
  { id: 'doosan', name: 'DOOSAN', logo: '/images/about/clients/doosan.jpg' },
  { id: 'hyundai', name: 'Hyundai', logo: '/images/about/clients/hyundai.png' },
  { id: 'bitexco', name: 'Bitexco', logo: '/images/about/clients/bitexco.png' },
  { id: 'nagecco', name: 'NAGECCO', logo: '/images/about/clients/nagecco.jpg' },
  { id: 'incosaf', name: 'INCOSAF', logo: '/images/home/partners/incosaf.png' },
  { id: 'vcc', name: 'VCC', logo: '/images/home/partners/vcc.jpg' },
  { id: 'viwase', name: 'VIWASE', logo: '/images/home/partners/viwase.jpg' },
  { id: 'dai-hoc-xay-dung', name: 'Đại học Xây dựng', logo: '/images/about/clients/dai-hoc-xay-dung.jpg' },
];

if (!fs.existsSync(zipPath)) {
  console.error(`Zip file not found: ${zipPath}`);
  process.exit(1);
}

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cic-home-partners-'));

try {
  // Extract using .NET ZipFile (handles UTF-8 Vietnamese paths reliably on Windows)
  const psScript = [
    'Add-Type -AssemblyName System.IO.Compression.FileSystem',
    `$z = [System.IO.Compression.ZipFile]::OpenRead('${zipPath.replace(/'/g, "''")}')`,
    `$dest = '${tempDir.replace(/'/g, "''")}'`,
    'foreach ($e in $z.Entries) {',
    '  if ([string]::IsNullOrEmpty($e.Name)) { continue }',
    '  $rel = $e.FullName -replace "/", [System.IO.Path]::DirectorySeparatorChar',
    '  $target = [System.IO.Path]::Combine($dest, $rel)',
    '  $dir = [System.IO.Path]::GetDirectoryName($target)',
    '  if (-not [System.IO.Directory]::Exists($dir)) { [System.IO.Directory]::CreateDirectory($dir) | Out-Null }',
    '  [System.IO.Compression.ZipFileExtensions]::ExtractToFile($e, $target, $true)',
    '}',
    '$z.Dispose()',
  ].join('; ');

  execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], { stdio: 'inherit' });

  // Clean and repopulate public/images/home/partners/
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const partnerRecords = [];

  for (const spec of GLOBAL_PARTNER_SPECS) {
    let chosen = null;
    for (const rel of spec.candidates) {
      const fullPath = path.join(tempDir, ...rel.split('/'));
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).size > 0) {
        chosen = fullPath;
        break;
      }
    }
    if (!chosen) {
      throw new Error(`Missing logo file for global partner "${spec.name}" (checked: ${spec.candidates.join(', ')})`);
    }
    const ext = path.extname(chosen).toLowerCase();
    const outFile = `${spec.id}${ext}`;
    fs.copyFileSync(chosen, path.join(outDir, outFile));
    const webPath = `/images/home/partners/${outFile}`;
    partnerRecords.push({
      id: `partner-${spec.id}`,
      name: spec.name,
      logo: webPath,
      imageId: webPath,
      group: 'partner',
    });
  }

  for (const vc of VC_GROUP_IMPORTS) {
    const src = path.join(tempDir, ...vc.zipRel.split('/'));
    if (!fs.existsSync(src) || fs.statSync(src).size === 0) {
      throw new Error(`Missing VC Group logo: ${vc.zipRel}`);
    }
    fs.copyFileSync(src, path.join(outDir, vc.outName));
  }

  const clientRecords = CLIENT_AND_VC_ITEMS.map((item) => ({
    id: `client-${item.id}`,
    name: item.name,
    logo: item.logo,
    imageId: item.logo,
    group: 'client',
  }));

  const allRecords = [...partnerRecords, ...clientRecords];

  // Verify every referenced file exists in public/ and is non-empty
  for (const record of allRecords) {
    const diskPath = path.join(repoRoot, 'public', ...record.logo.replace(/^\//, '').split('/'));
    if (!fs.existsSync(diskPath)) {
      throw new Error(`Referenced file does not exist on disk: ${diskPath} (${record.name})`);
    }
    const size = fs.statSync(diskPath).size;
    if (size === 0) {
      throw new Error(`Referenced file is empty: ${diskPath} (${record.name})`);
    }
  }

  // Also confirm ccbm.jpg was copied cleanly
  const ccbmPath = path.join(outDir, 'ccbm.jpg');
  if (!fs.existsSync(ccbmPath) || fs.statSync(ccbmPath).size === 0) {
    throw new Error('VC Group member ccbm.jpg failed to copy.');
  }

  const tsLines = [
    "import type { HomePartnerGroup, HomePartnerItemModel, HomePartnersModel } from './models';",
    '',
    'export interface IndexedHomePartnerItem<T> {',
    '  item: T;',
    '  originalIndex: number;',
    '}',
    '',
    'export interface SplitHomePartnerRowsResult<T> {',
    '  partnersRow: Array<IndexedHomePartnerItem<T>>;',
    '  clientsRow: Array<IndexedHomePartnerItem<T>>;',
    '}',
    '',
    'export const DEFAULT_HOME_PARTNERS_ITEMS: readonly HomePartnerItemModel[] = [',
    ...allRecords.map(
      (r) =>
        `  { id: ${JSON.stringify(r.id)}, name: ${JSON.stringify(r.name)}, logo: ${JSON.stringify(r.logo)}, imageId: ${JSON.stringify(r.imageId)}, group: ${JSON.stringify(r.group)} },`
    ),
    '];',
    '',
    "export function getDefaultHomePartners(locale: 'vi' | 'en'): HomePartnersModel {",
    "  if (locale === 'en') {",
    '    return {',
    "      title: 'Strategic Partners & Key Clients',",
    "      subtitle: 'Partnering with 100+ global technology leaders and trusted by 4,000+ enterprises and institutions across Vietnam',",
    '      items: DEFAULT_HOME_PARTNERS_ITEMS,',
    '    };',
    '  }',
    '  return {',
    "    title: 'Đối tác chiến lược & Khách hàng tiêu biểu',",
    "    subtitle: 'Hợp tác cùng hơn 100 hãng công nghệ hàng đầu thế giới và đồng hành với 4.000+ doanh nghiệp, tổ chức tại Việt Nam',",
    '    items: DEFAULT_HOME_PARTNERS_ITEMS,',
    '  };',
    '}',
    '',
    "export function getHomePartnerRowLabels(locale: 'vi' | 'en'): { partners: string; clients: string } {",
    "  if (locale === 'en') {",
    '    return {',
    "      partners: '100+ Global Technology Partners',",
    "      clients: '4,000+ Key Clients & VC Group',",
    '    };',
    '  }',
    '  return {',
    "    partners: '100+ Đối tác công nghệ toàn cầu',",
    "    clients: '4.000+ Khách hàng tiêu biểu & Tổ hợp VC Group',",
    '  };',
    '}',
    '',
    '/**',
    ' * Partition home partner items into two rows while preserving each item\'s original array index',
    ' * so CMS visual-editing paths (`items[originalIndex].logo`) remain accurate.',
    ' */',
    'export function splitHomePartnerRows<T extends { group?: HomePartnerGroup }>(',
    '  items: readonly T[]',
    '): SplitHomePartnerRowsResult<T> {',
    '  const indexed: Array<IndexedHomePartnerItem<T>> = items.map((item, originalIndex) => ({',
    '    item,',
    '    originalIndex,',
    '  }));',
    '',
    "  const hasExplicitGroup = indexed.some((entry) => entry.item.group === 'partner' || entry.item.group === 'client');",
    '',
    '  if (hasExplicitGroup) {',
    "    const clientsRow = indexed.filter((entry) => entry.item.group === 'client');",
    "    const partnersRow = indexed.filter((entry) => entry.item.group !== 'client');",
    '    if (partnersRow.length > 0 && clientsRow.length > 0) {',
    '      return { partnersRow, clientsRow };',
    '    }',
    '  }',
    '',
    '  if (indexed.length < 2) {',
    '    return { partnersRow: indexed, clientsRow: [] };',
    '  }',
    '',
    '  const splitAt = Math.ceil(indexed.length / 2);',
    '  return {',
    '    partnersRow: indexed.slice(0, splitAt),',
    '    clientsRow: indexed.slice(splitAt),',
    '  };',
    '}',
    '',
  ];

  fs.mkdirSync(path.dirname(outTsPath), { recursive: true });
  fs.writeFileSync(outTsPath, tsLines.join('\n'), 'utf8');

  console.log(`Imported ${partnerRecords.length} global partner logos + ${VC_GROUP_IMPORTS.length} VC Group logos into ${outDir}`);
  console.log(`Total home.partners items generated: ${allRecords.length} (${partnerRecords.length} partners, ${clientRecords.length} clients/VC Group)`);
  console.log(`Generated ${outTsPath}`);
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
