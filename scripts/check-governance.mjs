import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join, relative } from 'node:path';

const repoRoot = process.cwd();
const srcRoot = join(repoRoot, 'src');
const baselinePath = join(repoRoot, '.agents', 'governance-baseline.json');

const REQUIRED_GOVERNANCE_FILES = [
  'AGENTS.md',
  '.agents/AGENTS.md',
  '.agents/governance-baseline.json',
  '.agents/rules/01-project.md',
  '.agents/rules/02-architecture.md',
  '.agents/rules/03-code-style.md',
  '.agents/rules/04-do-and-dont.md',
  '.agents/rules/05-security-and-cms.md',
  '.agents/workflows/before-commit.md',
  '.agents/workflows/add-field.md',
  '.agents/workflows/refactor-safely.md',
];

const CMS_API_GUARD_PATTERN =
  /\b(getCurrentCmsPrincipal|requirePermission|requireCmsPrincipal|requireCmsAuth|requireAdministrator)\b/;

const CLIENT_BOUNDARY_ROOTS = ['cms', 'web'];
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx']);
const violations = [];
const notices = [];

function toRepoPath(absPath) {
  return relative(repoRoot, absPath).replaceAll('\\', '/');
}

function walkFiles(directory, filterFn) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((entry) => {
    const fullPath = join(directory, entry);
    if (statSync(fullPath).isDirectory()) {
      return walkFiles(fullPath, filterFn);
    }
    return filterFn(fullPath) ? [fullPath] : [];
  });
}

function countLines(content) {
  if (content.length === 0) return 0;
  return content.split(/\r?\n/).length;
}

function stripSingleLineComments(code) {
  return code
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) {
        return '';
      }
      return line;
    })
    .join('\n');
}

// 1. Required governance documentation & baseline
for (const relPath of REQUIRED_GOVERNANCE_FILES) {
  if (!existsSync(join(repoRoot, relPath))) {
    violations.push(`Missing required governance file: ${relPath}`);
  }
}

let maxLinesPerFile = 450;
let legacyLargeFiles = {};
if (existsSync(baselinePath)) {
  try {
    const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
    if (typeof baseline.maxLinesPerFile === 'number' && baseline.maxLinesPerFile > 0) {
      maxLinesPerFile = baseline.maxLinesPerFile;
    } else {
      violations.push('.agents/governance-baseline.json: maxLinesPerFile must be a positive number');
    }
    if (baseline.legacyLargeFiles && typeof baseline.legacyLargeFiles === 'object') {
      legacyLargeFiles = baseline.legacyLargeFiles;
    } else {
      violations.push('.agents/governance-baseline.json: legacyLargeFiles must be an object');
    }
  } catch (error) {
    violations.push(`.agents/governance-baseline.json: invalid JSON (${error.message})`);
  }
}

// 2. Scan all src/**/*.ts(x)
const allSourceFiles = walkFiles(srcRoot, (file) => SOURCE_EXTENSIONS.has(extname(file)));
const existingRepoPaths = new Set();

