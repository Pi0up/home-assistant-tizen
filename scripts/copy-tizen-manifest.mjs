import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const outDir = resolve(root, 'dist/tizen-app');
mkdirSync(outDir, { recursive: true });

const filesToCopy = [
  ['tizen-app/config.xml', 'dist/tizen-app/config.xml'],
];

for (const [srcRel, dstRel] of filesToCopy) {
  const src = resolve(root, srcRel);
  const dst = resolve(root, dstRel);
  if (existsSync(src)) {
    copyFileSync(src, dst);
  }
}
