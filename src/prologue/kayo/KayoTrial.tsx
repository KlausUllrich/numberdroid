import { useLayoutEffect, useRef, useState } from "react";
import { canAppend, pathExpression, pathResult, type Pick } from "../../duel/duelEngine";
import { BODIES } from "../../game/catalog";
import { FLOORS } from "../../game/floors";
import { createFloorState } from "../../game/save";
import type { FloorDefinition, MetaState } from "../../game/types";
import { MetaGame } from "../../meta/MetaGame";
import { TransferScreen } from "../../transfer/TransferScreen";
import { beacon, checkChain, createScoutFloor, enterScout, panel, scoutHint, scoutKey, tasks, type Task } from "./trial";
import "../Prologue.css";
import "./KayoTrial.css";

type Props = { onBack: () => void; onRestart: () => void };
type Stage = Task | "refuse" | "transfer" | "drive";

const instructions = {
  lift: "„Vielleicht passt du zum Lift. Verbinde die Batterien, damit er wieder fährt.“",
  cargo: "„Der Lift läuft! Jetzt warten drei Frachter. Los, versorg den ersten mit Strom!“",
  sentry: "Der Wachroboter steht vor dem Tor. Mit einer Fünferkette kannst du in seinen Körper wechseln.",
};

function Jobs({ count }: { count: number }) {
  return (
    <p className="ndp-kicker ndk-jobs">
      Kayo · {count} {count === 1 ? "Auftrag" : count === 12 ? "neue Aufträge" : "Aufträge"}
      <span aria-hidden="true">{Array.from({ length: 12 }, (_, i) =>
        <i key={i} className={i < count ? "lit" : ""} />)}</span>
    </p>
  );
}

function Panel({ task, advance }: { task: Task; advance: (next: Stage) => void }) {
  const { count, target, next } = tasks[task];
  const [chain, setChain] = useState<Pick[]>([]);
  const [message, setMessage] = useState("");
  const takeover = task === "sentry";
  function choose(cell: Pick) {
    setMessage("");
    const index = chain.findIndex(p => p.row === cell.row && p.col === cell.col);
    if (index >= 0) setChain(chain.slice(0, index));
    else if (chain.length === count) setMessage("Prüfe deine Kette oder nimm eine Zahl zurück.");
    else if (canAppend(chain, cell)) setChain([...chain, cell]);
    else setMessage("Bleib direkt neben der letzten Zahl. Auch um die Ecke geht es!");
  }
  function submit() {
    if (checkChain(task, chain)) return advance(next);
    setMessage(`${pathExpression(chain, panel, "add-easy")} = ${pathResult(chain, panel, "add-easy")}. Versuche es noch einmal!`);
    setChain([]);
  }
  return (
    <div className="ndk-console">
      <section className="ndk-instructions">
        {takeover ? <p className="ndp-kicker">Dein Plan · SENTRY-4</p> : <Jobs count={task === "lift" ? 1 : 3} />}
        <h1>{task === "lift" ? "Strom für den Lift" : takeover ? "Übernimm den Scout" : "Die Frachter warten"}</h1>
        <p>{instructions[task]}</p>
        <p className="ndk-target">{count} Zahlen <span>→</span> Summe <strong>{target}</strong></p>
        <p>Tippe Nachbarn an. Gehe nach links, rechts, oben oder unten.</p>
        <div className="ndk-readout" role="status">
          {message || (chain.length ? pathExpression(chain, panel, "add-easy") : "Wähle die erste Zahl.")}
        </div>
        <div className="ndk-actions">
          <button className="ndp-secondary" disabled={!chain.length} onClick={() => { setMessage(""); setChain(chain.slice(0, -1)); }}>Zurücknehmen</button>
          <button className="ndp-primary" disabled={chain.length !== count} onClick={submit}>
            {takeover ? "SENTRY-4 übernehmen" : "Prüfen"}
          </button>
        </div>
      </section>
      <div className="ndk-board" role="group" aria-label="Zahlenfeld">
        {panel.map((line, row) => line.map(({ id, value }, col) => {
          const index = chain.findIndex(p => p.row === row && p.col === col);
          const previous = chain[index - 1];
          const arrow = previous && (previous.row === row
            ? previous.col < col ? "→" : "←"
            : previous.row < row ? "↓" : "↑");
          return (
            <button key={id} aria-pressed={index >= 0} onClick={() => choose({ row, col })}
              aria-label={`${value}, Zeile ${row + 1}, Spalte ${col + 1}${index < 0 ? "" : ", Stelle " + (index + 1)}`}>
              {value}
              {arrow && <i aria-hidden="true" data-arrow={arrow}>{arrow}</i>}
            </button>
          );
        }))}
      </div>
    </div>
  );
}

