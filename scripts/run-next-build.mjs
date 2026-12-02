import { spawnSync } from 'node:child_process';
import path from 'node:path';

const env = { ...process.env };
const currentNodeOptions = env.NODE_OPTIONS ?? '';

if (!currentNodeOptions.includes('--max-old-space-size')) {
  env.NODE_OPTIONS = `${currentNodeOptions} --max-old-space-size=4096`.trim();
}

const nextBin = path.resolve(process.cwd(), 'node_modules/next/dist/bin/next');
const result = spawnSync(process.execPath, [nextBin, 'build', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env,
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
