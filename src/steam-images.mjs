import { httpsUrl } from './catalog.mjs';

export async function fillMissingSteamImages(entries, request = fetch) {
  const result = structuredClone(entries), cache = new Map(), warnings = [];
  for (const entry of result) {
    if (entry.targetId || entry.image || !entry.steamUrl) continue;
    const url = new URL(entry.steamUrl);
    const id = url.protocol === 'https:' && url.hostname === 'store.steampowered.com' ? url.pathname.match(/^\/app\/(\d+)(?:\/|$)/)?.[1] : '';
    if (!id) continue;
    if (!cache.has(id)) {
      try {
        const response = await request(`https://store.steampowered.com/api/appdetails?appids=${id}&l=korean&cc=kr`, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error('Steam 조회 실패');
        const data = (await response.json())?.[id];
        const image = data?.success ? httpsUrl(data.data?.header_image) : '';
        if (!image) throw new Error('대표 이미지 없음');
        cache.set(id, image);
      } catch {
        cache.set(id, '');
        warnings.push(`${entry.title || id}: Steam 대표 이미지를 확인하지 못했습니다.`);
      }
    }
    if (cache.get(id)) entry.image = cache.get(id);
  }
  return { entries: result, warnings };
}
