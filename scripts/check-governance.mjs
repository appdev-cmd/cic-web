import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join, relative } from 'node:path';
import ts from 'typescript';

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

const CMS_API_GUARDS = new Set([
  'getCurrentCmsPrincipal',
  'requirePermission',
  'requireCmsPrincipal',
  'requireCmsAuth',
  'requireAdministrator',
]);

const FORBIDDEN_DIALOGS = new Set(['alert', 'confirm', 'prompt']);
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

function getLineNumber(sourceFile, node) {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
}

function hasUseClientDirective(sourceFile) {
  for (const stmt of sourceFile.statements) {
    if (!ts.isExpressionStatement(stmt) || !ts.isStringLiteral(stmt.expression)) break;
    if (stmt.expression.text === 'use client') return true;
  }
  return false;
}

function isServerActionBoundary(specifier) {
  return (
    /\/server\/actions(?:\.[cm]?[jt]sx?)?$/.test(specifier) ||
    /^@\/server\/[^/]+\/actions(?:\.[cm]?[jt]sx?)?$/.test(specifier)
  );
}

function isServerRuntimeSpecifier(specifier) {
  return (
    /^@\/server\//.test(specifier) ||
    /\/server\/(queries|repository|db)(?:\/|$|\.)/.test(specifier)
  );
}

function isTypeOnlyImportClause(importClause) {
  if (!importClause) return false;
  if (importClause.isTypeOnly) return true;
  if (importClause.name) return false;
  const bindings = importClause.namedBindings;
  if (!bindings || !ts.isNamedImports(bindings)) return false;
  return bindings.elements.length > 0 && bindings.elements.every((el) => el.isTypeOnly);
}

function isTypeOnlyExport(node) {
  if (node.isTypeOnly) return true;
  const clause = node.exportClause;
  if (!clause || !ts.isNamedExports(clause)) return false;
  return clause.elements.length > 0 && clause.elements.every((el) => el.isTypeOnly);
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

// 2. Scan all src/**/*.ts(x) with TypeScript AST (no regex/comment/string false positives)
const allSourceFiles = walkFiles(srcRoot, (file) => SOURCE_EXTENSIONS.has(extname(file)));
const existingRepoPaths = new Set();
let clientBoundaryFilesCount = 0;
let cmsApiRoutesCount = 0;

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

  const isTsx = file.endsWith('.tsx');
  const sourceFile = ts.createSourceFile(
    file,
    code,
    ts.ScriptTarget.Latest,
    true,
    isTsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );

  const checkClientBoundary = relPath.startsWith('src/cms/') || relPath.startsWith('src/web/');
  if (checkClientBoundary) clientBoundaryFilesCount += 1;
  const isClientModule = checkClientBoundary && hasUseClientDirective(sourceFile);
  const checkToast = relPath.startsWith('src/cms/');
  const isCmsApiRoute = relPath.startsWith('src/app/api/cms/') && basename(file) === 'route.ts';
  if (isCmsApiRoute) cmsApiRoutesCount += 1;

  let hasCmsGuardCall = false;
  let reportedToast = false;

  function visit(node) {
    // 2b. Forbidden browser blocking dialogs
    if (ts.isCallExpression(node)) {
      const expr = node.expression;
      if (ts.isIdentifier(expr)) {
        if (FORBIDDEN_DIALOGS.has(expr.text)) {
          violations.push(
            `${relPath}:${getLineNumber(sourceFile, node)}: forbidden bare browser dialog (use CMS modal instead)`
          );
        }
        if (isCmsApiRoute && CMS_API_GUARDS.has(expr.text)) {
          hasCmsGuardCall = true;
        }
      } else if (
        ts.isPropertyAccessExpression(expr) &&
        ts.isIdentifier(expr.expression) &&
        (expr.expression.text === 'window' || expr.expression.text === 'globalThis') &&
        FORBIDDEN_DIALOGS.has(expr.name.text)
      ) {
        violations.push(
          `${relPath}:${getLineNumber(sourceFile, node)}: forbidden browser dialog (use CMS modal instead)`
        );
      }

      // 3. Dynamic import() in client modules
      if (
        isClientModule &&
        expr.kind === ts.SyntaxKind.ImportKeyword &&
        node.arguments.length > 0 &&
        ts.isStringLiteral(node.arguments[0])
      ) {
        const specifier = node.arguments[0].text;
        if (!isServerActionBoundary(specifier) && isServerRuntimeSpecifier(specifier)) {
          violations.push(
            `${relPath}:${getLineNumber(sourceFile, node)}: client module must not import server runtime (${specifier})`
          );
        }
      }
    }

    // 2c. Forbidden local toastMessage identifier in src/cms/**
    if (checkToast && !reportedToast && ts.isIdentifier(node) && node.text === 'toastMessage') {
      reportedToast = true;
      violations.push(
        `${relPath}:${getLineNumber(sourceFile, node)}: forbidden local toastMessage (use useCmsToast() from CmsToastContext)`
      );
    }

    // 3. Static import / export-from boundaries for 'use client' modules in src/cms & src/web
    if (isClientModule) {
      if (
        ts.isImportDeclaration(node) &&
        ts.isStringLiteral(node.moduleSpecifier) &&
        !isTypeOnlyImportClause(node.importClause)
      ) {
        const specifier = node.moduleSpecifier.text;
        if (!isServerActionBoundary(specifier) && isServerRuntimeSpecifier(specifier)) {
          violations.push(
            `${relPath}:${getLineNumber(sourceFile, node)}: client module must not import server runtime (${specifier})`
          );
        }
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier) &&
        !isTypeOnlyExport(node)
      ) {
        const specifier = node.moduleSpecifier.text;
        if (!isServerActionBoundary(specifier) && isServerRuntimeSpecifier(specifier)) {
          violations.push(
            `${relPath}:${getLineNumber(sourceFile, node)}: client module must not import server runtime (${specifier})`
          );
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  // 4. Zero-Trust guard call check on every src/app/api/cms/**/route.ts
  if (isCmsApiRoute && !hasCmsGuardCall) {
    violations.push(
      `${relPath}: missing CMS auth guard call (${[...CMS_API_GUARDS].join('|')})`
    );
  }
}

// Note removed/renamed baseline entries so baseline stays clean
for (const trackedPath of Object.keys(legacyLargeFiles)) {
  if (!existingRepoPaths.has(trackedPath)) {
    notices.push(
      `${trackedPath}: no longer exists — remove stale entry from .agents/governance-baseline.json`
    );
  }
}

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
    `Governance OK (${allSourceFiles.length} src files, ${Object.keys(legacyLargeFiles).length} baseline legacy files, ${clientBoundaryFilesCount} cms/web boundary files, ${cmsApiRoutesCount} CMS API routes checked).`
  );
}
