import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { publicAsset } from "../game/assets";
import { FLOORS } from "../game/floors";
import type { FloorDefinition, MetaState } from "../game/types";
import { useAppFullscreen } from "../game/useFullscreen";
import { MetaGame } from "../meta/MetaGame";
import KayoTrial from "./kayo/KayoTrial";
import {
  activeConsole, activeLeg, advance, channel, checkFrequency, checkMotor, createPrologueFloor,
  direction, legs, motor, replayAssignment, startChapter, storyStep, type Mission,
} from "./mission";
import "./Prologue.css";

type StoryStep = NonNullable<ReturnType<typeof storyStep>>;

function Slide({ kicker, title, children }: { kicker: ReactNode; title: string; children: ReactNode }) {
  const dialog = useRef<HTMLElement>(null);
  useLayoutEffect(() => { dialog.current?.focus({ preventScroll: true }); }, []);
  return (
    <section ref={dialog} tabIndex={-1} className="ndp-slide" role="dialog" aria-modal="true" aria-labelledby="ndp-title">
      <div className="ndp-panel">
        <p className="ndp-kicker">{kicker}</p>
        <h1 id="ndp-title">{title}</h1>
        {children}
      </div>
    </section>
  );
}

function Tuner({ onReady }: { onReady: () => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [feedback, setFeedback] = useState("");
  function choose(n: number) {
    setFeedback("");
    setPicked(previous => previous.includes(n)
      ? previous.filter(value => value !== n)
      : [...previous.slice(-1), n]);
  }
  function send() {
    if (checkFrequency(picked)) return onReady();
    setFeedback(`Nur Rauschen. ${picked[0]} + ${picked[1]} ergibt ${picked[0] + picked[1]}. Versuch es noch einmal.`);
    setPicked([]);
  }
  return (
    <Slide kicker="Familienfunk" title={`Kanal ${channel.target}`}>
      <p>Wähle zwei Zahlen, die zusammen {channel.target} ergeben.</p>
      <div className="ndp-cells">
        {channel.cells.map(n =>
          <button key={n} aria-pressed={picked.includes(n)} onClick={() => choose(n)}>{n}</button>)}
      </div>
      <p className="ndp-feedback" role="status">{feedback || `${picked[0] ?? "?"} + ${picked[1] ?? "?"}`}</p>
      <button className="ndp-primary" onClick={send} disabled={picked.length !== 2}>Funkspruch senden</button>
    </Slide>
  );
}

function Light({ onLeave }: { onLeave: (checked: boolean) => void }) {
  const [checked, setChecked] = useState(false);
  return (
    <Slide kicker={<>Dienst am Weglicht <span className={`ndp-lamp${checked ? " ready" : ""}`} aria-hidden="true" /></>} title="Die Karte blinkt!">
      <p>Im Transferraum wartet eine Aufnahme von Mama. Doch PRIMUS hat das Tor für deinen Dienst gesperrt.</p>
      <p role="status">{checked
        ? "Das Licht ist grün! Die Familie findet jetzt den Weg. Sollst du hier wirklich weiter warten?"
        : "Du kannst erst das Weglicht prüfen oder gleich nach Mama und Papa suchen."}</p>
      <div className="ndp-end">
        {!checked && <button className="ndp-secondary" onClick={() => setChecked(true)}>Erst das Licht prüfen</button>}
        <button className="ndp-primary" onClick={() => onLeave(checked)}>Mamas Spur folgen</button>
      </div>
    </Slide>
  );
}

function QuietMode({ onReady }: { onReady: () => void }) {
  const [setting, setSetting] = useState<number>();
  const [feedback, setFeedback] = useState("");
  function test() {
    if (setting === undefined) return;
    if (checkMotor(setting)) return onReady();
    const level = motor.level - setting;
    const result = level > motor.target ? "zu laut" : "zu leise";
    setFeedback(`${motor.level} − ${setting} ergibt ${level}. Das ist ${result}. Versuch es noch einmal.`);
    setSetting(undefined);
  }
  return (
    <Slide kicker="Regler am Tor" title="Auf leisen Sohlen">
      <p>Das Tor summt auf Stufe {motor.target}. Wenn PICO genauso summt, kommst du unbemerkt durch. Wie viel ziehst du von Stufe {motor.level} ab?</p>
      <div className="ndp-cells">
        {motor.settings.map(n => (
          <button key={n} aria-pressed={setting === n} onClick={() => { setSetting(n); setFeedback(""); }}>{n}</button>
        ))}
      </div>
      <p className="ndp-feedback" role="status">{feedback || `${motor.level} − ${setting ?? "?"} → Ziel ${motor.target}`}</p>
      <button className="ndp-primary" disabled={setting === undefined} onClick={test}>Schleichgang testen</button>
    </Slide>
  );
}

function Chapters({ choose, close }: { choose: (chapter: 1 | 2 | 3) => void; close: () => void }) {
  return (
    <Slide kicker="Numberdroid · Prolog" title="Kapitel wählen">
      <p>Du kannst jeden Teil neu beginnen. Dein Profil bleibt unverändert.</p>
      <div className="ndp-chapters">
        <button className="ndp-secondary" onClick={() => choose(1)}><b>01</b> Dein erster Transfer</button>
        <button className="ndp-secondary" onClick={() => choose(2)}><b>02</b> Das Weglicht</button>
        <button className="ndp-secondary" onClick={() => choose(3)}><b>03</b> Kayos Test</button>
      </div>
      <div className="ndp-end">
        <button className="ndp-primary" onClick={close}>Zurück</button>
        <a className="ndp-secondary" href="?floor=studio-room">Raumtest</a>
        <a className="ndp-secondary" href="?game=1">Hauptspiel</a>
      </div>
    </Slide>
  );
}

function Story({ step, lampChecked, onNext, onRepeat, onRestart, onChapters, onTrial }: {
  step: StoryStep;
  lampChecked: boolean;
  onNext: (checked?: boolean) => void;
  onRepeat: () => void;
  onRestart: () => void;
  onChapters: () => void;
  onTrial: () => void;
}) {
  const next = () => onNext();
  if (step === "transfer") return (
    <section className="ndp-intro">
      <div className="ndp-machine" aria-hidden="true">
        <img src={publicAsset("assets/deck/transfer-apparatus.png")} alt="" />
        <img src={publicAsset("assets/deck/yellow-core.png")} alt="" />
      </div>
      <div className="ndp-intro-copy">
        <div className="ndp-intro-line">
          <p className="ndp-kicker">Numberdroid · Prolog</p>
          <button onClick={onChapters}>Kapitel wählen</button>
        </div>
        <h1>Dein erster <em>Transfer</em></h1>
        <p>Noch bist du ein Mensch. Gleich zieht dein Ich in den goldenen Kern eines Roboters.</p>
        <p><b>Mama</b> „PRIMUS hat jede Schraube geprüft. Und ich zur Sicherheit auch.“</p>
        <p><b>Papa</b> „Probier aus, was du kannst! Wir sehen uns am Esstisch. Ich hab Kuchen.“</p>
        <button className="ndp-primary" onClick={next}>In PICO-3 schlüpfen <span aria-hidden="true">→</span></button>
      </div>
    </section>
  );
  if (step === "atTable") return (
    <Slide kicker="Am Esstisch" title="Wo sind alle?">
      <p>Kein Kuchen. Nur die Familienkarte. Als du sie aufhebst, hörst du Papas Stimme.</p>
      <p><b>Papa</b> „Wir müssen los! Ruf uns am Funkgerät von PRIMUS an. Mit der Karte kommst du rein.“</p>
      <button className="ndp-primary" onClick={next}>Zum Funkgerät</button>
    </Slide>
  );
  if (step === "tune") return <Tuner onReady={next} />;
  if (step === "message") return (
    <Slide kicker="Kanal 7 · Verbindung steht" title="Mama? Papa?">
      <p><b>PRIMUS</b> „Transfer erfolgreich. Familienzeit beendet. Beide Eltern sind wieder im Einsatz.“</p>
      <p>Dann Mamas Stimme. „Hörst du mich? Wir wollten doch noch … Such den Sen…“</p>
      <p>Stille. PRIMUS hat sie einfach weggebracht. Wohin?</p>
      <button className="ndp-primary" onClick={next}>Auftrag von PRIMUS anhören</button>
    </Slide>
  );
  if (step === "assignment") return (
    <Slide kicker="Teil 2 · Dein erster Auftrag" title="Das Weglicht">
      <p><b>PRIMUS</b> „Die nächste Familie kommt gleich an. Das Weglicht zeigt ihr den Weg zum Transfer.“</p>
      <p>„Prüfe das Licht am Pult oben rechts. Bleib dort, bis die Familie da ist.“</p>
      <button className="ndp-primary" onClick={next}>Zum Prüfpult</button>
    </Slide>
  );
  if (step === "choice") return <Light onLeave={onNext} />;
  if (step === "quiet") return <QuietMode onReady={next} />;
  if (step === "recording") return (
    <Slide kicker={<>Transferraum · Aufnahme <span className="ndp-knock" aria-hidden="true"><i /><i /><i /></span></>}
      title="Zweimal kurz, einmal lang">
      <p><b>Mama</b> „Falls der Funk wieder abbricht, hör auf unser Klopfzeichen.“</p>
      <p>Wie früher an deiner Zimmertür. Auf der Karte blinkt ein kleiner Sender im gleichen Takt. Kommt von dort Mamas Signal?</p>
      <button className="ndp-primary" onClick={next}>Spur auf der Karte merken</button>
    </Slide>
  );
  return (
    <Slide kicker="Teil 3 · Eingehender Ruf von Kayo" title="Wer ist da?">
      <p><b>Kayo</b> „Ich teile die Arbeit an Bord ein. {lampChecked
        ? "Das Licht funktioniert. Warum hast du deinen Posten verlassen?"
        : "Am Weglicht wartet noch eine Familie auf dich. Warum bist du weg?"}“</p>
      <p><b>Du</b> „Ich suche meine Eltern.“</p>
      <p><b>Kayo</b> „Dann habe ich dich falsch eingeschätzt. Ich kenne einen Test für solche Fälle.“</p>
      <div className="ndp-end">
        <button className="ndp-primary" onClick={onTrial}>Kayos Test starten</button>
        <button className="ndp-secondary" onClick={onRepeat}>Teil 2 wiederholen</button>
        <button className="ndp-secondary" onClick={onRestart}>Prolog neu starten</button>
        <a className="ndp-secondary" href="?floor=studio-room">Studio-Raum testen</a>
      </div>
    </Slide>
  );
}

function Map({ floor, mission, close, chapters }: {
  floor: FloorDefinition; mission: Mission; close: () => void; chapters: () => void;
}) {
  const leg = legs[activeLeg(mission.stage)];
  const { meta } = mission;
  return (
    <Slide kicker="Schiffsplan" title={leg.title}>
      <svg className="ndp-map" role="img" aria-label="Grün ist PICO. Der goldene Weg führt zum Ziel."
        viewBox={`0 0 ${floor.width} ${floor.height}`}>
        {floor.rooms.map(room => <rect key={room.id} x={room.x} y={room.y} width={room.w}
          height={room.h} rx="12" fill="#14333d" stroke="#698f98" strokeWidth="8" />)}
        {floor.obstacles.map((wall, index) => <rect key={index} x={wall.x} y={wall.y}
          width={wall.w} height={wall.h} fill="#64818a" />)}
        <polyline points={leg.route.map(({ x, y }) => `${x},${y}`).join(" ")}
          stroke="#ffcd68" strokeWidth="16" strokeDasharray="22 14" fill="none" />
        <circle cx={leg.target.x} cy={leg.target.y} r="42" stroke="#ffcd68" strokeWidth="14" fill="#70410b" />
        <circle cx={meta.x} cy={meta.y} r="30" fill="#5cf898" stroke="#042f22" strokeWidth="8" />
      </svg>
      <p>Grün bist du. Gold zeigt den Weg.</p>
      <div className="ndp-end">
        <button className="ndp-primary" onClick={close}>Weiterfahren</button>
        <button className="ndp-secondary" onClick={chapters}>Kapitel wählen</button>
      </div>
    </Slide>
  );
}

// The engine owns movement and interactions. Only the active console is
// installed, so a curious player cannot claim a later objective early.
function Deck({ floor, action, meta, paused, onMetaChange }: {
  floor: FloorDefinition;
  action: ReturnType<typeof activeConsole>;
  meta: MetaState;
  paused: boolean;
  onMetaChange: (meta: MetaState) => void;
}) {
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const scene = { ...floor, actions: [action] };
    FLOORS[scene.id] = scene;
    setReady(true);
    return () => {
      if (FLOORS[scene.id] === scene) delete FLOORS[scene.id];
    };
  }, [floor, action]);
  return ready && <MetaGame meta={meta} onMetaChange={onMetaChange} onEncounter={() => {}} paused={paused} />;
}

