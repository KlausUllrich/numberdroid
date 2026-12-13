// Standalone example. Only a new, disposable directory can become its workspace.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const root = fileURLToPath(new URL("../", import.meta.url));
const projectId = "numberdroid-playtest";
const roomVariantId = "room.familienquartier";
const roomArchetypeId = "template.family";
const width = 9;
const height = 6;
const owner = {
  actor: { id: "local.designer", kind: "human", displayName: "Local designer" },
  branchId: "branch.main", taskId: null, grantId: null,
};

function metadata(table) {
  return {
    role: table ? "furniture" : "base", tags: ["family"],
    variantGroup: table ? null : "family-floor", compatibilityGroups: [],
    spanTiles: table ? { width: 3, height: 2 } : { width: 1, height: 1 },
    anchor: table ? { x: 1, y: 1 } : { x: 0, y: 0 },
    attachment: "ground", rotationPolicy: "fixed",
    placement: { modes: ["manual"], wallSafe: !table, tags: [], confirmation: "confirmed" },
    // This playtest uses whole cells. TS-01 retains its own detailed collision geometry.
    collision: table
      ? { mode: "bounds", bounds: { x: 0, y: 0, width: 3, height: 2 }, parts: [] }
      : { mode: "none", bounds: null, parts: [] },
    navigation: { effect: table ? "blocked" : "passable", cost: null },
    runtimeEligible: true, connectors: [], continuityProfile: null,
    continuityTags: [], selectionPriority: 0, visualWeight: table ? "heavy" : "light", extensions: {},
  };
}

function placement(asset, layer, x, y) {
  const { assetId, assetVersion, metadataVersion } = asset;
  return {
    placementId: `placement.${layer}.${x}.${y}`, assetId, assetVersion, metadataVersion,
    layer, anchor: { x, y }, rotation: 0, variantTag: null, proposalId: null, proposalItemId: null,
  };
}

