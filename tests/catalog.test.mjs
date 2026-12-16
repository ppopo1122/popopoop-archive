import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeCatalog, normalizeEntry } from '../src/catalog.mjs';

const archive = { games: [{ id: 'steam-123', title: '평가한 게임', tier: 'A', reviews: [{ date: '2026-12-01', score: 8, body: '리뷰' }] }] };
const video = { title: '첫 플레이', url: 'https://www.youtube.com/watch?v=example' };

test('video-only games never acquire scores, recommendations or tiers', () => {
  const result = mergeCatalog(archive, [{ id: 'legacy', title: '예전 게임', playedAt: '2025-01-01', videos: [video] }]);
  const game = result.games.find(game => game.title === '예전 게임');
  assert.equal(game.recordType, 'video');
  assert.equal(game.tier, '');
  assert.equal(game.reviews[0].score, null);
  assert.equal(game.reviews[0].recommend, '');
  assert.deepEqual(game.videos, [video]);
  assert.equal(archive.games.length, 1);
});

test('VODs attach to existing reviews without replacing the rating or review', () => {
  const result = mergeCatalog(archive, [{ id: 'attach', targetId: 'steam-123', videos: [video, video] }]);
  assert.equal(result.games.length, 1);
  assert.equal(result.games[0].reviews[0].score, 8);
  assert.equal(result.games[0].reviews[0].body, '리뷰');
  assert.equal(result.games[0].videos.length, 1);
});

test('Steam game matching avoids duplicate video and review records', () => {
  const result = mergeCatalog(archive, [{ id: 'same', title: '같은 게임', steamUrl: 'https://store.steampowered.com/app/123/', videos: [video] }]);
  assert.equal(result.games.length, 1);
  assert.equal(result.games[0].recordType, 'review');
  assert.equal(result.games[0].videos.length, 1);
});

test('unsafe links, invalid dates, missing titles and missing targets are rejected', () => {
  assert.throws(() => normalizeEntry({ id: 'bad', title: '게임', videos: [{ url: 'javascript:alert(1)' }] }), /https/);
  assert.throws(() => normalizeEntry({ id: 'bad', title: '게임', playedAt: '2026-02-30', videos: [video] }), /날짜/);
  assert.throws(() => normalizeEntry({ id: 'bad', videos: [video] }), /이름/);
  assert.throws(() => normalizeEntry({ id: 'bad', title: '게임', videos: [] }), /하나 이상/);
  assert.throws(() => mergeCatalog(archive, [{ id: 'bad', targetId: 'missing', videos: [video] }]), /찾지 못했습니다/);
});


test('per-video live dates survive save and export, while unknown dates remain unset', () => {
  const videos = [{ ...video, liveDate: '2026-12-03' }, { title: '2편', url: 'https://example.com/second' }];
  const result = mergeCatalog(archive, [{ id: 'dated-vods', targetId: 'steam-123', videos }]);
  assert.equal(result.games[0].videos[0].liveDate, '2026-12-03');
  assert.equal(result.games[0].videos[1].liveDate, undefined);
  assert.throws(() => normalizeEntry({ id: 'bad-date', targetId: 'steam-123', videos: [{ ...video, liveDate: '2026-02-30' }] }), /라이브 날짜/);
});


test('video-only card summaries preserve an editable single-line introduction', () => {
  const result = mergeCatalog(archive, [{ id: 'intro', title: '과거 게임', tagline: '마법 도서관을 정리하는\n힐링 게임', videos: [video] }]);
  const game = result.games.find(game => game.id === 'video-intro');
  assert.equal(game.tagline, '마법 도서관을 정리하는 힐링 게임');
  assert.equal(game.reviews[0].oneLine, '');
  const fallback = mergeCatalog(archive, [{ id: 'fallback', title: '게임', summary: '직접 쓴 소개', videos: [video] }]);
  assert.equal(fallback.games.find(game => game.id === 'video-fallback').tagline, '직접 쓴 소개');
});
