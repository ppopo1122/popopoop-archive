const soopHosts = new Set(['vod.sooplive.com', 'vod.sooplive.co.kr', 'vod.afreecatv.com']);
export function soopVideoId(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && soopHosts.has(url.hostname) ? url.pathname.match(/^\/player\/(\d+)(?:\/|$)/)?.[1] || '' : '';
  } catch { return ''; }
}

export function broadcastDate(metadata) {
  // Upload/write timestamps can be the next day. Only use the actual broadcast start.
  const value = metadata?.data?.broad_start;
  const date = typeof value === 'string' ? value.match(/^(\d{4}-\d{2}-\d{2})(?:[ T]|$)/)?.[1] : '';
  if (!date || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) return '';
  return date;
}

export async function fillMissingLiveDates(entries, request = fetch) {
  const cache = new Map(), warnings = [];
  const result = structuredClone(entries);
  for (const entry of result) {
    for (const video of entry.videos || []) {
      if (video.liveDate) continue;
      const id = soopVideoId(video.url);
      if (!id) continue;
      if (!cache.has(id)) {
        try {
          const response = await request('https://api.m.sooplive.com/station/video/a/view', {
            method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Referer: 'https://vod.sooplive.com/' },
            body: new URLSearchParams({ nTitleNo: id, nApiLevel: '11', nPlaylistIdx: '0' }),
            signal: AbortSignal.timeout(10000),
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const date = broadcastDate(await response.json());
          if (!date) throw new Error('방송 시작 날짜 없음');
          cache.set(id, date);
        } catch {
          cache.set(id, '');
          warnings.push(`SOOP 영상 ${id}: 라이브 날짜를 확인하지 못했습니다.`);
        }
      }
      if (cache.get(id)) video.liveDate = cache.get(id);
    }
  }
  return { entries: result, warnings };
}
