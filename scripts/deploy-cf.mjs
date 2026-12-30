import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(rootDir, '.env');
const siteDir = path.join(rootDir, 'guide');

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run') || args.has('--check');
const isPreview = args.has('--preview');

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined || process.env[key] === '') {
      process.env[key] = val;
    }
  }
  return true;
}

function runOrExit(cmd, cmdArgs, extraEnv = {}) {
  const res = spawnSync(cmd, cmdArgs, {
    cwd: rootDir,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv }
  });
  if (res.error) {
    console.error(`[DEPLOY ERROR] Failed to execute ${cmd}: ${res.error.message}`);
    process.exit(1);
  }
  if (res.status !== 0) process.exit(res.status ?? 1);
}

console.log('=== Step 1/3: Run Local CI Verification ===');
runOrExit(process.execPath, [path.join(rootDir, 'scripts/verify-site.mjs')]);

console.log('\n=== Step 2/3: Load & Validate .env ===');
const envLoaded = loadDotEnv(envFile);
if (!envLoaded) {
  console.warn('[WARN] .env not found; falling back to current shell environment variables.');
}

const requiredKeys = ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'CF_PAGES_PROJECT_NAME'];
const missing = requiredKeys.filter((k) => {
  const v = (process.env[k] || '').trim();
  return !v || v.startsWith('your_');
});

const projectName = (process.env.CF_PAGES_PROJECT_NAME || 'agent-forge-lab').trim();
const prodBranch = (process.env.CF_PAGES_BRANCH || 'main').trim();
const deployBranch = isPreview ? `preview-${new Date().toISOString().slice(0, 10)}` : prodBranch;

if (missing.length > 0) {
  const msg = `Missing required env vars in .env: ${missing.join(', ')}`;
  if (dryRun) {
    console.log(`[DRY-RUN] ${msg}`);
    console.log(`[DRY-RUN] Target: Cloudflare Pages project="${projectName}", branch="${deployBranch}", dir="guide/"`);
    console.log('[DRY-RUN] Fill .env and run: pnpm run deploy:cf');
    process.exit(0);
  }
  console.error(`[DEPLOY BLOCKED] ${msg}`);
  console.error('Please fill them in .env (refer to .env.example) and re-run: pnpm run deploy:cf');
  process.exit(1);
}

console.log(`Config OK -> project="${projectName}", branch="${deployBranch}", dir="guide/"`);

if (dryRun) {
  console.log('[DRY-RUN] All CI checks and .env validation passed. Skipping upload.');
  process.exit(0);
}

console.log('\n=== Step 3/3: Deploy to Cloudflare Pages via Wrangler ===');
const wranglerEnv = {
  CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN,
  CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID
};

// Best-effort project creation (no-op if the project already exists)
spawnSync(
  'pnpm',
  ['dlx', 'wrangler@latest', 'pages', 'project', 'create', projectName, '--production-branch', prodBranch],
  { cwd: rootDir, stdio: 'ignore', env: { ...process.env, ...wranglerEnv } }
);

runOrExit(
  'pnpm',
  ['dlx', 'wrangler@latest', 'pages', 'deploy', siteDir, '--project-name', projectName, '--branch', deployBranch],
  wranglerEnv
);

console.log('\n[DEPLOY DONE] AgentForge Lab Guide deployed to Cloudflare Pages.');
