import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_ZIP_PATH = 'c:\\Users\\Admin\\Downloads\\KH-20261221T085138Z-1-001.zip';
const zipPath = process.argv[2] || DEFAULT_ZIP_PATH;
const repoRoot = process.cwd();
const outDir = path.join(repoRoot, 'public', 'images', 'about', 'clients');
const outTsPath = path.join(repoRoot, 'src', 'shared', 'page-content', 'aboutClientsDefaults.ts');

const SKIP_DIRS = new Set([
  '00_Anh_va_thiet_ke_tong_hop',
  '00_Can_xac_minh',
  '00_Can_xac_minh_phan_loai',
]);

const EXT_PRIORITY = new Map([
  ['.png', 1],
  ['.webp', 2],
  ['.svg', 3],
  ['.jpg', 4],
  ['.jpeg', 5],
  ['.avif', 6],
  ['.gif', 7],
]);

// Tier 1: 17 highlighted clients from "KH cần nhấn mạnh"
const TIER_1_ORDER = [
  'Vingroup',
  'CONINCO',
  'VNCC',
  'TEDI',
  'Coteccons',
  'Hòa Bình',
  'FECON',
  'EVN',
  'Petrovietnam',
  'Vietsovpetro',
  'DOOSAN',
  'Daewoo',
  'Meinhardt',
  'NOVA E&C',
  'Học viện Kỹ thuật Quân sự',
  'Kyocera Mita',
  'TNG',
];

// Tier 2: Flagship domestic logos from reference Slide 2
const TIER_2_ORDER = [
  'Viettel',
  'Zamil Steel',
  'IBST',
  'Ricons',
  'ISTEE',
  'EVNPECC1',
  'FOMECO',
  'PTSC M&C',
  'PORTCOAST',
  'FPT',
  'Bitexco',
  'Nước sạch Hà Nội',
  'SHINRYO',
  'ROX',
  'Vinaconex',
  'Nakagawa - NCEV',
  'CMB - Công trình hàng hải',
  'HITACO',
  'CNS',
  'Đại học Xây dựng',
  'TDSI',
  'CIENCO 625',
  'Hyundai',
  'Daewoo E&C',
  'SIWRR - Viện Khoa học Thủy lợi miền Nam',
  'HUD',
  'T&T Group',
  'Samsung',
  'VISICONS',
  'LILAMA',
  'ALDILA',
  'NAGECCO',
  'Xi măng Chinfon',
  'JICA',
  'MiTEK - Mobile Information Technology',
  'Eurowindow',
  'VICEM',
  'BUMATECH',
  'Xi măng Thăng Long',
  'Đại học Bách khoa Hà Nội',
  'Masterise Homes',
  'NEWTECONS',
  'THACO',
  'Trungnam Group',
];

// Fallback mapping for "KH cần nhấn mạnh" filenames if missing from main folder
const HIGHLIGHT_FALLBACK_MAP = new Map([
  ['5. Coninco.jpg', 'CONINCO'],
  ['9. Tedi.jpg', 'TEDI'],
  ['10. VNCC.jpg', 'VNCC'],
  ['12. Tập đoàn Hòa Bình.jpg', 'Hòa Bình'],
  ['17. Vingroup.png', 'Vingroup'],
  ['20. PetroVietnam.jpg', 'Petrovietnam'],
  ['21.Vietsovpetro.jpg', 'Vietsovpetro'],
  ['34. DOOSAN.jpg', 'DOOSAN'],
  ['37.jpg', 'Meinhardt'],
  ['55.Daewoo.png', 'Daewoo'],
  ['56.Cotecons.jpg', 'Coteccons'],
  ['evn.png', 'EVN'],
  ['fecon.png', 'FECON'],
  ['HVKTQS.png', 'Học viện Kỹ thuật Quân sự'],
  ['kyocera-mita.png', 'Kyocera Mita'],
  ['nova.jpg', 'NOVA E&C'],
  ['TNG.png', 'TNG'],
]);

