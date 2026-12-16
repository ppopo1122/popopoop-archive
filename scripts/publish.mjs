import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const owner = 'ppopo1122';
const repo = 'popopoop-archive';
const setup = process.argv.includes('--setup');
const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'Never' };
const run = args => execFileSync('git', args, { cwd: root, env, windowsHide: true, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();

// Let Git's existing credential manager supply authentication. Never save or print credentials.
const raw = execFileSync('git', ['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8', timeout: 15000, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
const credentials = Object.fromEntries(raw.trim().split(/\r?\n/).map(line => { const i = line.indexOf('='); return [line.slice(0, i), line.slice(i + 1)]; }));
if (!credentials.password) throw new Error('GitHub authentication is required.');
async function api(path, method = 'GET', body) {
  const response = await fetch(`https://api.github.com${path}`, {
    method, headers: { Authorization: `Bearer ${credentials.password}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'popopoop-archive', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = response.status === 204 ? {} : await response.json();
  return { ok: response.ok, status: response.status, data };
}
const user = await api('/user');
if (!user.ok || user.data.login !== owner) throw new Error('The authenticated GitHub account does not match the archive owner.');
const remote = `https://github.com/${owner}/${repo}.git`;
if (setup) {
  const existing = await api(`/repos/${owner}/${repo}`);
  if (existing.status === 404) {
    const created = await api('/user/repos', 'POST', { name: repo, description: '포포가 직접 플레이한 게임 티어표와 솔직한 리뷰 아카이브', private: false, auto_init: false });
    if (!created.ok) throw new Error(`Repository creation failed (${created.status}): ${created.data.message}`);
    console.log('Created the separate public archive repository.');
  } else if (!existing.ok || !existsSync(resolve(root, '.git'))) {
    throw new Error('Repository already exists or cannot be accessed. Refusing to overwrite an unrelated repository.');
  }
  if (!existsSync(resolve(root, '.git'))) run(['init', '-b', 'main']);
  run(['config', 'user.name', owner]);
  run(['config', 'user.email', `${owner}@users.noreply.github.com`]);
  if (!run(['remote']).split('\n').includes('origin')) run(['remote', 'add', 'origin', remote]);
}
if (run(['remote', 'get-url', 'origin']) !== remote) throw new Error('Unexpected Git remote.');
run(['add', '--', 'package.json', '.gitignore', '.github', 'public', 'src', 'scripts', 'tests', 'data', 'manager', 'docs', 'README.md', 'update-archive.bat', 'preview.bat', 'publish-archive.bat', 'manage-archive.bat']);
if (run(['status', '--porcelain'])) { run(['commit', '-m', setup ? 'Create standalone public game review archive' : 'Update public game review archive']); console.log('Committed public archive files.'); }
run(['push', '-u', 'origin', 'main']);
console.log('Pushed archive to GitHub.');
if (setup) {
  const pages = await api(`/repos/${owner}/${repo}/pages`);
  const result = pages.status === 404
    ? await api(`/repos/${owner}/${repo}/pages`, 'POST', { build_type: 'workflow' })
    : pages.ok ? await api(`/repos/${owner}/${repo}/pages`, 'PUT', { build_type: 'workflow' }) : pages;
  if (!result.ok) throw new Error(`Pages configuration requires attention (${result.status}): ${result.data.message}`);
  // The initial push may run before Pages is enabled. Request a fresh workflow explicitly.
  const dispatch = await api(`/repos/${owner}/${repo}/actions/workflows/pages.yml/dispatches`, 'POST', { ref: 'main' });
  if (!dispatch.ok) throw new Error(`Pages workflow dispatch failed (${dispatch.status}): ${dispatch.data.message}`);
  console.log('Configured GitHub Pages and started deployment.');
}
console.log(`Site URL: https://${owner}.github.io/${repo}/`);
