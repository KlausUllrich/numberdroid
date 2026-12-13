import { useMemo, useState } from "react";
import { createFloorState } from "../game/save";
import type { FloorDefinition, Point } from "../game/types";
import { MetaGame } from "../meta/MetaGame";
import { atTarget, charged, playerCell, route, type Delivery } from "./courier";
import { CELL } from "./roomFile";
import "./DeliveryRun.css";

function Charge({ amount, onReady }: { amount: number; onReady: () => void }) {
  const [picked, setPicked] = useState<number>();
  const [feedback, setFeedback] = useState("");
  function submit() {
    if (picked == null) return;
    if (charged(amount, picked)) return onReady();
    setFeedback(`${amount} + ${picked} ergibt ${amount + picked}. Versuch es noch einmal!`);
    setPicked(undefined);
  }
  return <>
    <h1>Akku gefunden!</h1>
    <p>Der Akku hat {amount} Punkte. Wie viele fehlen bis 10?</p>
    <div className="sf-digits">{[1,2,3,4,5,6,7,8,9].map(n =>
      <button key={n} aria-pressed={n === picked} onClick={() => { setPicked(n); setFeedback(""); }}>{n}</button>)}</div>
    <p role="status">{feedback || `${amount} + ${picked ?? "?"}`}</p>
    <button className="sf-submit" onClick={submit} disabled={picked == null}>Akku laden</button>
  </>;
}

function worldCenter(p: Point) {
  return `${(p.x + .5) * CELL},${(p.y + .5) * CELL}`;
}

export function DeliveryRun({ floor, delivery, exit }: {
  floor: FloorDefinition; delivery: Delivery; exit: () => void;
}) {
  const [meta, setMeta] = useState(() => createFloorState(floor, 1));
  const [returning, setReturning] = useState(false);
  const [guide, setGuide] = useState(true);
  const target = returning ? delivery.start : delivery.pickup;
  const reached = atTarget(meta, target);
  const { x, y } = playerCell(meta);
  const path = useMemo(() => route(delivery.room, { x, y }, target), [delivery.room, x, y, target]);
  const next = path[1] ?? target;
  const arrow = next.x > x ? "→" : next.x < x ? "←" : next.y > y ? "↓" : "↑";
  const label = returning ? "Zurück zum Start" : "Hol den Akku";
  function depart() {
    // Dock at the center. Pausing on the leading edge of the pickup cell
    // can otherwise leave PICO unable to turn past the adjacent corner.
    setMeta(current => ({
      ...current, x: (target.x + .5) * CELL, y: (target.y + .5) * CELL,
    }));
    setReturning(true);
  }
  const overlay = (
    <svg aria-hidden="true" className="sf-path" width={floor.width} height={floor.height}>
      {guide && path.length > 1 && <polyline points={path.map(worldCenter).join(" ")} fill="none"
        stroke="#fdd777" strokeWidth="6" strokeLinecap="round" strokeDasharray="3 13"/>}
      <g transform={`translate(${worldCenter(target)})`}>
        <circle r="26" fill="#062326" stroke="#ffe597" strokeWidth="3" />
        {returning ? <path d="M-13 13V-2L0-14 13-2V13H5V2H-5V13Z" fill="#81fadc" />
          : <path d="M-2-17H10L3-4H13L-7 17-3 4H-13Z" fill="#ffda6f" />}
      </g>
    </svg>
  );
  return <section className="sf-drive sf-run">
    <div inert={reached}>
      <MetaGame key={returning ? "return" : "outbound"} meta={meta} onMetaChange={setMeta}
        onEncounter={() => {}} paused={reached} worldOverlay={overlay} />
      <header className="sf-instructions">
        <strong><b>{arrow}</b> {label}</strong>
        <button aria-pressed={guide} onClick={() => setGuide(!guide)}>{guide ? "Spur aus" : "Spur an"}</button>
        <button onClick={exit}>Zur Raumwahl</button>
      </header>
    </div>
    {reached && <div className="sf-shade"><section className="sf-card" role="dialog" aria-modal="true"
      aria-label={returning ? "Lieferung geschafft" : "Akku laden"}>
      {returning ? <>
        <h1>Das Licht ist an!</h1>
        <p>Du hast den Akku geladen und zu deinem Startfeld zurückgebracht.</p>
      </> : <Charge amount={delivery.charge} onReady={depart} />}
      <button onClick={exit}>Zur Raumwahl</button>
    </section></div>}
  </section>;
}
