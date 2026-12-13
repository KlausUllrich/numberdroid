import type { FloorDefinition, MetaState, Point } from "../game/types";
import { createFloorState } from "../game/save";
import { TS01_GENERATED_FLOOR } from "../levelgen/generatedTs01Preview";

// This optional scene borrows the compiled ship, never its patrols or the
// placeholder transfer trigger. The normal TS-01 preview stays intact.
const names: Record<string, string> = {
  "family-living": "Wohnzimmer",
  "family-child": "Kinderzimmer",
  "family-hygiene": "Bad",
  "main-hall": "Flur",
  "transfer-room": "Transfer",
  "primus-allocation": "PRIMUS",
};

const pickup = TS01_GENERATED_FLOOR.pickups.find(item => item.id === "primus-access-card");
if (!pickup) throw new Error("Missing Transfer Ship access card");
const card = { ...pickup, label: "Familienkarte" };
const radio = {
  id: "family-radio", kind: "deck-console", x: 1056, y: 320,
  label: "Familienfunk", prompt: "Funkgerät einschalten", completionLabel: "Funkgerät bereit",
} as const;
const lamp = {
  id: "guiding-light", kind: "deck-console", x: 1216, y: 160,
  label: "Weglicht", prompt: "Prüfpult öffnen", completionLabel: "Prüfpult bereit",
} as const;
const panel = {
  id: "quiet-mode", kind: "deck-console", x: 832, y: 320,
  label: "Am Tor", prompt: "Schleichgang einstellen", completionLabel: "Regler bereit",
} as const;
const receiver = {
  id: "signal-recording", kind: "deck-console", x: 608, y: 800,
  label: "Im Transferraum", prompt: "Aufnahme anhören", completionLabel: "Aufnahme gefunden",
} as const;
const gate = TS01_GENERATED_FLOOR.doors.find(door => door.keyId === card.keyId);
if (!gate) throw new Error("Missing Transfer Ship gate");
const gateId = gate.id;

export function createPrologueFloor(): FloorDefinition {
  const { script, visual } = TS01_GENERATED_FLOOR;
  if (!script || visual.kind !== "composite") throw new Error("Missing Transfer Ship scene");
  const triggers = script.triggers.filter(trigger => trigger.kind === "collect" && trigger.sourceId === card.id);
  const eventIds = new Set(triggers.flatMap(trigger => trigger.eventIds));
  return {
    ...TS01_GENERATED_FLOOR,
    id: "prologue-family-radio",
    name: "Das Transferschiff",
    subtitle: "Mein erster Ausflug",
    start: { ...TS01_GENERATED_FLOOR.start, x: receiver.x, y: receiver.y, facing: 0 },
    // The core is now in PICO.
    visual: { ...visual, layers: visual.layers.filter(layer => layer.id !== "transfer-fx") },
    rooms: TS01_GENERATED_FLOOR.rooms.map(room => ({ ...room, label: names[room.id], subtitle: undefined })),
    doors: TS01_GENERATED_FLOOR.doors.map(door => ({ ...door, label: door.keyId ? "PRIMUS" : undefined })),
    pickups: [card],
    actions: [radio],
    encounters: [],
    objectives: { default: "Hol die Familienkarte am Tisch.", afterEnergy: "Hol die Familienkarte am Tisch." },
    script: {
      tileSize: script.tileSize,
      triggers,
      events: script.events.filter(event => eventIds.has(event.id)),
      routes: [], stagedActors: [],
    },
  };
}

export const legs = {
  table: {
    title: "Finde den Esstisch",
    target: card, radius: 100,
    near: "Nimm die Familienkarte",
    route: [{ x: 608, y: 800 }, { x: 608, y: 384 }, { x: 352, y: 384 }, card],
  },
  radio: {
    title: "Fahr zum Funkgerät bei PRIMUS",
    target: radio, radius: 118,
    near: "Schalte das Funkgerät ein",
    route: [card, { x: 608, y: 352 }, { x: 608, y: 320 }, radio],
  },
  lamp: {
    title: "Finde das Prüfpult für das Weglicht",
    target: lamp, radius: 118,
    near: "Öffne das Prüfpult",
    route: [radio, { x: lamp.x, y: radio.y }, lamp],
  },
  panel: {
    title: "Finde den Regler am Tor",
    target: panel, radius: 118,
    near: "Stelle den Schleichgang ein",
    route: [lamp, { x: lamp.x, y: panel.y }, panel],
  },
  receiver: {
    title: "Folge der Spur in den Transferraum",
    target: receiver, radius: 118,
    near: "Hör dir die Aufnahme an",
    route: [panel, { x: receiver.x, y: panel.y }, receiver],
  },
};

type Leg = keyof typeof legs;
type Stage = Leg | "transfer" | "message" | "assignment" | "kayo";
export type Mission = {
  stage: Stage;
  meta: MetaState;
  lampChecked: boolean;
  // Local snapshot for replaying the choice. Never passed to save/load.
  checkpoint?: MetaState;
};

// Chapter selection is local to this preview. Rebuild only the state the
// previous chapter guarantees, leaving all player profiles untouched.
export function startChapter(floor: FloorDefinition, chapter: 1 | 2 | 3): Mission {
  const start = createFloorState(floor, 1);
  if (chapter === 1) return { stage: "transfer", meta: start, lampChecked: false };
  const checkpoint = setGate({
    ...start, x: radio.x, y: radio.y,
    collectedPickupIds: [card.id], accessKeyIds: [card.keyId], completedActionIds: [radio.id],
  }, "unlocked");
  if (chapter === 2) return { stage: "assignment", meta: checkpoint, checkpoint, lampChecked: false };
  const meta = {
    ...checkpoint, x: receiver.x, y: receiver.y,
    completedActionIds: [radio.id, lamp.id, panel.id, receiver.id],
  };
  return { stage: "kayo", meta, checkpoint, lampChecked: false };
}