async function prepare(running, signal) {
  const { studioService, sourceIntakeStore, artifactStore, atlasPreviewWorker, jobStore } = running;
  if ((await studioService.listProjectsTrusted()).length) throw new Error("Expected an empty playtest workspace.");
  let revision = 0;
  async function execute(type, payload) {
    signal.throwIfAborted();
    const id = `playtest.${revision}.${type}`;
    const result = await studioService.execute({
      schemaVersion: 1, type, projectId, commandId: id, idempotencyKey: id,
      baseRevision: revision, expectedVersion: revision, dryRun: false, payload,
    }, owner);
    revision = result.revision;
    return result.value;
  }

  async function importCuts(key, name, bytes, expectedDigest, cuts) {
    const intakeId = `intake.${key}`;
    const sourceId = `source.${key}`;
    const atlasId = `atlas.${key}`;
    const artifact = await artifactStore.ingest(bytes, { mediaType: "image/png", expectedDigest });
    sourceIntakeStore.stage(artifact, {
      projectId, intakeId, idempotencyKey: intakeId, origin: "human_upload", createdRevision: revision,
    });
    await execute("source.intake.commit", {
      intakeId, sourceId, name, artifactUri: artifact.uri, mediaType: artifact.mediaType,
      byteSize: artifact.byteSize, width: artifact.width, height: artifact.height,
      provenance: {
        origin: "human_upload", prompt: null, negativePrompt: null, seed: null, provider: null,
        model: null, modelVersion: null, generator: null, parameters: {}, referenceArtifactUris: [], parentSourceIds: [],
      },
    });
    const note = "Existing Numberdroid artwork for this temporary example only.";
    await execute("source.review.propose", { sourceId, note });
    await execute("source.review.decide", { sourceId, disposition: "APPROVED", note });
    const definition = await execute("atlas.define.rects", {
      atlasId, sourceId, name, expectedAtlasVersion: 0,
      rectangles: cuts.map((cut, index) => ({
        ...cut, rectangleId: `rect.${key}.${index}`, included: true, pivot: null,
        transparentPaddingPolicy: "preserve_exact_rect", replacesSliceId: null, expectedSliceVersion: null,
      })),
    });
    const job = {
      atlasId, jobId: `job.${key}`, expectedAtlasVersion: definition.definitionVersion,
      expectedDefinitionFingerprint: definition.definitionFingerprint,
    };
    await execute("atlas.preview.slices", job);
    await atlasPreviewWorker.kick();
    const state = jobStore.get(projectId, job.jobId).state;
    if (state !== "SUCCEEDED") throw new Error(`${name} cut job ended in ${state}.`);
    const { slices } = await execute("atlas.commit.slices", job);
    const assets = [];
    for (const [index, cut] of cuts.entries()) {
      const slice = slices.find(entry => entry.rectangleId === `rect.${key}.${index}`);
      if (!slice) throw new Error(`Missing saved cut for ${cut.name}.`);
      assets.push(await execute("asset.save", {
        assetId: `asset.${key}.${index}`, operation: "create", expectedAssetVersion: 0, expectedMetadataVersion: 0,
        name: cut.name, kind: key === "table" ? "prop" : "surface", metadata: metadata(key === "table"),
        image: { mode: "saved-slice", sliceId: slice.sliceId, expectedSliceVersion: slice.version },
      }));
    }
    return assets;
  }

  await execute("project.create", {
    name: "Numberdroid · Playtest", ownerId: owner.actor.id,
    description: "Temporary room. Download a playtest before closing. Changes are discarded on exit.",
  });
  // Measured faces from materialize-family-floor.mjs, excluding the black gutters.
  const floor = await importCuts("floor", "Wohnmodul · Boden",
    await readFile(join(root, "art-source/approved/area-01-transfer-ship/floor-treatment/source/family-floor-3x3__source-approved__2026-08-18.png")),
    "ba50a566a31c846c52b739a73ed7911ff28f1335bf53bc745817b91344600468",
    [21, 430, 839].flatMap((y, row) => [20, 430, 840].map((x, col) => ({
      name: `Boden ${row * 3 + col + 1}`, x, y, width: 395, height: 394,
    }))));
  const tableSource = join(root, "art-source/recipes/transfer-hall/family-props/source/family-table-runtime.b64.00");
  const [table] = await importCuts("table", "Familientisch",
    Buffer.from(await readFile(tableSource, "utf8"), "base64"),
    "1eb0253d60df639678def53c4e25afd5fb52cac9a428d7098225729f41a3bfa3",
    [{ name: "Familientisch", x: 0, y: 0, width: 192, height: 128 }]);

  await execute("room.archetype.create", {
    roomArchetypeId, kind: "room", displayName: "Wohnmodul", tags: ["family"],
    dimensionPolicy: { width: { min: 3, preferred: width, max: 64 }, height: { min: 3, preferred: height, max: 64 } },
    structuralBands: { left: 0, right: 0, top: 0, bottom: 0 }, orientation: "any",
    connectorPolicy: { min: 1, max: 32, requiredSides: [] }, allowedAssetKinds: ["surface", "prop", "item"],
    allowedTags: [], requiredTags: [], rationality: "domestic", governingRuleRefs: [],
  });
  // Keep the entire walkable ring free around the shared gathering table.
  const placements = Array.from({ length: width * height }, (_, i) => {
    const x = i % width, y = Math.floor(i / width);
    return placement(floor[(x * 5 + y * 7 + x * y * 3) % floor.length], "STRUCTURAL_SURFACE", x, y);
  });
  placements.push(placement(table, "SET_DRESSING", 3, 2));
  await execute("room.variant.create", {
    roomVariantId, roomArchetypeId, archetypeVersion: 1, displayName: "Familienquartier", width, height,
    intentTrace: [
      ["game_design", "Explore in PICO without combat."],
      ["level_design", "Keep a clear route around the table."],
      ["room_design", "The family gathers around the table."],
    ].map(([layer, summary]) => ({ layer, ruleId: `playtest.${layer}`, summary, disposition: "governing" })),
    connectors: [{
      connectorId: "door.west", side: "west", offset: 2, width: 1, kind: "opening",
      clearanceInside: 1, clearanceOutside: 1, required: true, tags: [], compatibilityProfile: null,
    }],
    placements,
  });
  return revision;
}

