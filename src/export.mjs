export const TIERS = ['SS', 'S', 'A', 'B', 'C', 'D', 'F'];
const text = value => typeof value === 'string' ? value : '';
const sameGame = (game, item) => game && (game.id === item.gameId && game.title === item.title || game.title === item.title);
const safeUrl = value => {
  try { const url = new URL(text(value)); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
};
const scoresOf = raw => {
  const entries = ['fun', 'quality', 'stream', 'value'].map(key => [key, raw?.[key]]);
  return entries.every(([, value]) => value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 10)
    ? Object.fromEntries(entries.map(([key, value]) => [key, Number(value)])) : null;
};

export function originalReviewTier(state, item) {
  // A later placement must never overwrite the grade in an already-written review.
  // Only explicit grade lines count; mentions of other games inside prose do not.
  const written = [...text(state.reviewText).matchAll(/^\s*(?:등급|최종\s*등급|티어)\s*[:：]\s*(SS|S|A|B|C|D|F)(?=\s|\(|$)/gim)].at(-1)?.[1]?.toUpperCase();
  if (TIERS.includes(written)) return written;
  const winnerMatches = state.winnerId === item.gameId;
  if (winnerMatches && TIERS.includes(state.tier)) return state.tier;
  const saved = (state.tierHistory || []).find(entry => entry.gameId === item.gameId && entry.title === item.title && (!entry.sourceSessionId || entry.sourceSessionId === item.sourceSessionId));
  return TIERS.includes(saved?.tier) ? saved.tier : '';
}

// Explicit public fields only. No chat, account settings, candidates or server state.
export function exportArchive(sessions, generatedAt = new Date().toISOString()) {
  const ordered = [...sessions].sort((a, b) => a.id.localeCompare(b.id));
  const latest = ordered.at(-1)?.state || {};
  const byId = new Map(ordered.map(session => [session.id, session.state]));
  const board = latest.tierHistory || [];
  const records = new Map();
  for (const session of ordered) {
    for (const item of session.state.tierHistory || []) {
      // A carried-forward tier is a placement, not another playthrough.
      if (item.sourceSessionId && item.sourceSessionId !== session.id) continue;
      const game = item.game || (session.state.games || []).find(game => sameGame(game, item));
      if (!game) continue;
      const source = item.sourceSessionId || session.id;
      const key = `${source}:${item.title}`;
      if (!item.scores && !session.state.oneLine && !session.state.reviewText) continue;
      records.set(key, { item, source, game });
    }
  }
  // A saved snapshot can retain the played game even after the source winner is cleared.
  for (const item of board) {
    const source = item.sourceSessionId;
    const state = byId.get(source);
    if (!state) continue;
    const game = item.game || (state.games || []).find(game => sameGame(game, item));
    if (game) records.set(`${source}:${item.title}`, { item, source, game });
  }
  const games = new Map();
  for (const { item, source, game } of records.values()) {
    const state = byId.get(source) || {};
    const appId = /^\d+$/.test(String(game.steamAppId || '')) ? String(game.steamAppId) : '';
    const id = appId ? `steam-${appId}` : `game-${encodeURIComponent(game.title.trim())}`;
    const existing = games.get(id);
    const scores = scoresOf(item.scores) || scoresOf(state.scores);
    const score = scores ? Math.round(Object.values(scores).reduce((sum, n) => sum + n, 0) / 4 * 10) / 10 : null;
    const placement = [...board].reverse().find(entry => entry.title === item.title && (!entry.sourceSessionId || entry.sourceSessionId === source));
    const review = {
      id: source, date: source.slice(0, 10), episode: text(state.brand?.episode),
      tier: originalReviewTier(state, item), scores, score,
      oneLine: text(item.oneLine ?? state.oneLine), body: text(state.reviewText),
      playTime: text(item.playTime ?? state.playTime), recommend: text(item.recommend ?? state.recommend),
    };
    const media = (game.media || []).map(value => safeUrl(typeof value === 'string' ? value : value?.src)).filter(Boolean);
    const image = safeUrl(item.media) || media[0] || '';
    const entry = {
      id, title: text(game.title), steamUrl: appId ? `https://store.steampowered.com/app/${appId}/` : safeUrl(game.steamUrl),
      tagline: text(game.tagline), summary: text(game.summary), image, media: media.slice(0, 6),
      genres: text(game.genre).split(/\s*[/,]\s*/).filter(Boolean),
      players: text(game.players), price: text(game.price), releaseDate: text(game.date), steamRating: text(game.rating),
      tier: placement && !placement.unassigned && TIERS.includes(placement.tier) ? placement.tier : '',
      reviews: [...(existing?.reviews || []).filter(previous => previous.id !== source), review].sort((a, b) => b.id.localeCompare(a.id)),
    };
    games.set(id, entry);
  }
  return {
    schemaVersion: 1, updatedAt: generatedAt,
    brand: { title: text(latest.brand?.title) || '똥겜녀', subtitle: '포포가 직접 해보고 남긴 게임 기록' },
    games: [...games.values()].sort((a, b) => b.reviews[0].date.localeCompare(a.reviews[0].date)),
  };
}
