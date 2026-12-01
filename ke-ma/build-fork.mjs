import { cp, mkdir, mkdtemp, readdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const production = process.env.SITE_PRODUCTION === 'true';
const customDomain = process.env.SITE_CUSTOM_DOMAIN;
if (customDomain && (!production || new URL(`https://${customDomain}`).hostname !== customDomain)) {
  throw new Error('SITE_CUSTOM_DOMAIN must be a hostname and requires SITE_PRODUCTION=true.');
}
const base = production && !customDomain ? '/xiaomawangshiwo.github.io' : '';
const configuredEndpoint = process.env.ASSISTANT_ENDPOINT;
let assistantEndpoint;
if (configuredEndpoint) {
  const endpoint = new URL(configuredEndpoint);
  const local = !production && endpoint.protocol === 'http:' && endpoint.hostname === '127.0.0.1';
  if ((!local && endpoint.protocol !== 'https:') ||
      endpoint.username || endpoint.password || endpoint.search || endpoint.hash || endpoint.pathname !== '/ask') {
    throw new Error('ASSISTANT_ENDPOINT must be an HTTPS /ask URL, or a loopback /ask URL for preview.');
  }
  assistantEndpoint = endpoint.href;
}
const workspace = await mkdtemp(path.join(await realpath(tmpdir()), 'ke-ma-jekyll-'));
const source = path.join(workspace, 'source');
const destination = process.env.SITE_OUTPUT ? path.resolve(process.env.SITE_OUTPUT) : path.join(workspace, 'site');
await mkdir(destination, { recursive: true });
if ((await readdir(destination)).length) throw new Error('SITE_OUTPUT must be empty.');

// Build only the personalized pages and assets. The parent fork also contains a separate portfolio.
const files = [
  ['LICENSE', 'LICENSE'],
  ['_config.ke-ma.yml', '_config.yml'],
  ['_data/ke_ma_ui.yml', '_data/ke_ma_ui.yml'],
  ['_data/ke_ma_reviews.yml', '_data/ke_ma_reviews.yml'],
  ['_data/ke_ma_publication_details.yml', '_data/ke_ma_publication_details.yml'],
  ['_data/ke_ma_publication_metrics.yml', '_data/ke_ma_publication_metrics.yml'],
  ['_data/ke_ma_publication_figures.json', '_data/ke_ma_publication_figures.json'],
  ['_data/ke_ma_music.yml', '_data/ke_ma_music.yml'],
  ['_pages/about.md', '_pages/about.md'],
  ['_pages/ke-ma-en.md', '_pages/ke-ma-en.md'],
  ['_pages/ke-ma-zh.md', '_pages/ke-ma-zh.md'],
  ['_pages/ke-ma-ai.md', '_pages/ke-ma-ai.md'],
  ['_layouts/ke-ma-home.liquid', '_layouts/ke-ma-home.liquid'],
  ['_layouts/ke-ma-ai.liquid', '_layouts/ke-ma-ai.liquid'],
  ['_includes/ke-ma-inline-links.liquid', '_includes/ke-ma-inline-links.liquid'],
  ['_includes/ke-ma-share-metadata.liquid', '_includes/ke-ma-share-metadata.liquid'],
  ['_includes/ke-ma-cv.liquid', '_includes/ke-ma-cv.liquid'],
  ['_includes/ke-ma-teaching.liquid', '_includes/ke-ma-teaching.liquid'],
  ['_includes/ke-ma-research-map.liquid', '_includes/ke-ma-research-map.liquid'],
  ['_includes/ke-ma-cv-entry.liquid', '_includes/ke-ma-cv-entry.liquid'],
  ['_includes/ke-ma-native-records.liquid', '_includes/ke-ma-native-records.liquid'],
  ['_includes/ke-ma-publication-row.liquid', '_includes/ke-ma-publication-row.liquid'],
  ['_includes/ke-ma-publication-indexing.liquid', '_includes/ke-ma-publication-indexing.liquid'],
  ['_includes/ke-ma-assistant.liquid', '_includes/ke-ma-assistant.liquid'],
  ['_includes/ke-ma-reviews.liquid', '_includes/ke-ma-reviews.liquid'],
  ['_sass/_duh.scss', '_sass/_duh.scss'],
  ...[
    '_includes/ke-ma-theme-panel.liquid', '_includes/theme_mode_icon.liquid',
    '_includes/ke-ma-site-search.liquid',
    'assets/css/ke-ma-theme.scss', 'assets/css/ke-ma-site-search.css',
    'assets/js/ke-ma-theme-init.js', 'assets/js/ke-ma-site-search.mjs',
    ...['themes', 'material-lite', 'navbar', 'md-lite-mixins', 'variables', 'sun-arc', 'coastal-media', 'springs', 'transitions', 'ke-ma-assistant', 'ke-ma-cv', 'ke-ma-reviews', 'ke-ma-publications', 'ke-ma-projects', 'ke-ma-teaching', 'ke-ma-research-map']
      .map(name => `_sass/_${name}.scss`),
    'assets/js/theme.js',
    ...['sun-arc', 'sun-arc-math', 'la-jolla-sun', 'site-media', 'media-miniatures', 'coastal-control-art', 'site-motion', 'card-ink']
      .map(name => `assets/js/${name}.mjs`),
  ].map(file => [file, file]),
  ['assets/css/ke-ma-home.css', 'assets/css/ke-ma-home.css'],
  ['assets/css/ke-ma-city.css', 'assets/css/ke-ma-city.css'],
  ['assets/css/ke-ma-entry.css', 'assets/css/ke-ma-entry.css'],
  ['assets/css/ke-ma-brand.css', 'assets/css/ke-ma-brand.css'],
  ['assets/css/ke-ma-reading-rail.css', 'assets/css/ke-ma-reading-rail.css'],
  ['assets/css/ke-ma-duh.scss', 'assets/css/ke-ma-duh.scss'],
  ['assets/js/ke-ma-home.js', 'assets/js/ke-ma-home.js'],
  ['assets/js/ke-ma-research-map.mjs', 'assets/js/ke-ma-research-map.mjs'],
  ['assets/js/ke-ma-city.mjs', 'assets/js/ke-ma-city.mjs'],
  ['assets/js/ke-ma-campus.mjs', 'assets/js/ke-ma-campus.mjs'],
  ['assets/js/ke-ma-entry.js', 'assets/js/ke-ma-entry.js'],
  ['assets/js/ke-ma-brand.mjs', 'assets/js/ke-ma-brand.mjs'],
  ['assets/js/ke-ma-duh-audio.mjs', 'assets/js/ke-ma-duh-audio.mjs'],
  ['assets/js/sound/gesture-foley.mjs', 'assets/js/sound/gesture-foley.mjs'],
  ['ke-ma/web/content/site.json', '_data/site.json'],
  ['ke-ma/web/content/site.json', 'assets/content.json'],
  ['ke-ma/images', 'assets/ke-ma/images'],
  ['ke-ma/files', 'assets/ke-ma/files'],
  ['ke-ma/audio', 'assets/ke-ma/audio'],
  ['ke-ma/web/client/site.js', 'assets/ke-ma/site.js'],
  ...['duh-page', 'duh-motion', 'duh-portrait', 'duh-body', 'behaviour', 'duh-viewport', 'bridge', 'motion'].map(name => {
    const file = `assets/js/companion/${name}.mjs`;
    return [file, file];
  }),
];
for (const [from, to] of files) {
  const target = path.join(source, to);
  await mkdir(path.dirname(target), { recursive: true });
  await cp(path.join(root, from), target, { recursive: true });
}

const jekyll = process.env.JEKYLL_BIN || 'jekyll';
const ruby = process.env.JEKYLL_RUBY;
const args = ['build', '--safe', '--source', source, '--destination', destination, '--baseurl', base];
const overrides = [];
if (customDomain) overrides.push(`url: ${JSON.stringify(`https://${customDomain}`)}`);
if (assistantEndpoint) overrides.push(`assistant_endpoint: ${JSON.stringify(assistantEndpoint)}`);
if (overrides.length) {
  const deployConfig = path.join(workspace, 'deploy.yml');
  await writeFile(deployConfig, `${overrides.join('\n')}\n`);
  args.push('--config', `${path.join(source, '_config.yml')},${deployConfig}`);
}
const build = spawnSync(ruby || jekyll, ruby ? [jekyll, ...args] : args, {
  cwd: source,
  env: { ...process.env, JEKYLL_NO_BUNDLER_REQUIRE: 'true' },
  stdio: 'inherit',
});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

const routes = {
  about: 'profile', research: 'research', publications: 'publications', projects: 'projects',
  portfolio: 'projects', teaching: 'teaching', contact: 'contact', cv: 'cv', awards: 'awards', blog: 'news',
};
const content = JSON.parse(await readFile(path.join(source, '_data/site.json'), 'utf8'));
const entries = Object.entries(routes);
for (const work of content.portfolio) {
  entries.push([`portfolio/${work.id}`, `work-${work.id}`]);
  if (/^portfolio\/portfolio-\d+\/$/.test(work.legacyPath || '')) entries.push([work.legacyPath.slice(0, -1), `work-${work.id}`]);
}
const redirectPrefixes = { '': 'en/', 'en/': 'en/', 'zh/': 'zh/' };
for (const [prefix, language] of Object.entries(redirectPrefixes)) {
  for (const [route, fragment] of entries) {
    const target = `${base}/${language}#${fragment}`;
    const directory = path.join(destination, prefix, route);
    await mkdir(directory, { recursive: true });
    const chinese = language === 'zh/';
    await writeFile(path.join(directory, 'index.html'), `<!doctype html><html lang="${chinese ? 'zh-CN' : 'en'}"><meta charset="utf-8"><title>Ke Ma</title><script>const next=new URL(${JSON.stringify(target)},location.origin);if(/^#[a-z0-9-]+$/i.test(location.hash))next.hash=location.hash;location.replace(next);</script><noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript><p><a href="${target}">${chinese ? '继续访问' : 'Continue'}</a></p></html>`);
  }
}
await writeFile(path.join(destination, '.nojekyll'), '');
console.log(`Native Jekyll preview: ${destination}`);
