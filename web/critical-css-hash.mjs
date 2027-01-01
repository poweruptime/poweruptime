import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';

// Only trust the build artifact. Rendered HTML can contain user-controlled content.
const dist = new URL('./dist/poweruptime-web/', import.meta.url);
const html = await readFile(new URL('browser/index.csr.html', dist), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 1 || !scripts[0][1].includes('data-beasties-media')) {
  throw new Error('Expected only the Angular critical CSS loader inline in index.csr.html');
}

const hash = createHash('sha256').update(scripts[0][1]).digest('base64');
await writeFile(new URL('server/critical-css.sha256', dist), hash);
