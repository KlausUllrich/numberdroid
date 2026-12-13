import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyRemoteRoute } from '../apps/studio-remote/src/remote-route-policy.js';
import { packPlaytest, playtestManifest } from '../apps/studio-server/public/room-playtest.js';
import { createRoomPreviewScene } from '../packages/preview/src/room-preview-scene.js';
import { spatialAliases } from '../packages/domain/src/asset-spatial-geometry.js';

function fixture(rotation = 0, metadata = {}) {
  const projectId = 'project.private';
  const pin = { assetId: 'asset.table', assetVersion: 4, metadataVersion: 3 };
  const asset = {
    ...pin, kind: 'prop', name: 'Private asset name', lifecycle: 'DRAFT',
    sliceBinding: { projectId, digest: 'c'.repeat(64), mediaType: 'image/png', width: 192, height: 128 },
    metadata: {
      spanTiles: { width: 3, height: 2 }, anchor: { x: 1, y: 1 },
      runtimeEligible: true, navigation: { effect: 'blocked', cost: null },
      collision: { mode: 'parts', bounds: null, parts: [{ x: 0, y: 0, width: 1, height: 1 }] },
      ...metadata,
    },
  };
  const room = {
    projectId, roomVariantId: 'room.private', version: 7, displayName: 'Küche 🪴',
    contentFingerprint: 'd'.repeat(64), width: 5, height: 5, findings: [],
    placements: [{ ...pin, placementId: 'table', anchor: { x: 1, y: 1 }, rotation, layer: 'SET_DRESSING' }],
    voidCells: [{ x: 0, y: 0 }], blockedCells: [{ x: 4, y: 4 }],
  };
  const scene = createRoomPreviewScene({ projectId, projectRevision: 11, room, assets: [asset] });
  return { room, asset, scene, manifest: () => playtestManifest(scene, room, () => asset) };
}

test('playtest uses rotated logical collision, separate outside and blocked cells, and blocked fallback', () => {
  for (const [rotation, x, y] of [[0, 1, 1], [90, 2, 1], [180, 3, 2], [270, 1, 3]]) {
    const { collision } = fixture(rotation).manifest();
    assert.equal(collision[0][0], ' ');
    assert.equal(collision[4][4], '#');
    assert.equal(collision[y][x], '#');
    assert.equal(collision.join('').replaceAll('.', ''), ' ##');
  }
  const blocked = fixture(90, { collision: { mode: 'none', bounds: null, parts: [] } });
  assert.deepEqual(blocked.manifest().collision, [' ....', '.##..', '.##..', '.##..', '....#']);
});

test('playtest preserves holes beside a rotated L-shaped spatial blocker', () => {
  const spatial = {
    schemaVersion: 1, coordinateSpace: 'image-pixels', unitsPerPixel: { x: 1 / 64, y: 1 / 64 },
    placementBounds: { x: 0, y: 0, width: 192, height: 128 }, anchor: { x: 64, y: 64 },
    blockingRegions: [{ regionId: 'leg', name: 'L', shape: { kind: 'polygon',
      points: [[0, 0], [64, 0], [64, 64], [192, 64], [192, 128], [0, 128]].map(([x, y]) => ({ x, y })),
    } }],
  };
  const example = fixture(90, { spatial, ...spatialAliases(spatial) });
  assert.deepEqual(example.manifest().collision, [' ....', '.##..', '.#...', '.#...', '....#']);
});

test('stale assets, foreign images, shifted placements, room errors and absent play space are rejected', () => {
  for (const mutate of [
    ({ asset }) => { asset.assetVersion += 1; },
    ({ asset }) => { asset.metadataVersion += 1; },
    ({ asset }) => { asset.sliceBinding.projectId = 'project.other'; },
    ({ asset }) => { asset.sliceBinding.digest = 'b'.repeat(64); },
    ({ room }) => { room.placements[0].anchor.x += 1; },
    ({ room }) => { room.voidCells[0].x += 1; },
    ({ room }) => { room.blockedCells.length = 0; },
    ({ room }) => { room.contentFingerprint = 'a'.repeat(64); },
    ({ room }) => { room.findings.push({ severity: 'ERROR' }); },
    ({ asset }) => { asset.metadata.runtimeEligible = false; },
    ({ asset }) => { asset.metadata.navigation.effect = 'cost'; },
    ({ room }) => {
      room.blockedCells = Array.from({ length: 24 }, (_, i) => ({ x: (i + 1) % 5, y: Math.floor((i + 1) / 5) }));
    },
  ]) {
    const example = fixture();
    mutate(example);
    assert.throws(example.manifest);
  }
});

test('the portable envelope contains only the public fields and one image after a byte-counted UTF-8 header', async () => {
  const manifest = fixture().manifest();
  const bytes = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);
  const file = packPlaytest(manifest, new Blob([bytes], { type: 'image/png' }));
  const data = Buffer.from(await file.arrayBuffer());
  assert.equal(data.toString('ascii', 0, 8), 'SFRM0001');
  const end = 12 + data.readUInt32LE(8);
  assert.deepEqual(JSON.parse(data.toString('utf8', 12, end)), {
    name: 'Küche 🪴', version: 7, fingerprint: 'd'.repeat(64), width: 5, height: 5,
    collision: [' ....', '.#...', '.....', '.....', '....#'],
  });
  assert.deepEqual([...data.subarray(end)], [...bytes]);
  assert.throws(() => packPlaytest(manifest, null), /render/);
  assert.throws(() => packPlaytest(manifest, { type: 'image/png', size: 32 * 1024 * 1024 }), /32 MiB/);
});

test('the local-only helper is inaccessible through the remote read-only service', () => {
  assert.equal(classifyRemoteRoute({ method: 'GET', target: '/room-playtest.js' }).allowed, false);
});
