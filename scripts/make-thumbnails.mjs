import { execFile } from 'node:child_process';
import { readFile, mkdir } from 'node:fs/promises';
import { promisify } from 'node:util';
import path from 'node:path';

const run = promisify(execFile);
const root = path.resolve(import.meta.dirname, '..');
const photos = path.join(root, 'public/assets/photos');
const thumbnails = path.join(root, 'public/assets/thumbs');
const media = JSON.parse(await readFile(path.join(root, 'data/media.json'), 'utf8'));

await mkdir(thumbnails, { recursive: true });
for (const item of media) {
  const source = path.join(photos, item.file);
  for (const [size,quality,suffix] of [[400,65,'-400'],[800,70,'']]) {
    const output = path.join(thumbnails, `${item.id}${suffix}.jpg`);
    await run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), '-Z', String(size), source, '--out', output]);
  }
}
console.log(`Created ${media.length * 2} documentary thumbnails in ${thumbnails}`);
