import test from 'node:test';
import assert from 'node:assert/strict';
import { draftTagline, fetchSteamDraft, steamAppId } from '../src/steam-import.mjs';

test('Steam link fills the official title, image and a concise editable introduction', async () => {
  const result = await fetchSteamDraft('https://store.steampowered.com/app/4197610/Librarian/', {
    request: async () => ({ ok: true, json: async () => ({ 4197610: { success: true, data: { name: 'Librarian', header_image: 'https://example.com/header.jpg', short_description: 'Return scattered books to the proper places in an Arcane Library.', genres: [{ description: 'Simulation' }] } } }) }),
  });
  assert.equal(result.title, 'Librarian');
  assert.equal(result.image, 'https://example.com/header.jpg');
  assert.equal(result.tagline, '도서관에 흩어진 책 정리하는 게임');
});
test('reuses the owner’s existing description without inventing a play impression', () => {
  assert.equal(draftTagline({ steamAppId: '123', name: 'Test', short_description: 'A cleaning game.' }, [{ id: 'steam-123', tagline: '마녀 집 청소하는 게임' }]), '마녀 집 청소하는 게임');
  assert.equal(draftTagline({ name: 'Duck Sort', short_description: 'Organize all the ducks.' }), '오리 정리하는 게임');
  assert.equal(draftTagline({ name: 'Unknown', short_description: 'Explore a unique world.', genres: [{ description: 'Adventure' }] }), '모험 게임');
});
test('rejects unrelated URLs and reports unavailable Steam data', async () => {
  assert.equal(steamAppId('https://example.com/app/123'), '');
  await assert.rejects(fetchSteamDraft('https://example.com/app/123'), /Steam 상점 링크/);
  await assert.rejects(fetchSteamDraft('https://store.steampowered.com/app/123/', { request: async () => ({ ok: true, json: async () => ({ 123: { success: false } }) }) }), /찾지 못했습니다/);
});
