import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteDir = path.join(rootDir, 'guide');

const INDEXNOW_KEY = 'a7c4e91f3b284d609e51c82a7f04b3d9';
const GSC_VERIFY_FILE = 'googleac4d0b50c2f92f1a.html';

const requiredFiles = [
  'index.html',
  'protocols/index.html',
  'roadmap/index.html',
  'en/index.html',
  '404.html',
  'favicon.svg',
  'og-cover.svg',
  'og-cover.png',
  '_headers',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'llms-full.txt',
  `${INDEXNOW_KEY}.txt`,
  GSC_VERIFY_FILE,
  'styles/tokens.css',
  'styles/layout.css',
  'data/capabilities.js',
  'data/phases-core.js',
  'data/phases-multimodal.js',
  'data/phases-agentic.js',
  'data/scenarios.js',
  'data/protocols.js',
  'js/simulator.js',
  'js/search.js',
  'js/app.js'
];

const errors = [];
for (const rel of requiredFiles) {
  const full = path.join(siteDir, rel);
  if (!fs.existsSync(full) || fs.statSync(full).size === 0) {
    errors.push(`Missing or empty asset: guide/${rel}`);
  }
}

// Verify og-cover.png is a valid PNG
const pngPath = path.join(siteDir, 'og-cover.png');
if (fs.existsSync(pngPath)) {
  const header = fs.readFileSync(pngPath).subarray(0, 8);
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!header.equals(pngSig)) errors.push('guide/og-cover.png is not a valid PNG file');
}

// Verify JS syntax & data integrity
const jsFiles = requiredFiles.filter((f) => f.endsWith('.js'));
const sandbox = { window: {} };
for (const rel of jsFiles) {
  const full = path.join(siteDir, rel);
  if (!fs.existsSync(full)) continue;
  const code = fs.readFileSync(full, 'utf8');
  try {
    new vm.Script(code, { filename: rel });
    if (!rel.endsWith('app.js')) vm.runInNewContext(code, sandbox);
  } catch (err) {
    errors.push(`JS syntax/runtime error in guide/${rel}: ${err.message}`);
  }
}

// Verify all 4 HTML pages
const htmlPages = [
  { rel: 'index.html', canonical: 'https://rawloop.pages.dev/' },
  { rel: 'protocols/index.html', canonical: 'https://rawloop.pages.dev/protocols/' },
  { rel: 'roadmap/index.html', canonical: 'https://rawloop.pages.dev/roadmap/' },
  { rel: 'en/index.html', canonical: 'https://rawloop.pages.dev/en/' },
];

for (const page of htmlPages) {
  const full = path.join(siteDir, page.rel);
  if (!fs.existsSync(full)) continue;
  const html = fs.readFileSync(full, 'utf8');
  if ((html.match(/<h1\b/g) || []).length !== 1) errors.push(`${page.rel} must contain exactly one <h1>`);
  if (!html.includes('name="color-scheme" content="light dark"')) errors.push(`${page.rel} missing color-scheme meta`);
  if (!html.includes(`rel="canonical" href="${page.canonical}"`)) errors.push(`${page.rel} canonical must be ${page.canonical}`);
  if (!html.includes('property="og:image" content="https://rawloop.pages.dev/og-cover.png"')) {
    errors.push(`${page.rel} og:image must point to https://rawloop.pages.dev/og-cover.png`);
  }
  if (/onclick=/i.test(html)) errors.push(`Disallowed inline onclick handler in ${page.rel}`);
  if (/agent-forge-lab|AgentForge/i.test(html)) errors.push(`Legacy AgentForge branding found in ${page.rel}`);

  const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!jsonLdMatch) {
    errors.push(`Missing JSON-LD structured data in ${page.rel}`);
  } else {
    try {
      const parsed = JSON.parse(jsonLdMatch[1]);
      const rawJson = JSON.stringify(parsed);
      if (!rawJson.includes('mggstack') || !rawJson.includes('https://github.com/mggstack/rawloop') || !rawJson.includes('https://rawloop.pages.dev/og-cover.png')) {
        errors.push(`${page.rel} JSON-LD missing entity disambiguation or image fields (author/sameAs/image)`);
      }
      if (!rawJson.includes('FAQPage')) {
        errors.push(`${page.rel} JSON-LD missing FAQPage`);
      }
    } catch (err) {
      errors.push(`Invalid JSON-LD in ${page.rel}: ${err.message}`);
    }
  }
}

// Homepage-specific checks
const indexHtml = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');
for (const tag of ['<header', '<nav', '<main', '<footer', '<search', 'id="faq"']) {
  if (!indexHtml.includes(tag)) errors.push(`index.html missing required landmark/section: ${tag}`);
}
if (/type="module"/i.test(indexHtml)) errors.push('Avoid type="module" so file:// offline mode stays compatible');
for (const match of indexHtml.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
  const refPath = path.join(siteDir, match[1]);
  if (!fs.existsSync(refPath)) errors.push(`Broken local reference in index.html: ${match[1]}`);
}

// Verify robots.txt
const robotsTxt = fs.existsSync(path.join(siteDir, 'robots.txt')) ? fs.readFileSync(path.join(siteDir, 'robots.txt'), 'utf8') : '';
if (!robotsTxt.includes('Sitemap: https://rawloop.pages.dev/sitemap.xml')) {
  errors.push('robots.txt missing rawloop Sitemap directive');
}
for (const bot of ['OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot']) {
  if (!robotsTxt.includes(bot)) errors.push(`robots.txt missing explicit AI crawler rule: ${bot}`);
}

// Verify sitemap.xml contains ONLY real HTML pages (no llms*.txt)
const sitemapXml = fs.existsSync(path.join(siteDir, 'sitemap.xml')) ? fs.readFileSync(path.join(siteDir, 'sitemap.xml'), 'utf8') : '';
if (/llms(?:-full)?\.txt/.test(sitemapXml)) errors.push('sitemap.xml must not list llms.txt or llms-full.txt');
for (const page of htmlPages) {
  if (!sitemapXml.includes(`<loc>${page.canonical}</loc>`)) {
    errors.push(`sitemap.xml missing URL: ${page.canonical}`);
  }
}

// Verify data counts
const G = sandbox.window.AGENT_GUIDE || {};
const phases = [].concat(G.phasesCore || [], G.phasesMultimodal || [], G.phasesAgentic || []);
if ((G.capabilities || []).length !== 14) errors.push(`Expected 14 capabilities, got ${(G.capabilities || []).length}`);
if ((G.learningOrder || []).length !== 7) errors.push(`Expected 7 learning steps, got ${(G.learningOrder || []).length}`);
if (phases.length !== 12) errors.push(`Expected 12 phases, got ${phases.length}`);
if ((G.scenarios || []).length !== 8) errors.push(`Expected 8 scenarios, got ${(G.scenarios || []).length}`);
if ((G.protocols || []).length !== 3) errors.push(`Expected 3 protocol chapters (A2A/ACP/ANP), got ${(G.protocols || []).length}`);
if ((G.protocolMatrix?.rows || []).length !== 4) errors.push('Expected 4 rows in protocolMatrix');

if (errors.length > 0) {
  console.error('[CI FAILED] Site verification found issues:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('[CI PASSED] RawLoop site assets, 4 HTML pages, JSON-LD, robots/sitemap, PNG OG cover, and content integrity verified.');
console.log(`  Files: ${requiredFiles.length} | Pages: 4 | Capabilities: 14 | Phases: 12 | Scenarios: 8 | Protocols: MCP/A2A/ACP/ANP`);
