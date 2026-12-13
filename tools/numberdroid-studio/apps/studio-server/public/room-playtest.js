import { blockingCells, resolveAssetSpatialGeometry, transformAssetSpatialGeometry } from '../../../packages/domain/src/asset-spatial-geometry.js';
import { roomAssetPinKey } from './room-pinned-assets-state.js';
import { assertRoomPreviewSceneBinding, roomPreviewTopDownDrawOrder, validateRoomPreviewResource } from './room-preview-state.js';

const CELL = 64;
const MAX_FILE = 32 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 16 * 1024 * 1024;
const STALE = 'The saved room changed. Reopen Studio preview to download the current version.';
const BAD_IMAGE = 'An exact PNG could not be verified. Reload the saved room and check its images.';

function requirePlaytest(condition, message) {
  if (!condition) {
    const error = new Error(message);
    error.name = 'PlaytestError';
    throw error;
  }
}

// Use the saved navigation geometry, never sprite bounds or pixel transparency.
export function playtestManifest(scene, room, assetFor) {
  const { width, height, version, displayName: name, contentFingerprint: fingerprint } = room;
  assertRoomPreviewSceneBinding(scene, {
    projectId: scene.source.projectId, projectRevision: scene.source.projectRevision,
    roomVariantId: room.roomVariantId, roomVersion: version,
  });
  requirePlaytest((room.projectId === undefined || room.projectId === scene.source.projectId)
    && scene.source.roomContentFingerprint === fingerprint
    && scene.room.bounds.width === width && scene.room.bounds.height === height
    && scene.room.displayName === name && room.placements.length === scene.entities.length, STALE);
  requirePlaytest([width, height].every(n => Number.isInteger(n) && n >= 1 && n <= 64)
    && typeof name === 'string' && name.trim() && name.length <= 160 && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(name),
    'Check the room name and dimensions before downloading.');
  requirePlaytest(![...room.findings, ...scene.room.findings, ...scene.findings].some(f => f.severity === 'ERROR'),
    'Fix the saved room errors before downloading a playtest.');
  // Both projections are canonical row-major. The PNG and its collision grid
  // must refer to the same usable cells even after a pending UI refresh.
  for (const key of ['voidCells', 'blockedCells']) {
    const saved = room[key] ?? [];
    const preview = scene.room[key];
    requirePlaytest(saved.length === preview.length
      && saved.every(({ x, y }, i) => preview[i].x === x && preview[i].y === y), STALE);
  }
  const cells = Array.from({ length: height }, () => Array(width).fill('.'));
  const block = ({ x, y }) => {
    requirePlaytest(cells[y]?.[x] === '.' || cells[y]?.[x] === '#', 'Check the room blocking and outside cells.');
    cells[y][x] = '#';
  };
  for (const { x, y } of room.voidCells ?? []) {
    requirePlaytest(cells[y]?.[x] === '.', 'Check the outside cells in the saved room.');
    cells[y][x] = ' ';
  }
  for (const cell of room.blockedCells ?? []) block(cell);
  const entities = new Map(scene.entities.map(entity => [entity.entityId, entity]));
  for (const placement of room.placements) {
    const entity = entities.get(placement.placementId);
    const asset = assetFor(placement);
    requirePlaytest(asset && entity && roomAssetPinKey(asset) === roomAssetPinKey(placement)
      && roomAssetPinKey(entity.source) === roomAssetPinKey(placement)
      && entity.source.rotation === placement.rotation && entity.source.layer === placement.layer
      && entity.logicalFootprint.x === placement.anchor.x && entity.logicalFootprint.y === placement.anchor.y
      && asset.sliceBinding.projectId === scene.source.projectId
      && entity.segments.every(({ artifact }) => artifact.digest === asset.sliceBinding.digest
        && artifact.pixelSize.width === asset.sliceBinding.width && artifact.pixelSize.height === asset.sliceBinding.height), STALE);
    entities.delete(placement.placementId);
    const { metadata } = asset;
    requirePlaytest(metadata.runtimeEligible === true,
      'A placed asset is Studio-only. Set its intended use to “Intended for game use”, then place the updated version and save.');
    requirePlaytest(!asset.findings?.some(f => f.severity === 'ERROR'),
      'Fix errors in the placed assets and save the updated versions in the room.');
    requirePlaytest(['passable', 'blocked'].includes(metadata.navigation?.effect)
      && (metadata.spatial ? metadata.collision?.mode === 'spatial' : ['none', 'bounds', 'parts'].includes(metadata.collision?.mode)),
      'Check the blocking settings. Playtests support passable or blocked movement only.');
    const geometry = transformAssetSpatialGeometry(resolveAssetSpatialGeometry(asset), {
      origin: placement.anchor, rotation: placement.rotation,
    });
    for (const cell of blockingCells(geometry, { width, height })) block(cell);
  }
  const collision = cells.map(row => row.join(''));
  requirePlaytest(collision.some(row => row.includes('.')), 'Leave at least one free cell for the player.');
  return { name, version, fingerprint, width, height, collision };
}

