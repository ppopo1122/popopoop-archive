const text = value => typeof value === 'string' ? value.trim() : '';
export function httpsUrl(value) {
  try { const url = new URL(text(value)); return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}
export function normalizeEntry(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('게임 정보를 확인해주세요.');
  const id = text(raw.id), targetId = text(raw.targetId), title = text(raw.title);
  if (!id || !/^[\w.-]{1,100}$/.test(id)) throw new Error('게임 기록 ID가 올바르지 않습니다.');
  if (!targetId && !title) throw new Error('게임 이름을 입력해주세요.');
  const steamUrl = httpsUrl(raw.steamUrl);
  if (text(raw.steamUrl) && !/^https:\/\/store\.steampowered\.com\/app\/\d+(?:\/|$)/.test(steamUrl)) throw new Error('Steam 상점 링크를 확인해주세요.');
  const image = httpsUrl(raw.image);
  if (text(raw.image) && !image) throw new Error('대표 이미지에는 https 주소를 입력해주세요.');
  const playedAt = text(raw.playedAt);
  if (playedAt && (!/^\d{4}-\d{2}-\d{2}$/.test(playedAt) || Number.isNaN(Date.parse(playedAt)) || new Date(playedAt).toISOString().slice(0, 10) !== playedAt)) throw new Error('플레이 날짜를 확인해주세요.');
  if (!Array.isArray(raw.videos) || raw.videos.length > 50) throw new Error('다시보기는 게임당 50개까지 등록할 수 있습니다.');
  const videos = raw.videos.map((video, i) => {
    const url = httpsUrl(video.url);
    if (!url) throw new Error(`${i + 1}번째 다시보기에 올바른 https 영상 주소를 입력해주세요.`);
    const liveDate = text(video.liveDate);
    if (liveDate && (!/^\d{4}-\d{2}-\d{2}$/.test(liveDate) || Number.isNaN(Date.parse(liveDate)) || new Date(liveDate).toISOString().slice(0, 10) !== liveDate)) throw new Error(`${i + 1}번째 영상의 라이브 날짜를 확인해주세요.`);
    return { title: text(video.title) || `다시보기 ${i + 1}`, url, ...(liveDate ? { liveDate } : {}) };
  }).filter((video, index, values) => values.findIndex(item => item.url === video.url) === index);
  if (!targetId && !videos.length) throw new Error('영상 기록 게임에는 다시보기 링크를 하나 이상 추가해주세요.');
  return { id, targetId, title: title.slice(0, 200), steamUrl, image, playedAt, tagline: text(raw.tagline).replace(/\s+/g, ' ').slice(0, 200), summary: text(raw.summary).slice(0, 10000), genres: [...new Set((Array.isArray(raw.genres) ? raw.genres : []).map(text).filter(Boolean))].slice(0, 15), videos };
}

export function mergeCatalog(archive, entries = []) {
  const result = structuredClone(archive);
  for (const game of result.games) { game.recordType = 'review'; game.videos = []; }
  for (const raw of entries) {
    const entry = normalizeEntry(raw);
    const steamId = entry.steamUrl.match(/\/app\/(\d+)/)?.[1];
    const existing = result.games.find(game => game.id === entry.targetId || steamId && game.id === `steam-${steamId}`);
    if (entry.targetId && !existing) throw new Error(`다시보기 대상 게임을 찾지 못했습니다: ${entry.targetId}`);
    if (existing) {
      existing.videos = [...existing.videos, ...entry.videos].filter((video, index, values) => values.findIndex(item => item.url === video.url) === index);
      continue;
    }
    result.games.push({
      id: steamId ? `steam-${steamId}` : `video-${entry.id}`, title: entry.title, steamUrl: entry.steamUrl,
      image: entry.image, media: [],
      tagline: entry.tagline || entry.summary.replace(/\s+/g, ' ').slice(0, 200) || '다시보기로 남긴 플레이 기록', summary: entry.summary, genres: entry.genres,
      players: '', price: '', releaseDate: '', steamRating: '', tier: '', recordType: 'video', videos: entry.videos,
      // A video record has no inferred review, recommendation or rating.
      reviews: [{ id: entry.playedAt || '', date: entry.playedAt, episode: '', tier: '', scores: null, score: null, oneLine: '', body: '', playTime: '', recommend: '' }],
    });
  }
  result.games.sort((a, b) => b.reviews[0].date.localeCompare(a.reviews[0].date) || (b.reviews[0].id || "").localeCompare(a.reviews[0].id || ""));
  return result;
}
