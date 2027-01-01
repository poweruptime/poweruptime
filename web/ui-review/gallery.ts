import type {Reporter} from '@playwright/test/reporter';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const OUTPUT = join(__dirname, 'output');

/** Writes all screenshots with their measurements into one page, output/index.html */
export default class Gallery implements Reporter {
  onEnd() {
    if (!existsSync(OUTPUT)) {
      return;
    }
    const results = readdirSync(OUTPUT)
      .filter((it) => it.endsWith('.json') && it !== 'state.json')
      .map((it) => ({file: it.slice(0, -5), ...JSON.parse(readFileSync(join(OUTPUT, it), 'utf8'))}))
      .sort((a, b) => a.kind.localeCompare(b.kind) || a.file.localeCompare(b.file));
    const figures = results.map(
      (it) => `<figure>
        <a href="${it.file}.full.png"><img loading="lazy" src="${it.file}.fold.png" alt=""></a>
        <figcaption><b>${it.name}</b> ${it.kind}, ${it.device}, ${it.theme}<br>
          ${it.screens.toFixed(1)} screens, page ${it.overflowX} px too wide, ${it.cutOffX} px cut off in scroll areas, ${it.smallTargets} small targets,
          axe: ${it.axe.map((v: {id: string; count: number}) => `${v.id} ×${v.count}`).join(', ') || 'none'}
        </figcaption></figure>`,
    );
    writeFileSync(
      join(OUTPUT, 'index.html'),
      `<!doctype html><meta charset="utf-8"><title>UI review</title><style>
        body{font:14px system-ui;margin:24px;display:grid;gap:24px;grid-template-columns:repeat(auto-fill,minmax(420px,1fr))}
        figure{margin:0}img{width:100%;height:280px;object-fit:cover;object-position:top;border:1px solid #ccc;border-radius:8px}
      </style>${figures.join('')}`,
    );
    console.log(`Gallery: ${join(OUTPUT, 'index.html')}`);
  }
}