export function packPlaytest(manifest, png) {
  const json = new TextEncoder().encode(JSON.stringify(manifest));
  const header = new Uint8Array(12);
  header.set(new TextEncoder().encode('SFRM0001'));
  new DataView(header.buffer).setUint32(8, json.length, true);
  requirePlaytest(png?.type === 'image/png' && png.size > 0, 'Could not render the room image.');
  requirePlaytest(json.length <= 32768 && header.length + json.length + png.size <= MAX_FILE,
    'The playtest exceeds 32 MiB. Try a smaller room.');
  return new Blob([header, json, png], { type: 'application/octet-stream' });
}

async function loadImage(resource, signal) {
  const response = await fetch(resource.resourcePath, { signal, mode: 'same-origin', redirect: 'error' });
  requirePlaytest(response.ok && response.headers.get('content-type') === 'image/png'
    && Number(response.headers.get('content-length')) <= MAX_FILE, BAD_IMAGE);
  const bytes = await response.arrayBuffer();
  const header = new DataView(bytes);
  requirePlaytest(bytes.byteLength >= 33 && bytes.byteLength <= MAX_FILE
    && header.getUint32(0) === 0x89504e47 && header.getUint32(4) === 0x0d0a1a0a
    && header.getUint32(16) === resource.pixelSize.width && header.getUint32(20) === resource.pixelSize.height,
    BAD_IMAGE);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  requirePlaytest(Array.from(hash, b => b.toString(16).padStart(2, '0')).join('') === resource.digest, BAD_IMAGE);
  return createImageBitmap(new Blob([bytes], { type: 'image/png' }));
}

// Draw only the portable scene. Guides, editor UI, private identifiers and
// original source files never become part of the downloaded snapshot.
export async function renderPlaytest(scene, manifest, imageMatrix, signal) {
  const canvas = document.createElement('canvas');
  canvas.width = manifest.width * CELL;
  canvas.height = manifest.height * CELL;
  const ctx = canvas.getContext('2d');
  requirePlaytest(ctx, 'Canvas is unavailable. Try a smaller room or a different browser.');
  ctx.scale(CELL, CELL);
  const entities = new Map(scene.entities.map(entity => [entity.entityId, entity]));
  const bitmaps = new Map();
  let pixels = 0;
  try {
    for (const { entityId, segmentId } of roomPreviewTopDownDrawOrder(scene)) {
      signal.throwIfAborted();
      const entity = entities.get(entityId);
      const segment = entity.segments.find(entry => entry.segmentId === segmentId);
      const resource = validateRoomPreviewResource(segment.artifact, scene.source.projectId);
      const { width, height } = resource.pixelSize;
      if (!bitmaps.has(resource.digest)) {
        requirePlaytest(width * height <= MAX_IMAGE_PIXELS, 'A saved image is too large for a playtest.');
        if (pixels + width * height > MAX_IMAGE_PIXELS) {
          for (const bitmap of bitmaps.values()) bitmap.close();
          bitmaps.clear();
          pixels = 0;
        }
        bitmaps.set(resource.digest, await loadImage(resource, signal));
        pixels += width * height;
      }
      const image = bitmaps.get(resource.digest);
      requirePlaytest(image.width === width && image.height === height, BAD_IMAGE);
      const area = segment.visualExtent;
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.x, area.y, area.width, area.height);
      ctx.clip();
      ctx.transform(...imageMatrix(segment, entity.source.rotation));
      ctx.drawImage(image, 0, 0);
      ctx.restore();
    }
    for (const { x, y } of scene.room.voidCells) ctx.clearRect(x, y, 1, 1);
    const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    return packPlaytest(manifest, png);
  } finally {
    for (const bitmap of bitmaps.values()) bitmap.close();
    canvas.width = canvas.height = 0;
  }
}
