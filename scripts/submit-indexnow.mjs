#!/usr/bin/env node
/**
 * Submit RawLoop production URLs to IndexNow (Bing, Yandex, Naver, Seznam, etc.).
 * Usage:
 *   pnpm run indexnow:dry   # print payload without network request
 *   pnpm run indexnow       # submit to https://api.indexnow.org/indexnow
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'rawloop.pages.dev';
const KEY = 'a7c4e91f3b284d609e51c82a7f04b3d9';
const KEY_FILE = path.join(rootDir, 'guide', `${KEY}.txt`);

const URL_LIST = [
  `https://${HOST}/`,
  `https://${HOST}/protocols/`,
  `https://${HOST}/roadmap/`,
  `https://${HOST}/en/`,
];

const dryRun = process.argv.includes('--dry-run');

if (!fs.existsSync(KEY_FILE) || fs.readFileSync(KEY_FILE, 'utf8').trim() !== KEY) {
  console.error(`[IndexNow] Missing or mismatched key file: guide/${KEY}.txt`);
  process.exit(1);
}

const payload = {
  host: HOST,
  key: KEY,
  keyLocation: `https://${HOST}/${KEY}.txt`,
  urlList: URL_LIST,
};

if (dryRun) {
  console.log('[IndexNow DRY-RUN] Payload verified:');
  console.log(JSON.stringify(payload, null, 2));
  process.exit(0);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

const text = await res.text();
console.log(`[IndexNow] HTTP ${res.status} ${res.statusText}${text ? ` — ${text}` : ''}`);
if (res.status !== 200 && res.status !== 202) {
  process.exit(1);
}