function cleanDisplayName(folderName) {
  return folderName
    .replace(/\s*-\s*nguồn đặt tên.*$/i, '')
    .replace(/\s*-\s*theo tên nguồn.*$/i, '')
    .replace(/\s*-\s*cần xác minh tên đầy đủ.*$/i, '')
    .trim();
}

function normalizeLookup(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function toSlug(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'client';
}

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function pickBestImage(files) {
  const valid = files.filter((file) => {
    const ext = path.extname(file).toLowerCase();
    if (!EXT_PRIORITY.has(ext)) return false;
    try {
      return fs.statSync(file).size > 0;
    } catch {
      return false;
    }
  });
  if (valid.length === 0) return null;

  valid.sort((a, b) => {
    const extA = path.extname(a).toLowerCase();
    const extB = path.extname(b).toLowerCase();
    const pA = EXT_PRIORITY.get(extA) ?? 99;
    const pB = EXT_PRIORITY.get(extB) ?? 99;
    if (pA !== pB) return pA - pB;

    const baseA = path.basename(a, extA);
    const baseB = path.basename(b, extB);
    const is01A = /__01$/.test(baseA) ? 0 : 1;
    const is01B = /__01$/.test(baseB) ? 0 : 1;
    if (is01A !== is01B) return is01A - is01B;

    // Tie-breaker: larger file tends to be higher resolution
    return fs.statSync(b).size - fs.statSync(a).size;
  });

  return valid[0];
}

if (!fs.existsSync(zipPath)) {
  console.error(`Zip file not found: ${zipPath}`);
  process.exit(1);
}

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cic-kh-logos-'));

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

  const mainRoot = path.join(tempDir, 'KH', 'Logo_Khach_hang_CIC');
  const highlightRoot = path.join(tempDir, 'KH', 'KH cần nhấn mạnh');

  if (!fs.existsSync(mainRoot)) {
    throw new Error(`Expected folder not found inside zip: ${mainRoot}`);
  }

  const byKey = new Map();

  for (const entry of fs.readdirSync(mainRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('00_')) continue;

    const folderPath = path.join(mainRoot, entry.name);
    const bestFile = pickBestImage(walkFiles(folderPath));
    if (!bestFile) {
      console.warn(`Skipped (no supported image): ${entry.name}`);
      continue;
    }

    const displayName = cleanDisplayName(entry.name);
    const key = normalizeLookup(displayName);
    byKey.set(key, {
      name: displayName,
      sourcePath: bestFile,
      ext: path.extname(bestFile).toLowerCase(),
    });
  }

  // Ensure every highlighted client exists (fall back to KH cần nhấn mạnh if missing)
  if (fs.existsSync(highlightRoot)) {
    for (const fileName of fs.readdirSync(highlightRoot)) {
      const mappedName = HIGHLIGHT_FALLBACK_MAP.get(fileName);
      if (!mappedName) continue;
      const key = normalizeLookup(mappedName);
      if (!byKey.has(key)) {
        const src = path.join(highlightRoot, fileName);
        if (fs.existsSync(src) && fs.statSync(src).isFile()) {
          byKey.set(key, {
            name: mappedName,
            sourcePath: src,
            ext: path.extname(src).toLowerCase(),
          });
          console.log(`Added highlighted fallback: ${mappedName} <- ${fileName}`);
        }
      }
    }
  }

  // Sort by Tier 1 -> Tier 2 -> Alphabetical (vi locale)
  const tier1Index = new Map(TIER_1_ORDER.map((n, i) => [normalizeLookup(n), i]));
  const tier2Index = new Map(TIER_2_ORDER.map((n, i) => [normalizeLookup(n), i]));

  const sorted = [...byKey.entries()]
    .map(([key, item]) => {
      const t1 = tier1Index.get(key);
      const t2 = tier2Index.get(key);
      const tier = t1 !== undefined ? 1 : t2 !== undefined ? 2 : 3;
      const rank = t1 !== undefined ? t1 : t2 !== undefined ? t2 : 9999;
      return { key, ...item, tier, rank };
    })
    .sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;
      if (a.tier < 3) return a.rank - b.rank;
      return a.name.localeCompare(b.name, 'vi');
    });

  // Clean and repopulate public/images/about/clients/
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const usedSlugs = new Set();
  const records = [];

  for (const item of sorted) {
    let slug = toSlug(item.name);
    let suffix = 2;
    while (usedSlugs.has(slug)) {
      slug = `${toSlug(item.name)}-${suffix}`;
      suffix += 1;
    }
    usedSlugs.add(slug);

    const fileName = `${slug}${item.ext}`;
    const dest = path.join(outDir, fileName);
    fs.copyFileSync(item.sourcePath, dest);

    records.push({
      id: slug,
      name: item.name,
      logo: `/images/about/clients/${fileName}`,
      featured: item.tier <= 2,
    });
  }

  const tsLines = [
    'export interface AboutClientLogoItem {',
    '  id: string;',
    '  name: string;',
    '  logo: string;',
    '  featured?: boolean;',
    '}',
    '',
    'export interface AboutPartnersShowcaseStats {',
    '  globalStatLabel: string;',
    '  globalStatValue: string;',
    '  globalStatDesc: string;',
    '  clientStatLabel: string;',
    '  clientStatValue: string;',
    '  clientStatDesc: string;',
    '}',
    '',
    "export function getDefaultAboutPartnersStats(locale: 'vi' | 'en'): AboutPartnersShowcaseStats {",
    "  if (locale === 'en') {",
    '    return {',
    "      globalStatLabel: 'GLOBAL PARTNERS',",
    "      globalStatValue: '100+',",
    "      globalStatDesc: 'international software and equipment manufacturers as official CIC partners',",
    "      clientStatLabel: 'DOMESTIC CLIENTS',",
    "      clientStatValue: '4,000+',",
    "      clientStatDesc: 'enterprises, government agencies, and universities across Vietnam',",
    '    };',
    '  }',
    '  return {',
    "    globalStatLabel: 'ĐỐI TÁC TOÀN CẦU',",
    "    globalStatValue: '100+',",
    "    globalStatDesc: 'hãng phần mềm, thiết bị nước ngoài là đối tác chính thức của CIC',",
    "    clientStatLabel: 'KHÁCH HÀNG TRONG NƯỚC',",
    "    clientStatValue: '4.000+',",
    "    clientStatDesc: 'khách hàng là doanh nghiệp, cơ quan nhà nước và trường đại học',",
    '  };',
    '}',
    '',
    'export const DEFAULT_ABOUT_CLIENT_LOGOS: readonly AboutClientLogoItem[] = [',
    ...records.map(
      (r) =>
        `  { id: ${JSON.stringify(r.id)}, name: ${JSON.stringify(r.name)}, logo: ${JSON.stringify(r.logo)}${r.featured ? ', featured: true' : ''} },`
    ),
    '];',
    '',
  ];

  fs.mkdirSync(path.dirname(outTsPath), { recursive: true });
  fs.writeFileSync(outTsPath, tsLines.join('\n'), 'utf8');

  const extCounts = {};
  for (const item of sorted) {
    extCounts[item.ext] = (extCounts[item.ext] || 0) + 1;
  }

  console.log(`Imported ${records.length} unique client logos into ${outDir}`);
  console.log(`Tier 1 (highlighted): ${sorted.filter((x) => x.tier === 1).length}`);
  console.log(`Tier 2 (flagship): ${sorted.filter((x) => x.tier === 2).length}`);
  console.log(`Tier 3 (remaining A-Z): ${sorted.filter((x) => x.tier === 3).length}`);
  console.log('Extensions:', extCounts);
  console.log(`Generated ${outTsPath}`);
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
