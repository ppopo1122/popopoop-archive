import test from 'node:test';
import assert from 'node:assert/strict';
import { exportArchive } from '../src/export.mjs';

const game = { id: 'g', title: 'Test Game', steamAppId: '123', media: ['https://example.com/image.jpg'], genre: '퍼즐 / 추리', rating: '매우 긍정적' };
const scores = { fun: 8, quality: 9, stream: 6, value: 7 };
const state = { games: [game], winnerId: 'g', scores, reviewText: '직접 작성한 리뷰', oneLine: '한줄평', tier: 'A', brand: { title: '똥겜녀', episode: '01' }, tierHistory: [{ gameId: 'g', title: game.title, sourceSessionId: '2026-01-01-001', tier: 'A' }], chatVoters: ['private-user'], settings: { soopBjId: 'private-id' } };

test('exports only public reviewed records and keeps source input unchanged', () => {
  const sessions = [{ id: '2026-01-01-001', state: structuredClone(state) }];
  const before = JSON.stringify(sessions);
  const output = exportArchive(sessions, '2026-01-02T00:00:00Z');
  assert.equal(output.games.length, 1);
  assert.equal(output.games[0].reviews[0].score, 7.5);
  assert.deepEqual(output.games[0].genres, ['퍼즐', '추리']);
  assert.equal(output.games[0].reviews[0].body, '직접 작성한 리뷰');
  assert.ok(!JSON.stringify(output).includes('private-'));
  assert.equal(JSON.stringify(sessions), before);
});

test('a cleared winner is resolved through the saved evaluation snapshot', () => {
  const s = structuredClone(state);
  s.winnerId = null;
  s.games = [];
  s.tierHistory[0].game = game;
  const output = exportArchive([{ id: '2026-01-01-001', state: s }]);
  assert.equal(output.games[0].title, game.title);
  assert.equal(output.games[0].reviews[0].body, state.reviewText);
});

test('latest tier placement overrides the original tier without fabricating another review', () => {
  const later = { ...structuredClone(state), scores: { fun: 0, quality: 0, stream: 0, value: 0 }, reviewText: '', oneLine: '', tierHistory: [{ ...state.tierHistory[0], tier: 'SS' }] };
  const output = exportArchive([{ id: '2026-01-01-001', state }, { id: '2026-02-01-001', state: later }]);
  assert.equal(output.games.length, 1);
  assert.equal(output.games[0].tier, 'SS');
  assert.equal(output.games[0].reviews.length, 1);
  assert.equal(output.games[0].reviews[0].score, 7.5);
});

test('multiple playthroughs remain grouped and latest review is first', () => {
  const later = { ...structuredClone(state), reviewText: '다시 플레이한 리뷰', tierHistory: [{ ...state.tierHistory[0], sourceSessionId: '2026-02-01-001', tier: 'S' }] };
  const output = exportArchive([{ id: '2026-01-01-001', state }, { id: '2026-02-01-001', state: later }]);
  assert.equal(output.games.length, 1);
  assert.equal(output.games[0].reviews.length, 2);
  assert.equal(output.games[0].reviews[0].body, '다시 플레이한 리뷰');
});

test('unassigned games stay in the archive, missing scores stay missing, unsafe URLs are excluded', () => {
  const s = structuredClone(state);
  s.tierHistory[0].unassigned = true;
  s.scores = {};
  s.games[0].media = ['javascript:alert(1)', 'file:///private.png', 'https://example.com/safe.jpg'];
  const output = exportArchive([{ id: '2026-01-01-001', state: s }]);
  assert.equal(output.games[0].tier, '');
  assert.equal(output.games[0].reviews[0].score, null);
  assert.deepEqual(output.games[0].media, ['https://example.com/safe.jpg']);
});
