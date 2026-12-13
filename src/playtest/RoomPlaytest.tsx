import { useEffect, useMemo, useRef, useState } from "react";
import { FLOORS } from "../game/floors";
import { createFloorState } from "../game/save";
import type { FloorDefinition, Point } from "../game/types";
import { MetaGame } from "../meta/MetaGame";
import { planDelivery, type Delivery } from "./courier";
import { DeliveryRun } from "./DeliveryRun";
import { asPlaytestFloor, CELL, readRoomFile, startingCell, type RoomManifest } from "./roomFile";
import "./RoomPlaytest.css";

interface LoadedRoom { room: RoomManifest; image: string; start: Point }

function Drive({ floor, delivery, exit }: { floor: FloorDefinition; delivery: Delivery | null; exit: () => void }) {
  const [meta, setMeta] = useState(() => createFloorState(floor, 1));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    FLOORS[floor.id] = floor;
    setReady(true);
    return () => { if (FLOORS[floor.id] === floor) delete FLOORS[floor.id]; };
  }, [floor]);
  if (!ready) return null;
  if (delivery) return <DeliveryRun floor={floor} delivery={delivery} exit={exit} />;
  return <section className="sf-drive">
    <MetaGame meta={meta} onMetaChange={setMeta} onEncounter={() => {}} />
    <button className="sf-exit" onClick={exit}>Zur Raumwahl</button>
  </section>;
}

export default function RoomPlaytest() {
  const picker = useRef<HTMLInputElement>(null);
  const [loaded, setLoaded] = useState<LoadedRoom | null>(null);
  const [floor, setFloor] = useState<FloorDefinition | null>(null);
  const [mission, setMission] = useState(false);
  const delivery = useMemo(() => loaded ? planDelivery(loaded.room, loaded.start) : null, [loaded]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mask, setMask] = useState(true);
  const sequence = useRef(0);

  useEffect(() => () => { sequence.current++; }, []);
  const image = loaded?.image;
  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);

  async function open(file: File) {
    if (busy) return;
    const attempt = ++sequence.current;
    setBusy(true);
    setError("");
    try {
      const { room, png } = await readRoomFile(file);
      if (sequence.current !== attempt) return;
      const bitmap = await createImageBitmap(png).catch(() => null);
      if (!bitmap) throw new Error("Das Bild dieses Raums konnte nicht gelesen werden.");
      const matches = bitmap.width === room.width * CELL && bitmap.height === room.height * CELL;
      bitmap.close();
      if (!matches) throw new Error("Die Bildgröße passt nicht zum Raum.");
      if (sequence.current === attempt) setLoaded({ room, image: URL.createObjectURL(png), start: startingCell(room) });
    } catch (reason) {
      if (sequence.current === attempt) setError(reason instanceof Error ? reason.message : "Die Datei konnte nicht gelesen werden.");
    } finally {
      if (sequence.current === attempt) setBusy(false);
    }
  }

  if (floor) return <Drive floor={floor} delivery={mission ? delivery : null} exit={() => setFloor(null)} />;
  const room = loaded?.room;
  return <main className="sf-deck" onDragOver={event => event.preventDefault()} onDrop={event => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file && !busy) void open(file);
  }}>
    <section className="sf-panel">
      <header><span>NUMBERDROID　/　SCENEFOUNDRY</span><a href="?prologue=1">Zum Prolog →</a></header>
      <h1>{room?.name ?? "Raum ausprobieren"}</h1>
      <input ref={picker} type="file" accept=".sfroom" hidden onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) void open(file);
      }}/>
      {loaded && room ? <>
        <p>Version {room.version} · {room.width} × {room.height} Felder · Tippe auf ein freies Feld, um PICO dort zu starten.</p>
        <div className="sf-map" style={{ aspectRatio: room.width / room.height, width: `min(100%, ${room.width / room.height * 46}dvh)` }}>
          <img alt="" src={loaded.image} draggable={false} />
          <svg viewBox={`0 0 ${room.width} ${room.height}`} aria-label="Startfeld wählen" onClick={event => {
            const rect = event.currentTarget.getBoundingClientRect();
            const x = Math.floor((event.clientX - rect.left) * room.width / rect.width);
            const y = Math.floor((event.clientY - rect.top) * room.height / rect.height);
            if (room.collision[y]?.[x] === ".") setLoaded({ ...loaded, start: { x, y } });
          }}>
            {mask && room.collision.map((row, y) => Array.from(row, (cell, x) =>
              cell !== "." && <rect key={y * room.width + x} x={x} y={y} width="1" height="1" fill={cell === "#" ? "#e45b5466" : "#051015"}/>))}
            <circle cx={loaded.start.x + .5} cy={loaded.start.y + .5} r=".29" fill="#42f3cd" stroke="#032928" strokeWidth=".075"/>
          </svg>
        </div>
        <div className="sf-options"><label><input type="checkbox" checked={mask} onChange={() => setMask(!mask)} /> Hindernisse anzeigen</label>
          <span>Startfeld {loaded.start.x + 1} / {loaded.start.y + 1}</span></div>
      </> : <div className="sf-drop">
        <svg width="66" height="66" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M5 19 32 6l27 13-27 13zM5 31l27 13 27-13M5 43l27 13 27-13"/>
        </svg>
        <strong>Zieh deine .sfroom-Datei hierher</strong>
        <p>Öffne in SceneFoundry die Vorschau eines gespeicherten Raums und wähle „Download playtest“.</p>
      </div>}
      {error && <p role="alert">{error}{loaded && " Der bisherige Raum bleibt ausgewählt."}</p>}
      <footer>
        <button disabled={busy} className={loaded ? "" : "primary"} onClick={() => picker.current?.click()}>{busy ? "Lade Raum …" : loaded ? "Anderen Raum öffnen" : "Raumdatei auswählen"}</button>
        {loaded && delivery && <button disabled={busy} onClick={() => {
          setMission(true); setFloor(asPlaytestFloor(loaded.room, loaded.image, loaded.start));
        }}>Auftrag spielen</button>}
        {loaded && <button className="primary" disabled={busy} onClick={() => {
          setMission(false); setFloor(asPlaytestFloor(loaded.room, loaded.image, loaded.start));
        }}>Mit PICO losfahren →</button>}
      </footer>
      <small>{!loaded ? "Lokaler Fahrtest · Deine Spielstände bleiben unberührt." : delivery
        ? "Auftrag · Finde den Akku, lade ihn auf 10 und bring ihn zurück. Oder fahre frei mit PICO."
        : "Dieses Startfeld ist von allen anderen getrennt. Wähle für den Auftrag ein Feld mit einem freien Nachbarn."}</small>
    </section>
  </main>;
}