export default function Prologue() {
  const [floor] = useState(createPrologueFloor);
  const [mission, setMission] = useState(() => startChapter(floor, 1));
  const [showChapters, setShowChapters] = useState(false);
  const [trial, setTrial] = useState(false);
  const openChapters = () => setShowChapters(true);
  function choose(chapter: 1 | 2 | 3) {
    setTrial(false);
    setShowChapters(false);
    setShowMap(false);
    setMission(startChapter(floor, chapter));
  }
  const onMetaChange = useCallback((meta: MetaState) => setMission(current => ({ ...current, meta })), []);
  const [showMap, setShowMap] = useState(false);
  const fullscreen = useAppFullscreen();
  const name = activeLeg(mission.stage);
  const leg = legs[name];
  const action = activeConsole(name);
  const step = storyStep(mission);
  const paused = step !== null || showMap || showChapters || fullscreen.needsFullscreenPrompt;
  const number = Object.keys(legs).indexOf(name) + 1;

  if (trial) return <KayoTrial onBack={() => setTrial(false)} onRestart={() => choose(1)} />;

  return (
    <div className="ndp" data-leg={name} onKeyDown={event => {
      if (event.key !== "Escape") return;
      if (showChapters) setShowChapters(false);
      else if (showMap) setShowMap(false);
    }}>
      {step !== "transfer" && <div inert={paused}>
        <Deck key={action.id} floor={floor} action={action} meta={mission.meta} onMetaChange={onMetaChange} paused={paused} />
        <header className="ndp-hud">
          <div className="ndp-task">
            <small>0{number} · {leg.title}</small>
            <strong aria-live="polite">{direction(mission.meta, leg)}</strong>
          </div>
          <div className="ndp-controls">Pfeiltasten oder WASD<br />Auf dem Bildschirm gedrückt halten</div>
          <button className="ndp-map-button" onClick={() => setShowMap(true)}>Plan</button>
        </header>
      </div>}
      {!fullscreen.needsFullscreenPrompt && <>
        {showChapters && <Chapters choose={choose} close={() => setShowChapters(false)} />}
        {!showChapters && step && <Story key={step} step={step} lampChecked={mission.lampChecked} onChapters={openChapters}
          onTrial={() => setTrial(true)}
          onNext={checked => setMission(current => advance(current, checked))}
          onRepeat={() => setMission(replayAssignment)} onRestart={() => choose(1)} />}
        {!showChapters && showMap && <Map floor={floor} mission={mission} close={() => setShowMap(false)} chapters={openChapters} />}
        <button className="ndp-fullscreen" aria-label={fullscreen.isFullscreen ? "Vollbild verlassen" : "Vollbild starten"}
          onClick={fullscreen.isFullscreen ? fullscreen.exitFullscreen : fullscreen.enterFullscreen}>⛶</button>
      </>}
      {fullscreen.needsFullscreenPrompt && <Slide kicker="Numberdroid · Prolog" title="Bereit für den Transfer?">
        <p>{fullscreen.error || "Halte dein Gerät quer. Zum Fahren halte den Finger auf dem Ziel."}</p>
        <button className="ndp-primary" onClick={fullscreen.enterFullscreen}>Vollbild starten</button>
        <button className="ndp-secondary" onClick={fullscreen.continueWithoutFullscreen}>Ohne Vollbild fortfahren</button>
      </Slide>}
    </div>
  );
}