export function activeLeg(stage: Stage): Leg {
  if (stage === "transfer") return "table";
  if (stage === "message" || stage === "assignment") return "radio";
  if (stage === "kayo") return "receiver";
  return stage;
}

export function activeConsole(leg: Leg) {
  return leg === "table" ? radio : legs[leg].target;
}

export function storyStep({ stage, meta }: Mission) {
  switch (stage) {
    case "table": return meta.collectedPickupIds.includes(card.id) ? "atTable" : null;
    case "radio": return meta.completedActionIds.includes(radio.id) ? "tune" : null;
    case "lamp": return meta.completedActionIds.includes(lamp.id) ? "choice" : null;
    case "panel": return meta.completedActionIds.includes(panel.id) ? "quiet" : null;
    case "receiver": return meta.completedActionIds.includes(receiver.id) ? "recording" : null;
    default: return stage;
  }
}

// The job keeps PICO on duty inside PRIMUS. Solving the panel puzzle
// restores the family card's access without touching the campaign floor.
function setGate(meta: MetaState, status: "locked" | "unlocked"): MetaState {
  const scriptState = { ...meta.scriptState, doorStates: { ...meta.scriptState.doorStates, [gateId]: status } };
  return { ...meta, scriptState };
}

export function advance(mission: Mission, lampChecked = false): Mission {
  switch (storyStep(mission)) {
    case "transfer": return { ...mission, stage: "table" };
    case "atTable": return { ...mission, stage: "radio" };
    case "tune": return { ...mission, stage: "message", checkpoint: mission.meta };
    case "message": return { ...mission, stage: "assignment" };
    case "assignment": return { ...mission, stage: "lamp", meta: setGate(mission.meta, "locked") };
    case "choice": return { ...mission, stage: "panel", lampChecked };
    case "quiet": return { ...mission, stage: "receiver", meta: setGate(mission.meta, "unlocked") };
    case "recording": return { ...mission, stage: "kayo" };
    default: return mission;
  }
}

export function replayAssignment(mission: Mission): Mission {
  if (!mission.checkpoint) return mission;
  return { ...mission, stage: "assignment", meta: mission.checkpoint, lampChecked: false };
}

// Short, location-specific directions for the fixed, authored TS-01 apertures.
export function direction(point: Point, leg: typeof legs[keyof typeof legs]) {
  const { x, y } = point;
  if (Math.hypot(x - leg.target.x, y - leg.target.y) < leg.radius) return leg.near;
  if (leg === legs.lamp) {
    if (x < 1175) {
      if (y < 155) return "↓ Unter den Schränken vorbei";
      return "→ Zum rechten Rand des Raums";
    }
    return "↑ Zum Prüfpult oben rechts";
  }
  if (leg === legs.panel || (leg === legs.receiver && x > 704)) {
    if (y < 285) return "↓ Auf Höhe des Tors";
    if (y > 355) return "↑ Auf Höhe des Tors";
    if (leg === legs.receiver) return "← Leise durch das Tor";
    return x < panel.x ? "→ Zum Regler rechts" : "← Zum Regler links";
  }
  if (y > 575 && x < 512) {
    const exit = x < 384 ? 224 : 416;
    if (Math.abs(x - exit) < 10) return "↑ Durch die Tür zurück";
    return x < exit ? "→ Zur Tür rechts" : "← Zur Tür links";
  }
  if (y > 640 && x > 615) {
    if (y > 690 && x > 685) return "Öffne den Plan für den Rückweg";
    return "← Zum Ausgang links";
  }
  if (x < 512 || (leg !== legs.table && x < 545 && y >= 345 && y <= 420)) {
    // Keep out of the chairs when approaching the table from behind.
    if (x < 280) {
      if (y > 465 || y < 305) return "→ Rechts am Tisch vorbei";
      return "Öffne den Plan für den Rückweg";
    }
    if (y > 420) return "↑ Auf Höhe des Tisches";
    if (y < 345) return "↓ Auf Höhe des Tisches";
    return leg === legs.table ? "← Links zum Esstisch" : "→ Rechts in den Flur";
  }
  if (leg === legs.table) {
    if (y > 420) return "↑ Den Flur hochfahren";
    if (y < 345) return "↓ Bis zum Wohnzimmer";
    return "← Links zum Esstisch";
  }
  if (leg === legs.receiver) {
    if (x > 615) return "← Bis zur Mitte des Flurs";
    if (y > 800) return "↑ Zurück zur Aufnahme";
    return "↓ Den Flur hinunter";
  }
  if (x > 704) {
    if (y > 360) return "↑ Nach oben zum Funkgerät";
    if (y < 280) return "↓ Nach unten zum Funkgerät";
    return x > radio.x ? "← Links zum Funkgerät" : "→ Rechts zum Funkgerät";
  }
  if (y > 355) return "↑ Bis zum goldenen Tor";
  if (y < 285) return "↓ Bis zum goldenen Tor";
  return "→ Durch das Tor zum Funkgerät";
}

export const channel = { target: 7, cells: [3, 6, 4, 2] };

export function checkFrequency(selected: number[]) {
  return selected.length === 2 && selected[0] !== selected[1]
    && selected.every(n => channel.cells.includes(n))
    && selected[0] + selected[1] === channel.target;
}

export const motor = { level: 9, target: 3, settings: [4, 7, 5, 6] };

export function checkMotor(setting: number) {
  return motor.settings.includes(setting) && motor.level - setting === motor.target;
}
