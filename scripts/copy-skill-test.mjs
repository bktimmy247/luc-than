import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = process.cwd();
const src = join(root, 'skill-test.html');
const dest = join(root, 'dist', 'skill-test.html');

if (!existsSync(src)) throw new Error('skill-test.html source is missing');
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
console.log('Skill test surface copied to dist/skill-test.html');
