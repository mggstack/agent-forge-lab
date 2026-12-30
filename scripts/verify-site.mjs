import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteDir = path.join(rootDir, 'guide');

const requiredFiles = [
  'index.html',
  '404.html',
  'favicon.svg',
  'og-cover.svg',
  '_headers',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'llms-full.txt',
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

const htmlPath = path.join(siteDir, 'index.html');
const html = fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf8') : '';
if ((html.match(/<h1\b/g) || []).length !== 1) errors.push('index.html must contain exactly one <h1>');
if (!html.includes('name="color-scheme" content="light dark"')) errors.push('Missing color-scheme meta');
for (const tag of ['<header', '<nav', '<main', '<footer', '<search']) {
  if (!html.includes(tag)) errors.push(`Missing semantic landmark: ${tag}`);
}
if (/onclick=/i.test(html)) errors.push('Disallowed inline onclick handler found in index.html');
if (/type="module"/i.test(html)) errors.push('Avoid type="module" so file:// offline mode stays compatible');
if (!html.includes('rel="canonical"')) errors.push('Missing canonical link in index.html');
if (!html.includes('property="og:image"')) errors.push('Missing og:image meta in index.html');
const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
if (!jsonLdMatch) {
  errors.push('Missing JSON-LD structured data in index.html');
} else {
  try { JSON.parse(jsonLdMatch[1]); } catch (err) { errors.push(`Invalid JSON-LD in index.html: ${err.message}`); }
}
const robotsTxt = fs.existsSync(path.join(siteDir, 'robots.txt')) ? fs.readFileSync(path.join(siteDir, 'robots.txt'), 'utf8') : '';
if (!robotsTxt.includes('Sitemap:')) errors.push('robots.txt missing Sitemap directive');

// Verify all local href/src references in index.html resolve to existing files
for (const match of html.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
  const refPath = path.join(siteDir, match[1]);
  if (!fs.existsSync(refPath)) errors.push(`Broken local reference in index.html: ${match[1]}`);
}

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

console.log('[CI PASSED] Site assets, JS syntax, HTML semantics, and content integrity verified.');
console.log(`  Files: ${requiredFiles.length} | Capabilities: 14 | Phases: 12 | Scenarios: 8 | Protocols: A2A/ACP/ANP`);