async function verify(running, revision) {
  const url = `http://127.0.0.1:${running.address.port}/`;
  const path = `api/projects/${projectId}/revisions/${revision}/room-variants/${roomVariantId}/versions/1/`;
  async function read(resource) {
    const response = await fetch(url + path + resource, { redirect: "error", signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`Room ${resource} unavailable (HTTP ${response.status}).`);
    return response.json();
  }
  const scene = await read("preview-scene");
  const { assets } = await read("pinned-assets");
  const findings = [...scene.room.findings, ...scene.findings, ...assets.flatMap(asset => asset.findings)];
  const errors = findings.filter(entry => entry.severity === "ERROR");
  if (errors.length) throw new Error(errors.map(entry => entry.explanation).join("\n"));
  if (scene.source.projectRevision !== revision || scene.source.roomVariantId !== roomVariantId
      || scene.entities.length !== width * height + 1) throw new Error("Unexpected saved Room preview.");
  if (assets.some(asset => !asset.metadata.runtimeEligible || asset.preview.state !== "READY")
      || assets.filter(asset => asset.metadata.navigation.effect === "passable").length !== 9
      || assets.find(asset => asset.assetId === "asset.table.0")?.metadata.navigation.effect !== "blocked") {
    throw new Error("The saved tiles and table must be eligible for a movement playtest.");
  }
  return url + "#rooms";
}

const { values } = parseArgs({ options: {
  "studio-root": { type: "string", default: join(root, "tools/numberdroid-studio") },
  check: { type: "boolean" },
} });
const serverPath = resolve(values["studio-root"], "apps/studio-server/src/server.js");
const { startStudioHttpServer } = await import(pathToFileURL(serverPath).href);
const stop = new AbortController();
const requestStop = () => stop.abort();
process.on("SIGINT", requestStop);
process.on("SIGTERM", requestStop);
const dataDirectory = await mkdtemp(join(tmpdir(), "numberdroid-playtest-"));
let running, input;
try {
  running = await startStudioHttpServer({
    dataDirectory, host: "127.0.0.1", port: 0, storeMode: "sqlite",
    pairingEnabled: false, operationsConfigurationFilename: null,
  });
  const revision = await prepare(running, stop.signal);
  const url = await verify(running, revision);
  console.log(`Familienquartier · ${width} × ${height} · r${revision} · 0 Fehler`);
  if (!values.check && !stop.signal.aborted) {
    console.log(`Studio: ${url}\nFamilienquartier → Preview → Download playtest`);
    console.log("Die Assets bleiben Entwürfe. Studio zeigt deshalb pro Platzierung eine Warnung an.");
    console.log("Temporäres Projekt. Änderungen werden beim Beenden verworfen. Ende mit q + Enter oder Strg+C.");
    input = createInterface({ input: process.stdin, terminal: false });
    input.on("line", line => { if (line.trim().toLowerCase() === "q") requestStop(); });
    await new Promise(done => stop.signal.addEventListener("abort", done, { once: true }));
  }
} catch (error) {
  if (error !== stop.signal.reason) throw error;
} finally {
  input?.close();
  if (running) await new Promise((done, reject) => running.server.close(error => error ? reject(error) : done()));
  await rm(dataDirectory, { recursive: true, force: true, maxRetries: 3 });
  process.off("SIGTERM", requestStop);
  process.off("SIGINT", requestStop);
}
