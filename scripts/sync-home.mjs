import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const home = new URL('index.html', root);
const assets = [
  'js/data.js', 'js/app.js', 'js/project-detail.js', 'js/scroll-motion.js',
  'css/line-seed.css', 'css/style.css', 'css/project-detail.css', 'css/theme-wave.css'
];
const assetReference = /\b((?:src|href)="([^"?]+))(?:\?[^"\s]*)?"/g;

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
    throw new Error('Usage: node scripts/sync-home.mjs [--check]');
  }
  const check = args[0] === '--check';
  const sources = new Map(await Promise.all(assets.map(async file => {
    const source = await readFile(new URL(file, root), 'utf8');
    return [file, source.replace(/\r\n/g, '\n')];
  })));
  const hash = createHash('sha256');
  for (const [file, source] of sources) hash.update(file).update('\0').update(source).update('\0');
  const version = hash.digest('hex').slice(0, 12);

  // Evaluate the shared renderer without starting the browser lifecycle.
  const context = vm.createContext({
    URL,
    window: {},
    document: { currentScript: { src: 'https://portfolio.invalid/js/app.js' }, querySelector: () => null }
  });
  for (const file of ['js/data.js', 'js/app.js']) vm.runInContext(sources.get(file), context, { filename: file });
  const markup = context.window.Portfolio.homeMarkup('ko')
    .replace(/\bhref="https:\/\/portfolio\.invalid\/index\.html#(sec-[^"]*)"/g, 'href="#$1"')
    .replace(/\b(href|src)="https:\/\/portfolio\.invalid\//g, '$1="');

  const original = await readFile(home, 'utf8');
  const openings = [...original.matchAll(/<div\b[^>]*\bdata-portfolio-root(?=[\s=>])[^>]*>/g)];
  const closing = /<\/div>(\s*<\/body>\s*<\/html>\s*)$/i.exec(original);
  if (openings.length !== 1 || !closing || closing.index <= openings[0].index + openings[0][0].length) {
    throw new Error('index.html: expected one portfolio root ending immediately before </body>');
  }
  const opening = openings[0];
  if (!/\bdata-rendered-lang="ko"/.test(opening[0])) {
    throw new Error('index.html: static portfolio root must declare data-rendered-lang="ko"');
  }

  const references = new Set();
  const beforeMarkup = original.slice(0, opening.index + opening[0].length);
  const header = beforeMarkup.replace(assetReference, (match, reference, asset) => {
    if (!sources.has(asset)) return match;
    if (references.has(asset)) throw new Error(`index.html: duplicate common asset ${asset}`);
    references.add(asset);
    return `${reference}?v=${version}"`;
  });
  const missing = assets.filter(asset => !references.has(asset));
  if (missing.length) throw new Error(`index.html: missing common assets: ${missing.join(', ')}`);

  const lineEnding = original.includes('\r\n') ? '\r\n' : '\n';
  const result = [header, markup.replace(/\r?\n/g, lineEnding), original.slice(closing.index)].join(lineEnding);
  if (result === original) {
    console.log('index.html and asset versions are current.');
  } else if (check) {
    console.error('Stale: index.html');
    process.exitCode = 1;
  } else {
    await writeFile(home, result);
    console.log(`Updated index.html; common assets v=${version}.`);
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 2;
});
