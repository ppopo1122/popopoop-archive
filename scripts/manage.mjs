import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { normalizeEntry } from '../src/catalog.mjs';
import { fetchSteamDraft } from '../src/steam-import.mjs';

const exec = promisify(execFile);
export function createManager(root, { runCommands = true, port = 8791, steamRequest = fetch } = {}) {
  const file = resolve(root, 'data/manual-games.json');
  let busy = false, lastJob = { status: 'idle', message: '' };
  const json = (res, code, body) => res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify(body));
  const load = async () => JSON.parse(await readFile(file, 'utf8'));
  const snapshot = async () => JSON.parse(await readFile(resolve(root, 'public/archive.json'), 'utf8'));
  const save = async data => {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(`${file}.tmp`, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    await rename(`${file}.tmp`, file);
  };
  const command = async script => {
    if (!runCommands) return;
    await exec(process.execPath, [resolve(root, script)], { cwd: root, windowsHide: true, timeout: 120000, maxBuffer: 1000000 });
  };
  const body = async req => {
    let value = '';
    for await (const chunk of req) { value += chunk; if (Buffer.byteLength(value) > 200000) throw new Error('입력 데이터가 너무 큽니다.'); }
    return JSON.parse(value || '{}');
  };
  const server = createServer(async (req, res) => {
    const actualPort = server.address()?.port || port;
    const origin = `http://127.0.0.1:${actualPort}`;
    // Loopback bind plus exact Host/Origin checks protect local write endpoints.
    if (req.headers.host !== `127.0.0.1:${actualPort}`) { json(res, 403, { error: '허용되지 않은 주소입니다.' }); return; }
    const url = new URL(req.url, origin);
    if (req.method !== 'GET' && (req.headers.origin !== origin || !req.headers['content-type']?.startsWith('application/json'))) { json(res, 403, { error: '관리 화면에서 요청해주세요.' }); return; }
    try {
      if (req.method === 'GET' && url.pathname === '/') {
        const html = await readFile(resolve(root, 'manager/index.html'), 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' https:; frame-ancestors 'none'", 'X-Content-Type-Options': 'nosniff' }).end(html); return;
      }
      if (req.method === 'GET' && url.pathname === '/api/data') {
        const archive = await snapshot();
        json(res, 200, { games: archive.games.map(({ id, title, recordType }) => ({ id, title, recordType })), entries: (await load()).entries }); return;
      }
      if (req.method === 'GET' && url.pathname === '/api/status') { json(res, 200, { ...lastJob, busy }); return; }
      if (req.method === 'GET' && url.pathname === '/api/steam-info') {
        const archive = await snapshot();
        json(res, 200, await fetchSteamDraft(url.searchParams.get('url'), { request: steamRequest, knownGames: archive.games }));
        return;
      }
      if (busy) { json(res, 409, { error: '현재 작업이 끝난 후 다시 시도해주세요.' }); return; }
      if (req.method === 'POST' && url.pathname === '/api/entry') {
        busy = true;
        try {
          const entry = normalizeEntry(await body(req));
          const archive = await snapshot();
          if (entry.targetId && !archive.games.some(game => game.id === entry.targetId)) throw new Error('연결할 게임을 찾지 못했습니다.');
          const catalog = await load();
          if (entry.targetId && catalog.entries.some(item => item.targetId === entry.targetId && item.id !== entry.id)) throw new Error('이 게임의 기존 영상 기록을 선택해 수정해주세요.');
          await save({ entries: [...catalog.entries.filter(item => item.id !== entry.id), entry] });
          await command('scripts/build.mjs');
          json(res, 200, { saved: true, message: '저장했습니다. 공개 사이트 업데이트를 누르면 GitHub에 반영됩니다.' });
        } finally { busy = false; }
        return;
      }
      if (req.method === 'POST' && url.pathname === '/api/remove') {
        busy = true;
        try {
          const { id } = await body(req), catalog = await load();
          await save({ entries: catalog.entries.filter(entry => entry.id !== id) });
          await command('scripts/build.mjs');
          json(res, 200, { removed: true });
        } finally { busy = false; }
        return;
      }
      if (req.method === 'POST' && url.pathname === '/api/publish') {
        busy = true; lastJob = { status: 'running', message: '공유 사이트를 GitHub에 업데이트하고 있습니다…' };
        json(res, 202, lastJob);
        (async () => {
          try { await command('scripts/build.mjs'); await command('scripts/publish.mjs'); lastJob = { status: 'success', message: 'GitHub에 업로드했습니다. 잠시 후 공개 사이트가 갱신됩니다.' }; }
          catch { lastJob = { status: 'error', message: '업데이트에 실패했습니다. GitHub 로그인과 네트워크를 확인해주세요. 저장된 기록은 유지됩니다.' }; }
          finally { busy = false; }
        })();
        return;
      }
      json(res, 404, { error: '페이지를 찾을 수 없습니다.' });
    } catch (error) { json(res, 400, { error: error.message }); }
  });
  return server;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  createManager(root).listen(8791, '127.0.0.1', () => console.log('Archive manager: http://127.0.0.1:8791'));
}
