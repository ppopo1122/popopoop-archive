import { httpsUrl } from './catalog.mjs';
import { draftTagline } from './steam-import.mjs';

export async function fillMissingSteamImages(entries, request = fetch) {
  const result = structuredClone(entries), cache = new Map(), warnings = [];
  for (const entry of result) {
    if (entry.targetId || entry.image && entry.tagline || !entry.steamUrl) continue;
    const url = new URL(entry.steamUrl);
    const id = url.protocol === 'https:' && url.hostname === 'store.steampowered.com' ? url.pathname.match(/^\/app\/(\d+)(?:\/|$)/)?.[1] : '';
    if (!id) continue;
    if (!cache.has(id)) {
      try {
        const response = await request(`https://store.steampowered.com/api/appdetails?appids=${id}&l=korean&cc=kr`, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error('Steam 조회 실패');
        const data = (await response.json())?.[id];
        if (!data?.success) throw new Error('게임 정보 없음');
        const image = httpsUrl(data.data?.header_image);
        const tagline = data.data?.short_description ? draftTagline({ ...data.data, steamAppId: id }) : '';
        cache.set(id, { image, tagline });
      } catch {
        cache.set(id, '');
        warnings.push(`${entry.title || id}: Steam 대표 이미지와 짧은 설명을 확인하지 못했습니다.`);
      }
    }
    const metadata = cache.get(id);
    if (metadata) {
      if (!entry.image && metadata.image) entry.image = metadata.image;
      if (!entry.tagline && metadata.tagline) entry.tagline = metadata.tagline;
    }
  }
  return { entries: result, warnings };
}
