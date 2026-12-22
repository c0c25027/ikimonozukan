import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SPECIES } from '../src/data/game-data.js';
import { samplePhotos } from '../src/lib/assets.js';
import { IdentificationError, IdentificationService } from '../src/services/IdentificationService.js';
import { AiProvider } from '../src/services/providers/AiProvider.js';
import { DemoProvider } from '../src/services/providers/DemoProvider.js';

const OWN_PHOTO = 'data:image/jpeg;base64,AAAA';
const reply = (status, body) => async () => new Response(JSON.stringify(body), { status });
const aiProvider = (fetchFn) =>
  new AiProvider('/api/identify', { fetchFn, toBlob: async (photo) => new Blob([photo], { type: 'image/jpeg' }) });

test('体験用の例は6種すべてにあり、例だと分かる印と、100%を超えない数字が付きます', async () => {
  const service = new IdentificationService(new DemoProvider());
  assert.equal(service.usesNetwork, false);
  for (const { speciesId } of SPECIES) {
    const { source, candidates } = await service.judge(samplePhotos(speciesId));
    assert.equal(source, 'demo');
    assert.equal(candidates[0].speciesId, speciesId);
    assert.equal(candidates.length, 3);
    assert.ok(candidates.reduce((sum, c) => sum + c.score, 0) <= 1, speciesId);
  }
});

test('体験版は、本人の写真を判定しません(見せかけの結果を出しません)', async () => {
  const service = new IdentificationService(new DemoProvider());
  assert.equal(service.canJudge([OWN_PHOTO]), false);
  assert.equal(service.canJudge([...samplePhotos('konara'), OWN_PHOTO]), false);
  await assert.rejects(service.judge([OWN_PHOTO]), IdentificationError);
});

test('AI には写真をまとめて送り、候補を学名で図鑑と結び付けます', async () => {
  let sent;
  const service = new IdentificationService(
    aiProvider(async (url, init) => {
      sent = { url, images: init.body.getAll('images') };
      return new Response(
        JSON.stringify({
          candidates: [
            { scientificName: 'Quercus acutissima', commonName: 'x', score: 0.8 },
            { scientificName: 'Quercus variabilis', commonName: '', score: 0.1 },
            { scientificName: 'a', commonName: 'a', score: 0.05 },
            { scientificName: 'b', commonName: 'b', score: 0.01 },
          ],
        }),
      );
    }),
  );
  const { source, candidates } = await service.judge(['1', '2']);
  assert.equal(source, 'ai');
  assert.equal(candidates.length, 3);
  assert.deepEqual([candidates[0].speciesId, candidates[0].name, candidates[0].score], ['kunugi', 'クヌギ', 0.8]);
  assert.deepEqual([candidates[1].speciesId, candidates[1].name], [null, 'Quercus variabilis']);
  assert.equal(sent.url, '/api/identify');
  assert.deepEqual(await Promise.all(sent.images.map((image) => image.text())), ['1', '2']);
});

test('AI の失敗は、画面に出せる文とやり直せるかに変わります', async () => {
  const run = (fetchFn) => aiProvider(fetchFn).judge([OWN_PHOTO]);
  await assert.rejects(run(reply(429, { error: 'quota', retriable: false })), (error) => {
    assert.ok(error instanceof IdentificationError);
    assert.match(error.message, /回数/);
    return error.retriable === false;
  });
  await assert.rejects(run(reply(503, { error: 'unknown_code', retriable: true })), { retriable: true });
  await assert.rejects(run(async () => Promise.reject(new TypeError('offline'))), { retriable: true });
  await assert.rejects(run(async () => new Response('<html>')), { retriable: true });
});
