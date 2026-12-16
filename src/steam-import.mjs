import { httpsUrl } from './catalog.mjs';

export function steamAppId(value) {
  try { const url = new URL(value); return url.protocol === 'https:' && url.hostname === 'store.steampowered.com' && !url.username && !url.password ? url.pathname.match(/^\/app\/(\d+)(?:\/|$)/)?.[1] || '' : ''; } catch { return ''; }
}
export const cleanSteamText = value => String(value || '').replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export function draftTagline(details, known = []) {
  const existing = known.find(game => (String(game.steamAppId || game.id?.replace(/^steam-/, '')) === String(details.steamAppId) || game.title === details.name) && /[가-힣]/.test(game.tagline || '') && game.tagline.length <= 90 && !/다시보기로 남긴|입력하세요/.test(game.tagline));
  if (existing) return existing.tagline;
  const description = cleanSteamText(details.short_description);
  const source = `${details.name || ''} ${description}`.toLowerCase();
  const rules = [
    [/(library|도서관)/, /(book|책)/, /(tidy|sort|organiz|return|정리)/, '도서관에 흩어진 책 정리하는 게임'],
    [/(potion|포션)/, /(sort|organiz|shelv|tidy|정리)/, /./, '포션 제자리에 정리하는 게임'],
    [/(duck|오리)/, /(sort|organiz|tidy|정리)/, /./, '오리 정리하는 게임'],
    [/(clean|wash|청소|씻)/, /(witch|마녀)/, /./, '마녀 집 어질러진 물건 정리하는 게임'],
    [/(clean|wash|청소|씻)/, /(beach|해변)/, /./, '해변 돌아다니면서 쓰레기 치우는 게임'],
    [/(clean|wash|청소|씻)/, /./, /./, '더러워진 곳 청소하는 게임'],
    [/(repair|수리)/, /(electronic|전자|기계)/, /./, '고장 난 전자제품 뜯고 고치는 게임'],
    [/(raccoon|라쿤)/, /(trash|garbage|쓰레기)/, /./, '쓰레기 뒤지는 라쿤게임'],
    [/(photo|사진)/, /(cat|고양이)/, /./, '숨어있는 고양이 사진 찍는 게임'],
    [/(haystack|건초)/, /(needle|바늘)/, /./, '건초 뒤져서 바늘 찾는 게임'],
    [/(loading|로딩)/, /(game|게임)/, /./, '게임 하려고 로딩부터 하는 게임'],
    [/(detective|investigat|추리|수사)/, /(murder|살인|살해)/, /./, '살인사건 단서 모아서 범인 찾는 추리게임'],
    [/(fish|낚시)/, /./, /./, '물고기 낚으러 다니는 게임'],
    [/(incremental|인크리멘탈)/, /./, /./, '벌고 강화하고 또 버는 인크리멘탈 게임'],
    [/(idle|방치형)/, /./, /./, '켜두고 성장시키는 방치형 게임'],
    [/(organiz|tidy|sorting|정리)/, /./, /./, '어질러진 물건 제자리에 정리하는 게임'],
  ];
  for (const [a, b, c, line] of rules) if (a.test(source) && b.test(source) && c.test(source)) return line;
  // For other Korean descriptions keep the main sentence, without marketing prompts.
  if (/[가-힣]/.test(description)) {
    let line = description.split(/(?<=[.!?])\s/)[0].replace(/^(여러분은|당신은|플레이어는)\s*/, '').replace(/[.!?]+$/, '');
    line = line.replace(/하십시오$/, '하는 게임').replace(/하세요$/, '하는 게임').replace(/입니다$/, '').trim();
    if (line.length <= 75) return /게임$/.test(line) ? line : `${line} 게임`;
  }
  const genreMap = { Adventure: '모험', Action: '액션', Simulation: '시뮬레이션', Strategy: '전략', 'RPG': 'RPG', Casual: '캐주얼', Racing: '레이싱', Sports: '스포츠', Puzzle: '퍼즐', Indie: '인디' };
  const genres = (details.genres || []).map(item => genreMap[item.description] || item.description).filter(genre => genre && !['인디', '무료', 'Free To Play'].includes(genre));
  return genres.length ? `${[...new Set(genres)].slice(0, 2).join(' / ')} 게임` : `${details.name || 'Steam'} 게임`;
}

export async function fetchSteamDraft(value, { request = fetch, knownGames = [] } = {}) {
  const id = steamAppId(value);
  if (!id) throw new Error('Steam 상점 링크를 확인해주세요.');
  const response = await request(`https://store.steampowered.com/api/appdetails?appids=${id}&l=korean&cc=kr`, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Steam 정보를 가져오지 못했습니다. 잠시 후 다시 시도해주세요.');
  const entry = (await response.json())?.[id];
  if (!entry?.success || !entry.data) throw new Error('Steam 게임 정보를 찾지 못했습니다.');
  const details = { ...entry.data, steamAppId: id };
  return {
    steamUrl: `https://store.steampowered.com/app/${id}/`, title: cleanSteamText(details.name),
    image: httpsUrl(details.header_image), tagline: draftTagline(details, knownGames),
    summary: cleanSteamText(details.short_description), genres: (details.genres || []).map(item => cleanSteamText(item.description)).filter(Boolean),
  };
}
