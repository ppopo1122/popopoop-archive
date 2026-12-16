import test from 'node:test';
import assert from 'node:assert/strict';
import { broadcastDate, fillMissingLiveDates, soopVideoId } from '../src/vod-dates.mjs';

test('uses broadcast start, never the following-day upload date', () => {
  assert.equal(broadcastDate({ data: { broad_start: '2026-12-03 11:01:27', write_tm: '2026-12-04 00:00:19' } }), '2026-12-03');
  assert.equal(broadcastDate({ data: { write_tm: '2026-12-04 00:00:19' } }), '');
  assert.equal(broadcastDate({ data: { broad_start: '2026-02-30 11:00:00' } }), '');
});
test('only resolves SOOP video links and reuses one lookup for timestamped segments', async () => {
  assert.equal(soopVideoId('https://example.com/player/1'), '');
  const entries = [{ videos: [
    { url: 'https://vod.sooplive.com/player/214329401?change_second=3860' },
    { url: 'https://vod.sooplive.com/player/214329401?change_second=29281' },
    { url: 'https://example.com/video' },
    { url: 'https://vod.sooplive.com/player/2', liveDate: '2026-01-01' },
  ] }];
  let calls = 0;
  const result = await fillMissingLiveDates(entries, async (url, options) => {
    calls++;
    assert.equal(url, 'https://api.m.sooplive.com/station/video/a/view');
    assert.equal(options.body.get('nTitleNo'), '214329401');
    return { ok: true, json: async () => ({ data: { broad_start: '2026-12-03 11:01:27' } }) };
  });
  assert.equal(calls, 1);
  assert.equal(result.entries[0].videos[0].liveDate, '2026-12-03');
  assert.equal(result.entries[0].videos[1].liveDate, '2026-12-03');
  assert.equal(result.entries[0].videos[2].liveDate, undefined);
  assert.equal(result.entries[0].videos[3].liveDate, '2026-01-01');
  assert.equal(entries[0].videos[0].liveDate, undefined);
});
test('failed metadata requests leave the date unknown without inventing it', async () => {
  const result = await fillMissingLiveDates([{ videos: [{ url: 'https://vod.sooplive.com/player/1' }] }], async () => { throw new Error('offline'); });
  assert.equal(result.entries[0].videos[0].liveDate, undefined);
  assert.equal(result.warnings.length, 1);
});