for (const file of allSourceFiles) {
  const relPath = toRepoPath(file);
  existingRepoPaths.add(relPath);
  const code = readFileSync(file, 'utf8');
  const lineCount = countLines(code);

  // 2a. Ratchet file-size limit
  if (Object.prototype.hasOwnProperty.call(legacyLargeFiles, relPath)) {
    const baselineLines = legacyLargeFiles[relPath];
    if (lineCount > baselineLines) {
      violations.push(
        `${relPath}: legacy file grew from ${baselineLines} to ${lineCount} lines (ratchet rule: split instead of growing)`
      );
    } else if (lineCount <= maxLinesPerFile) {
      notices.push(
        `${relPath}: shrunk to ${lineCount} lines (<= ${maxLinesPerFile}) — remove from .agents/governance-baseline.json`
      );
    }
  } else if (lineCount > maxLinesPerFile) {
    violations.push(
      `${relPath}: ${lineCount} lines exceeds maxLinesPerFile (${maxLinesPerFile}). Split into focused modules.`
    );
  }

  // 2b. Forbid browser blocking dialogs (window.confirm/alert/prompt or bare confirm/alert/prompt)
  const uncommented = stripSingleLineComments(code);
  const dialogLines = uncommented.split('\n');
  for (let i = 0; i < dialogLines.length; i += 1) {
    const line = dialogLines[i];
    if (/\bwindow\.(alert|confirm|prompt)\s*\(/.test(line)) {
      violations.push(`${relPath}:${i + 1}: forbidden browser dialog (use CMS modal instead)`);
    } else if (/(?<![.\w$])(alert|confirm|prompt)\s*\(/.test(line)) {
      violations.push(`${relPath}:${i + 1}: forbidden bare browser dialog (use CMS modal instead)`);
    }
  }

  // 2c. Forbid local toastMessage state in src/cms/**
  if (relPath.startsWith('src/cms/') && /\btoastMessage\b/.test(uncommented)) {
    violations.push(`${relPath}: forbidden local toastMessage (use useCmsToast() from CmsToastContext)`);
  }
}

// Note removed/renamed baseline entries so baseline stays clean
for (const trackedPath of Object.keys(legacyLargeFiles)) {
  if (!existingRepoPaths.has(trackedPath)) {
    notices.push(`${trackedPath}: no longer exists — remove stale entry from .agents/governance-baseline.json`);
  }
}

// 3. Client/server runtime boundary for src/cms/** and src/web/**
// (src/app, src/server, src/shared, src/features are already covered by check-foundation-boundaries.mjs)
const clientBoundaryFiles = CLIENT_BOUNDARY_ROOTS.flatMap((segment) =>
  walkFiles(join(srcRoot, segment), (file) => SOURCE_EXTENSIONS.has(extname(file)))
);

for (const file of clientBoundaryFiles) {
  const relPath = toRepoPath(file);
  const code = readFileSync(file, 'utf8');
  const isClient = /^\s*['"]use client['"];?/m.test(code);
  if (!isClient) continue;

  const imports = [...code.matchAll(/import\s+(type\s+)?(?:[^'";]+?\s+from\s+)?['"]([^'"]+)['"]/g)];
  for (const match of imports) {
    const isTypeOnly = Boolean(match[1]);
    const specifier = match[2];
    const isServerActionBoundary =
      /\/server\/actions(?:\.[cm]?[jt]sx?)?$/.test(specifier) ||
      /^@\/server\/[^/]+\/actions(?:\.[cm]?[jt]sx?)?$/.test(specifier);
    if (
      !isTypeOnly &&
      !isServerActionBoundary &&
      (/^@\/server\//.test(specifier) || /\/server\/(queries|repository|db)(?:\/|$|\.)/.test(specifier))
    ) {
      violations.push(`${relPath}: client module must not import server runtime (${specifier})`);
    }
  }
}

// 4. Zero-Trust guard check on every src/app/api/cms/**/route.ts
const cmsApiRoutes = walkFiles(
  join(srcRoot, 'app', 'api', 'cms'),
  (file) => basename(file) === 'route.ts'
);

for (const file of cmsApiRoutes) {
  const relPath = toRepoPath(file);
  const code = readFileSync(file, 'utf8');
  if (!CMS_API_GUARD_PATTERN.test(code)) {
    violations.push(`${relPath}: missing CMS auth guard (${CMS_API_GUARD_PATTERN.source})`);
  }
}

// Report results
if (notices.length > 0) {
  console.log('Governance cleanup notices:');
  for (const notice of notices) console.log(`  - ${notice}`);
}

if (violations.length > 0) {
  console.error(`Governance FAILED (${violations.length} violation(s)):`);
  for (const violation of violations) console.error(`  x ${violation}`);
  process.exitCode = 1;
} else {
  console.log(
    `Governance OK (${allSourceFiles.length} src files, ${Object.keys(legacyLargeFiles).length} baseline legacy files, ${clientBoundaryFiles.length} cms/web boundary files, ${cmsApiRoutes.length} CMS API routes checked).`
  );
}
