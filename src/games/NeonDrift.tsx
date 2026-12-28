import { useEffect, useRef, useState } from "react";
import { useGraphicsQuality, type GraphicsPreset } from "../lib/graphics-quality";
import { ArrowLeft, Gauge, Pause, Play, RotateCcw, Trophy } from "lucide-react";
import { readGamepadDirection, type ControllerProfile } from "../lib/controller-profile";
import { playGamepadRumble } from "../lib/gamepad-haptics";
import { useGameWaveSessionSync } from "../hooks/useGameWaveSessionSync";
import {
  createNeonDriftState,
  stepNeonDriftState,
  NEON_DRIFT_HEIGHT,
  NEON_DRIFT_PLAYER_Y,
  NEON_DRIFT_WIDTH,
  type NeonDriftDifficulty,
  type NeonDriftObstacle,
  type NeonDriftPlayer,
  type NeonDriftState
} from "./neon-drift-core.js";

const BEST_SCORE_KEY = "gamewave.neondrift.best";
const DIFFICULTY_KEY = "gamewave.neondrift.difficulty";
const PLAYER_ID = "local-player";
const DIFFICULTIES: NeonDriftDifficulty[] = ["rookie", "standard", "expert"];

function loadDifficulty(): NeonDriftDifficulty {
  try {
    const value = window.localStorage.getItem(DIFFICULTY_KEY);
    return DIFFICULTIES.includes(value as NeonDriftDifficulty) ? value as NeonDriftDifficulty : "standard";
  } catch {
    return "standard";
  }
}

