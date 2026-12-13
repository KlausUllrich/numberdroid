import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { lazy, Suspense } from "react";
import { LevelCompilerWorkbench } from "./levelgen/LevelCompilerWorkbench";
import { CharacterGroundingFixture } from "./meta/CharacterGroundingFixture";
import { CharacterGroundingSceneFixture } from "./meta/CharacterGroundingSceneFixture";
import "./styles.css";
import "./meta/MetaGame.css";
import "./ui-polish.css";
import "./art-direction.css";
import "./levelgen/LevelCompilerWorkbench.css";
import "./meta/RobotGrounding.css";

const packagedPreview = document.currentScript?.getAttribute("data-preview");
const runtimeParams = new URLSearchParams(window.location.search || packagedPreview || "");
const groundingFixture = runtimeParams.get("groundingFixture") === "1";
const groundingScene = runtimeParams.get("groundingScene") === "1";
document.documentElement.dataset.groundingDebug = runtimeParams.get("groundingDebug") === "1" ? "1" : "0";
document.documentElement.dataset.groundingOff = runtimeParams.get("groundingOff") === "1" ? "1" : "0";
document.documentElement.dataset.buildSha = import.meta.env.VITE_BUILD_SHA ?? "local";

const root = document.getElementById("root");
if (!root) throw new Error("Numberdroid: #root fehlt.");

const levelgenPreview = runtimeParams.get("levelgen");
const Prologue = lazy(() => import("./prologue/Prologue"));
const RoomPlaytest = lazy(() => import("./playtest/RoomPlaytest"));
const prologue = runtimeParams.get("prologue") === "1";
const roomPlaytest = runtimeParams.get("floor") === "studio-room";
const content = groundingScene
  ? <CharacterGroundingSceneFixture />
  : groundingFixture
    ? <CharacterGroundingFixture />
    : levelgenPreview === "ts01"
      ? <LevelCompilerWorkbench />
      : prologue ? <Prologue />
      : roomPlaytest ? <RoomPlaytest />
      : <App />;
createRoot(root).render(<StrictMode><Suspense fallback={<p role="status">Lade Deck …</p>}>{content}</Suspense></StrictMode>);

if (packagedPreview == null && !groundingFixture && !groundingScene && !roomPlaytest && !prologue && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => undefined));
}