function Scout({ floor, scout, onRestart }: { floor: FloorDefinition; scout: MetaState; onRestart: () => void }) {
  const [ready, setReady] = useState(false);
  const [meta, setMeta] = useState(scout);
  const [attempt, setAttempt] = useState(0);
  useLayoutEffect(() => {
    FLOORS[floor.id] = floor;
    setReady(true);
    return () => { if (FLOORS[floor.id] === floor) delete FLOORS[floor.id]; };
  }, [floor]);
  if (!ready) return null;
  if (meta.completedActionIds.includes(beacon.id)) return (
    <section className="ndp-slide">
      <div className="ndp-panel">
        <p className="ndp-kicker">Signal gefunden <span className="ndp-knock" aria-hidden="true"><i /><i /><i /></span></p>
        <h1>Zweimal kurz, einmal lang!</h1>
        <p>Das ist Mamas Zeichen. Jetzt weißt du, woher es kommt. Die Spur führt zum großen Sender des Schiffs.</p>
        <p><b>Du</b> „Mama, Papa, ich komme!“</p>
        <div className="ndp-end">
          <button className="ndp-primary" onClick={onRestart}>Prolog neu starten</button>
          <a className="ndp-secondary" href="?floor=studio-room">Studio-Raum testen</a>
        </div>
        <small>Ende der Vorschau</small>
      </div>
    </section>
  );
  return <>
    <MetaGame key={attempt} meta={meta} onMetaChange={setMeta} onEncounter={() => {}} />
    <header className="ndp-hud">
      <div className="ndp-task">
        <small>SENTRY-4 · Tor freigeschaltet</small>
        <strong aria-live="polite">{scoutHint(meta)}</strong>
      </div>
      <div className="ndp-controls">Pfeiltasten oder WASD<br />Auf dem Bildschirm gedrückt halten</div>
      <button className="ndp-map-button" onClick={() => { setMeta(scout); setAttempt(n => n + 1); }}>Zum Tor</button>
    </header>
  </>;
}

export default function KayoTrial({ onBack, onRestart }: Props) {
  const [stage, setStage] = useState<Stage>("lift");
  const [floor] = useState(createScoutFloor);
  const [body, setBody] = useState(() => createFloorState(floor, 1));
  const current = BODIES[body.currentBody];
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { root.current?.focus({ preventScroll: true }); }, [stage]);
  return (
    <div ref={root} tabIndex={-1} className="ndp ndk" data-stage={stage}>
      {stage === "refuse" ? (
        <section className="ndp-slide">
          <div className="ndp-panel">
            <Jobs count={12} />
            <h1>Und meine Eltern?</h1>
            <p><b>Kayo</b> „Beides klappt! Jetzt muss ich nur noch herausfinden, wo du am schnellsten bist.“</p>
            <p><b>Du</b> „Du hast gar nicht gefragt, was ich will!“</p>
            <p>Am Tor steht SENTRY-4. Nur er darf jetzt zum Peilgerät. Damit könntest du Mamas Signal finden.</p>
            <button className="ndp-primary" onClick={() => setStage("sentry")}>Test abbrechen</button>
          </div>
        </section>
      ) : stage === "transfer" ? (
        <TransferScreen
          oldBody={{ ...current, abilityLabel: current.drive.label }}
          newBody={{ ...BODIES.sentry, abilityLabel: BODIES.sentry.drive.label }}
          oldDeckSize={body.currentDeckSize} newDeckSize="standard" accessKey={scoutKey}
          onComplete={() => { setBody(enterScout(body)); setStage("drive"); }} />
      ) : stage === "drive" ? (
        <Scout floor={floor} scout={body} onRestart={onRestart} />
      ) : (
        <Panel key={stage} task={stage} advance={setStage} />
      )}
      <button className="ndp-secondary ndk-back" onClick={onBack}>‹ Zum Ruf</button>
    </div>
  );
}
