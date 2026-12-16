import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportArchive } from '../src/export.mjs';
import { mergeCatalog } from '../src/catalog.mjs';
import { fillMissingLiveDates } from '../src/vod-dates.mjs';
import { fillMissingSteamImages } from '../src/steam-images.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv.find(arg => arg.startsWith('--source='))?.slice(9);
const sessionsRoot = source ? resolve(source) : resolve(root, '../popopoop/data/sessions');
const dataPath = resolve(root, 'public/archive.json');
// On GitHub, build from the exported public snapshot. Locally, read the broadcast files without changing them.
if (source || !process.env.GITHUB_ACTIONS) {
  const names = (await readdir(sessionsRoot)).filter(name => /^\d{4}-\d{2}-\d{2}-\d{3}$/.test(name));
  const sessions = [];
  for (const id of names) {
    const path = resolve(sessionsRoot, id, 'current.json');
    try { sessions.push({ id, state: JSON.parse(await readFile(path, 'utf8')) }); }
    catch (error) { throw new Error(`회차 읽기 실패: ${id}: ${error.message}`); }
  }
  if (!sessions.length) throw new Error('공개할 회차 데이터가 없습니다.');
  const manualPath = resolve(root, 'data/manual-games.json');
  const before = await readFile(manualPath, 'utf8');
  const manual = JSON.parse(before);
  const images = await fillMissingSteamImages(manual.entries);
  const dates = await fillMissingLiveDates(images.entries);
  for (const warning of [...images.warnings, ...dates.warnings]) console.warn(warning);
  if (JSON.stringify(manual.entries) !== JSON.stringify(dates.entries)) {
    if (await readFile(manualPath, 'utf8') !== before) throw new Error('영상 기록이 수정 중입니다. 다시 업데이트해주세요.');
    manual.entries = dates.entries;
    await writeFile(manualPath, `${JSON.stringify(manual, null, 2)}\n`);
  }
  await writeFile(dataPath, `${JSON.stringify(mergeCatalog(exportArchive(sessions), manual.entries), null, 2)}\n`);
}
const data = JSON.parse(await readFile(dataPath, 'utf8'));
if (!data.games?.length) throw new Error('공개할 게임 데이터가 없습니다.');
await mkdir(resolve(root, 'docs'), { recursive: true });
await cp(resolve(root, 'public'), resolve(root, 'docs'), { recursive: true });
await writeFile(resolve(root, 'docs/.nojekyll'), '');
console.log(`공유 사이트 생성 완료: ${data.games.length}개 게임 / ${data.games.filter(game => game.recordType !== 'video').reduce((n, game) => n + game.reviews.length, 0)}개 리뷰 / ${data.games.reduce((n, game) => n + (game.videos?.length || 0), 0)}개 영상`);
