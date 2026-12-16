import test from 'node:test';
import assert from 'node:assert/strict';
import { fillMissingSteamImages } from '../src/steam-images.mjs';
import { mergeCatalog } from '../src/catalog.mjs';

test('video-only imports use the real hashed Steam header image instead of a guessed path', async () => {
  const actual = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4197610/real-hash/header.jpg?t=123';
  const input = [{ id: 'library', title: 'Librarian', steamUrl: 'https://store.steampowered.com/app/4197610/Librarian/', videos: [{ url: 'https://example.com/video' }] }];
  const result = await fillMissingSteamImages(input, async url => {
    assert.match(url, /appids=4197610/);
    return { ok: true, json: async () => ({ 4197610: { success: true, data: { header_image: actual } } }) };
  });
  assert.equal(result.entries[0].image, actual);
  assert.equal(mergeCatalog({ games: [] }, result.entries).games[0].image, actual);
  assert.equal(input[0].image, undefined);
});

test('custom images are preserved and Steam failures never produce a fabricated URL', async () => {
  const input = [{ id: 'custom', title: 'Game', steamUrl: 'https://store.steampowered.com/app/123/', image: 'https://example.com/my-image.png', videos: [] }];
  const custom = await fillMissingSteamImages(input, async () => { throw new Error('should not fetch'); });
  assert.equal(custom.entries[0].image, input[0].image);
  const result = await fillMissingSteamImages([{ ...input[0], image: '' }], async () => { throw new Error('offline'); });
  assert.equal(result.entries[0].image, '');
  assert.equal(result.warnings.length, 1);
});


test('imports a missing Steam description even when the thumbnail is already saved', async () => {
  const input = [{ id: 'intro', title: 'Game', steamUrl: 'https://store.steampowered.com/app/123/', image: 'https://example.com/kept.jpg' }];
  const request = async () => ({ ok: true, json: async () => ({ 123: { success: true, data: { header_image: 'https://example.com/other.jpg', short_description: '<b>책</b>을 정리하는 &amp; 힐링 게임' } } }) });
  const result = await fillMissingSteamImages(input, request);
  assert.equal(result.entries[0].image, input[0].image);
  assert.equal(result.entries[0].tagline, '어질러진 물건 제자리에 정리하는 게임');
  const custom = await fillMissingSteamImages([{ ...input[0], tagline: '내가 쓴 한줄평' }], request);
  assert.equal(custom.entries[0].tagline, '내가 쓴 한줄평');
});