function drawNeonDriftScene(
  ctx: CanvasRenderingContext2D,
  players: Record<string, NeonDriftPlayer>,
  obstacles: NeonDriftObstacle[],
  elapsedSeconds: number,
  frame: number,
  quality: GraphicsPreset = "high"
) {
  const width = NEON_DRIFT_WIDTH, height = NEON_DRIFT_HEIGHT;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#050917");
  sky.addColorStop(0.46, "#10132e");
  sky.addColorStop(1, "#080e1e");
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const horizon = 142;
  const buildings = [
    [0, 70, 45, 72], [54, 42, 48, 100], [113, 83, 39, 59], [165, 28, 57, 114],
    [235, 65, 50, 77], [300, 44, 44, 98], [358, 76, 51, 66], [422, 36, 49, 106],
    [483, 62, 56, 80], [553, 20, 49, 122], [614, 59, 56, 83], [683, 37, 46, 105], [743, 71, 57, 71]
  ];
  buildings.forEach(([x, , w, h], index) => {
    ctx.fillStyle = index % 3 === 0 ? "#19264a" : "#111c39";
    ctx.fillRect(x, horizon - h, w, h);
    ctx.fillStyle = "#5c83d333";
    ctx.fillRect(x + 5, horizon - h + 8, Math.max(2, w - 10), 2);
    const windowStep = quality === "low" ? 2 : 1;
    for (let row = 0; row < Math.floor(h / 15); row += windowStep) {
      for (let col = 0; col < Math.floor(w / 12); col += windowStep) {
        ctx.fillStyle = (row + col + index) % 4 === 0 ? "#9bdcff99" : "#8d83ff3b";
        ctx.fillRect(x + 6 + col * 12, horizon - h + 14 + row * 15, 4, 5);
      }
    }
  });

  ctx.save();
  ctx.strokeStyle = "#5c7bff24";
  ctx.lineWidth = 1;
  for (let x = -10; x <= width + 10; x += 40) {
    ctx.beginPath();
    ctx.moveTo(width / 2 + (x - width / 2) * 0.08, horizon);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  const scroll = (elapsedSeconds * 115 + frame * 0.35) % 36;
  for (let y = horizon + 12 + scroll; y < height; y += 36) {
    const depth = (y - horizon) / (height - horizon);
    ctx.strokeStyle = `rgba(110,132,255,${0.09 + depth * 0.11})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "#69dfff5a";
  ctx.lineWidth = 2;
  for (const side of [0.27, 0.73]) {
    const xTop = width / 2 + (width * side - width / 2) * 0.08;
    ctx.beginPath();
    ctx.moveTo(xTop, horizon);
    ctx.lineTo(width * side, height);
    ctx.stroke();
  }
  ctx.restore();

  obstacles.forEach(item => {
    const x = Number(item.x), y = Number(item.y), w = Number(item.width), h = Number(item.height);
    ctx.save();
    ctx.shadowColor = "#ff4f87";
    ctx.shadowBlur = quality === "low" ? 0 : quality === "balanced" ? 8 : 18;
    const gradient = ctx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, "#ff9bb9");
    gradient.addColorStop(0.35, "#ff5e9e");
    gradient.addColorStop(1, "#8f2d78");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffe2efb8";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#fff0f766";
    ctx.fillRect(x + 7, y + 4, Math.max(5, w - 14), 2);
    ctx.restore();
  });

  Object.entries(players).forEach(([id, player], index) => {
    if (!player || player.alive === false) return;
    const x = Math.max(28, Math.min(width - 28, Number(player.x ?? width / 2)));
    const y = NEON_DRIFT_PLAYER_Y;
    const color = id === PLAYER_ID || index === 0 ? "#bba0ff" : "#65eaff";
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = quality === "low" ? 0 : quality === "balanced" ? 10 : 24;
    ctx.strokeStyle = "#d7fbffb0";
    ctx.lineWidth = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x - 23, y + 19);
    ctx.lineTo(x, y + 11);
    ctx.lineTo(x + 23, y + 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x - 2, y - 12, 4, 13);
    ctx.fillStyle = "#ff83d4";
    ctx.fillRect(x - 5, y + 18, 3, 9 + (frame % 4));
    ctx.fillRect(x + 2, y + 18, 3, 9 + (frame % 4));
    ctx.restore();
  });

  ctx.save();
  ctx.fillStyle = "#d4e3ff";
  ctx.font = "600 8px system-ui, sans-serif";
  ctx.letterSpacing = "2px";
  ctx.fillText("NEON CIRCUIT", 16, 20);
  ctx.fillStyle = "#91a6d9";
  ctx.font = "8px system-ui, sans-serif";
  ctx.fillText(`SURVIVAL ${Math.floor(elapsedSeconds)}s`, 16, 34);
  ctx.restore();
}

export default function NeonDrift({
  onExit,
  profile,
  multiplayerSessionId = null,
  multiplayerRole = "member"
}: {
  onExit: () => void;
  profile: ControllerProfile;
  multiplayerSessionId?: string | null;
  multiplayerRole?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const graphicsQuality = useGraphicsQuality();
  const graphicsPresetRef = useRef<GraphicsPreset>(graphicsQuality.profile.preset);
  graphicsPresetRef.current = graphicsQuality.profile.preset;
  const touchDirection = useRef(0);
  const localStateRef = useRef<NeonDriftState>(createNeonDriftState());
  const pausedRef = useRef(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => {
    try { return Number(window.localStorage.getItem(BEST_SCORE_KEY) || 0); } catch { return 0; }
  });
  const bestRef = useRef(best);
  const [difficulty, setDifficulty] = useState<NeonDriftDifficulty>(loadDifficulty);
  const [playerX, setPlayerX] = useState(NEON_DRIFT_WIDTH / 2);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const sync = useGameWaveSessionSync(multiplayerSessionId, Boolean(multiplayerSessionId), multiplayerRole !== "spectator");
  const syncSnapshotRef = useRef(sync.snapshot);
  const submitInputRef = useRef(sync.submitInput);
  const scoreDisplayRef = useRef(0);
  syncSnapshotRef.current = sync.snapshot;
  submitInputRef.current = sync.submitInput;

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    if (multiplayerSessionId) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = NEON_DRIFT_WIDTH;
    canvas.height = NEON_DRIFT_HEIGHT;

    let state = createNeonDriftState(difficulty);
    localStateRef.current = state;
    let active = true;
    let lastTime = 0;
    let frame = 0;
    let raf = 0;
    const keys = new Set<string>();

    const saveBest = (value: number) => {
      const next = Math.max(bestRef.current, value);
      if (next <= bestRef.current) return;
      bestRef.current = next;
      setBest(next);
      try { window.localStorage.setItem(BEST_SCORE_KEY, String(next)); } catch { /* storage may be unavailable */ }
    };

    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === profile.leftKey.toLowerCase() || key === profile.rightKey.toLowerCase() || key === "p") event.preventDefault();
      if (key === "p" && !event.repeat) {
        pausedRef.current = !pausedRef.current;
        setPaused(pausedRef.current);
        return;
      }
      keys.add(key);
    };
    const up = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const onBlur = () => {
      keys.clear();
      pausedRef.current = true;
      setPaused(true);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", onBlur);

    const draw = (now: number) => {
      if (!active) return;
      const dt = lastTime ? Math.max(0, Math.min(0.05, (now - lastTime) / 1000)) : 1 / 60;
      lastTime = now;
      frame += 1;

      if (!pausedRef.current && state.status === "running") {
        const pad = readGamepadDirection(profile);
        const left = keys.has(profile.leftKey.toLowerCase()) || touchDirection.current < 0 || pad.left;
        const right = keys.has(profile.rightKey.toLowerCase()) || touchDirection.current > 0 || pad.right;
        const direction = left === right ? 0 : left ? -1 : 1;
        state = stepNeonDriftState(state, PLAYER_ID, direction, dt);
        localStateRef.current = state;
        const player = state.players[PLAYER_ID];
        const currentScore = Math.floor(player?.score ?? 0);
        if (currentScore !== scoreDisplayRef.current) {
          scoreDisplayRef.current = currentScore;
          setScore(currentScore);
        }
        saveBest(currentScore);
        if (player?.alive === false || state.status === "finished") {
          playGamepadRumble(profile.vibrationEnabled, 180, 0.65, profile.selectedGamepadIndex);
          setGameOver(true);
        }
      }

      const player = state.players[PLAYER_ID];
      if (frame % 5 === 0 && player) setPlayerX(player.x);
      drawNeonDriftScene(ctx, state.players, state.obstacles, state.elapsedSeconds, frame, graphicsPresetRef.current);
      if (!gameOver && state.status === "running") raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => {
      active = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", onBlur);
    };
  }, [profile, runKey, multiplayerSessionId, difficulty]);

  useEffect(() => {
    if (!multiplayerSessionId) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = NEON_DRIFT_WIDTH;
    canvas.height = NEON_DRIFT_HEIGHT;
    let frame = 0, raf = 0, pending = false, active = true, previousTick = -1;
    const keys = new Set<string>();
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === profile.leftKey.toLowerCase() || key === profile.rightKey.toLowerCase()) event.preventDefault();
      keys.add(key);
    };
    const up = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    const draw = () => {
      if (!active) return;
      frame += 1;
      const state = syncSnapshotRef.current?.state as {
        players?: Record<string, NeonDriftPlayer>;
        obstacles?: NeonDriftObstacle[];
        elapsedSeconds?: number;
        tick?: number;
        status?: string;
      } | undefined;
      if (state && Number(state.tick ?? -1) !== previousTick) {
        previousTick = Number(state.tick ?? -1);
        const topScore = Object.values(state.players ?? {}).reduce((value, player) => Math.max(value, Number(player?.score ?? 0)), 0);
        if (Math.floor(topScore) !== scoreDisplayRef.current) {
          scoreDisplayRef.current = Math.floor(topScore);
          setScore(scoreDisplayRef.current);
        }
        const own = Object.values(state.players ?? {}).find(player => player?.alive !== false);
        if (own) setPlayerX(own.x);
        if (state.status === "finished") setGameOver(true);
      }
      drawNeonDriftScene(ctx, state?.players ?? {}, state?.obstacles ?? [], Number(state?.elapsedSeconds ?? 0), frame, graphicsPresetRef.current);
      raf = window.requestAnimationFrame(draw);
    };
    const inputTimer = window.setInterval(() => {
      if (!active || multiplayerRole === "spectator" || pending) return;
      const pad = readGamepadDirection(profile);
      const left = keys.has(profile.leftKey.toLowerCase()) || touchDirection.current < 0 || pad.left;
      const right = keys.has(profile.rightKey.toLowerCase()) || touchDirection.current > 0 || pad.right;
      const direction = left === right ? 0 : left ? -1 : 1;
      pending = true;
      void submitInputRef.current(direction).catch(() => undefined).finally(() => { pending = false; });
    }, 125);
    raf = window.requestAnimationFrame(draw);
    return () => {
      active = false;
      window.clearInterval(inputTimer);
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [multiplayerSessionId, multiplayerRole, profile]);

  const restart = () => {
    scoreDisplayRef.current = 0;
    setScore(0);
    setGameOver(false);
    pausedRef.current = false;
    setPaused(false);
    setRunKey(value => value + 1);
  };
  const changeDifficulty = (value: NeonDriftDifficulty) => {
    setDifficulty(value);
    try { window.localStorage.setItem(DIFFICULTY_KEY, value); } catch { /* storage may be unavailable */ }
    restart();
  };
  const finishSession = multiplayerSessionId && (sync.sessionStatus === "finished" || sync.sessionStatus === "aborted");
  const finished = gameOver || Boolean(finishSession);

  return <div className="neon-game neon-drift-premium" data-graphics-quality={graphicsQuality.profile.preset} data-neon-status={finished ? "finished" : "running"} data-neon-paused={paused ? "true" : "false"} data-player-x={playerX}>
    <div className="neon-game-head">
      <button className="secondary-button" onClick={onExit}><ArrowLeft size={15}/> Back to library</button>
      <div className="neon-title"><span className="eyebrow">{multiplayerSessionId ? `MULTIPLAYER · ${sync.connectionState.toUpperCase()}` : "GAMEWAVE ORIGINAL · ARCADE"}</span><h2>NEON DRIFT</h2><small>NEON CIRCUIT · SURVIVAL RUN</small></div>
      <div className="game-score"><span>SCORE</span><b>{score.toString().padStart(5, "0")}</b></div>
    </div>
    <div className="neon-stage">
      <canvas ref={canvasRef} className="neon-canvas neon-drift-canvas" aria-label="Neon Drift. Dodge incoming traffic using configured keyboard controls, touchscreen buttons or a connected gamepad."/>
      <div className="neon-stage-hud">
        <span><small>BEST</small><b>{best.toString().padStart(5, "0")}</b></span>
        <span><small>DIFFICULTY</small><b>{multiplayerSessionId ? "SERVER" : difficulty.toUpperCase()}</b></span>
        <span><small>MODE</small><b>{multiplayerSessionId ? "ONLINE" : "SOLO"}</b></span>
      </div>
      {!multiplayerSessionId && paused && !finished && <div className="game-over neon-overlay">
        <Pause size={30}/><h3>PAUSED</h3><p>Your run is safely frozen.</p>
        <button className="primary-button" onClick={() => { pausedRef.current = false; setPaused(false); }}><Play size={15}/> Resume run</button>
      </div>}
      {finished && <div className="game-over neon-overlay">
        <Trophy size={30}/><h3>RUN COMPLETE</h3><p>Score {score.toLocaleString()} · Best {best.toLocaleString()}</p>
        {!multiplayerSessionId && <button className="primary-button" onClick={restart}><RotateCcw size={15}/> Run again</button>}
        {multiplayerSessionId && <span className="neon-online-note">Session complete · server-authoritative result</span>}
      </div>}
    </div>
    <div className="neon-controls neon-control-row">
      <div className="neon-control-meta"><span>{multiplayerSessionId ? (multiplayerRole === "spectator" ? "SPECTATOR · WATCH ONLY" : "SHARED SERVER SESSION") : `${profile.leftKey} / ${profile.rightKey} / GAMEPAD`}</span><span><Trophy size={12}/> BEST {best}</span></div>
      <div className="neon-control-actions">
        <div className="touch-controls">
          <button aria-label="Move left" onPointerDown={() => touchDirection.current = -1} onPointerUp={() => touchDirection.current = 0} onPointerCancel={() => touchDirection.current = 0} onPointerLeave={() => touchDirection.current = 0}>◀</button>
          <button aria-label="Move right" onPointerDown={() => touchDirection.current = 1} onPointerUp={() => touchDirection.current = 0} onPointerCancel={() => touchDirection.current = 0} onPointerLeave={() => touchDirection.current = 0}>▶</button>
        </div>
        {!multiplayerSessionId && <div className="neon-actions">
          <label className="neon-difficulty"><Gauge size={13}/><select aria-label="Neon Drift difficulty" value={difficulty} onChange={event => changeDifficulty(event.target.value as NeonDriftDifficulty)}>{DIFFICULTIES.map(value => <option key={value} value={value}>{value[0].toUpperCase()+value.slice(1)}</option>)}</select></label>
          {!finished && <button className="secondary-button" onClick={() => { pausedRef.current = !pausedRef.current; setPaused(pausedRef.current); }} aria-label={paused ? "Resume game" : "Pause game"}>{paused ? <Play size={14}/> : <Pause size={14}/>} {paused ? "Resume" : "Pause"}</button>}
          {finished && <button className="secondary-button" onClick={restart}><RotateCcw size={14}/> Restart</button>}
        </div>}
      </div>
    </div>
    <p className="neon-help">{multiplayerSessionId ? "Shared server session · player input is validated by GameWave" : "Dodge the neon traffic · Arrow keys or configured bindings · Gamepad · Touch controls · P pauses the run"}</p>
  </div>;
}
