import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useGraphicsQuality, type GraphicsPreset } from "../lib/graphics-quality";
import { ArrowLeft, Pause, Play, RotateCcw, Trophy, Zap } from "lucide-react";
import { readGamepadDirection, type ControllerProfile } from "../lib/controller-profile";
import { playGamepadRumble } from "../lib/gamepad-haptics";
import { useGameWaveSessionSync } from "../hooks/useGameWaveSessionSync";
import {
  advanceOrbitBreakerLevel,
  createOrbitBreakerState,
  stepOrbitBreaker,
  ORBIT_BREAKER_HEIGHT,
  ORBIT_BREAKER_WIDTH,
  type OrbitBreakerState
} from "./orbit-breaker-core.js";

const BEST_SCORE_KEY = "gamewave.orbitbreaker.best";
const ROW_COLORS = ["#ffbd69", "#ff8a9b", "#b18cff", "#63c8ff", "#59e1be"];
type MultiplayerState = Partial<OrbitBreakerState> & {
  ball?: { x?: number; y?: number; vx?: number; vy?: number; radius?: number };
  bricks?: Array<{ id?: number; x?: number; y?: number; alive?: boolean; hp?: number; maxHp?: number }>;
};

function drawOrbitBreaker(
  ctx: CanvasRenderingContext2D,
  state: MultiplayerState,
  trail: Array<{ x: number; y: number }>,
  pulse: number,
  quality: GraphicsPreset = "high"
) {
  const width = ORBIT_BREAKER_WIDTH, height = ORBIT_BREAKER_HEIGHT;
  const background = ctx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#071426");
  background.addColorStop(0.55, "#0b1021");
  background.addColorStop(1, "#130c25");
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  const starStep = quality === "low" ? 4 : quality === "balanced" ? 2 : 1;
  for (let i = 0; i < 52; i += starStep) {
    const x = ((i * 149 + 37) % width);
    const y = ((i * 83 + 19) % height);
    ctx.fillStyle = i % 5 === 0 ? "#8c9dff55" : "#a9c4e51f";
    ctx.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
  }

  ctx.save();
  ctx.strokeStyle = "#7b8cff12";
  ctx.lineWidth = 1;
  const gridStep = quality === "low" ? 80 : 40;
  for (let x = 0; x < width; x += gridStep) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
  }
  ctx.strokeStyle = "#8d7cff16";
  for (let y = 0; y < height; y += gridStep) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }
  ctx.restore();

  const bricks = Array.isArray(state.bricks) ? state.bricks : [];
  bricks.forEach((brick, index) => {
    if (brick.alive === false) return;
    const x = Number(brick.x ?? 0), y = Number(brick.y ?? 0);
    const hp = Math.max(1, Number(brick.hp ?? 1));
    const base = ROW_COLORS[Math.floor(index / 10) % ROW_COLORS.length];
    ctx.save();
    ctx.shadowColor = base;
    ctx.shadowBlur = quality === "low" ? 0 : quality === "balanced" ? (hp > 1 ? 7 : 4) : (hp > 1 ? 13 : 8);
    const gradient = ctx.createLinearGradient(x, y, x, y + 18);
    gradient.addColorStop(0, base);
    gradient.addColorStop(1, hp > 1 ? "#4f4e8f" : "#26344f");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(x, y, 62, 16, 4);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffffff70";
    ctx.lineWidth = 1;
    ctx.stroke();
    if (hp > 1) {
      ctx.fillStyle = "#ffffffd8";
      ctx.fillRect(x + 8, y + 4, 4, 3);
      ctx.fillRect(x + 15, y + 4, 4, 3);
    }
    ctx.restore();
  });

  const paddleX = Math.max(0, Math.min(width - 70, Number(state.paddleX ?? 345)));
  const paddleWidth = Math.max(70, Math.min(190, Number(state.paddleWidth ?? 110)));
  const paddleY = 412;
  ctx.save();
  ctx.shadowColor = "#63dfff";
  ctx.shadowBlur = quality === "low" ? 0 : quality === "balanced" ? 10 : 22;
  const paddleGradient = ctx.createLinearGradient(paddleX, paddleY, paddleX + paddleWidth, paddleY + 10);
  paddleGradient.addColorStop(0, "#8b7cff");
  paddleGradient.addColorStop(0.5, "#73edff");
  paddleGradient.addColorStop(1, "#b88cff");
  ctx.fillStyle = paddleGradient;
  ctx.beginPath();
  ctx.roundRect(paddleX, paddleY, paddleWidth, 11, 6);
  ctx.fill();
  ctx.restore();

  const ball = state.ball ?? { x: 400, y: 390, radius: 8 };
  trail.slice(quality === "low" ? -3 : quality === "balanced" ? -6 : undefined).forEach((point, index) => {
    const alpha = (index + 1) / Math.max(1, trail.length);
    ctx.fillStyle = `rgba(125, 224, 255, ${alpha * 0.2})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 2 + alpha * 3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.save();
  ctx.shadowColor = pulse > 0 ? "#ffdc84" : "#65e6ff";
  ctx.shadowBlur = quality === "low" ? 0 : quality === "balanced" ? 10 : pulse > 0 ? 28 : 22;
  const ballGradient = ctx.createRadialGradient(
    Number(ball.x ?? 400) - 3, Number(ball.y ?? 390) - 3, 1,
    Number(ball.x ?? 400), Number(ball.y ?? 390), 9
  );
  ballGradient.addColorStop(0, "#ffffff");
  ballGradient.addColorStop(0.45, pulse > 0 ? "#ffe7a4" : "#a4f4ff");
  ballGradient.addColorStop(1, "#42aaff");
  ctx.fillStyle = ballGradient;
  ctx.beginPath();
  ctx.arc(Number(ball.x ?? 400), Number(ball.y ?? 390), Number(ball.radius ?? 8), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export default function OrbitBreaker({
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
  const [touchDirectionValue, setTouchDirectionValue] = useState<-1 | 0 | 1>(0);
  const localStateRef = useRef<OrbitBreakerState>(createOrbitBreakerState());
  const pausedRef = useRef(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [combo, setCombo] = useState(0);
  const [paddleX, setPaddleX] = useState(345);
  const [best, setBest] = useState(() => {
    try { return Number(window.localStorage.getItem(BEST_SCORE_KEY) || 0); } catch { return 0; }
  });
  const bestRef = useRef(best);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const sync = useGameWaveSessionSync(multiplayerSessionId, Boolean(multiplayerSessionId), multiplayerRole !== "spectator");
  const syncSnapshotRef = useRef(sync.snapshot);
  const submitInputRef = useRef(sync.submitInput);
  const scoreDisplayRef = useRef(0);
  const livesDisplayRef = useRef(3);
  syncSnapshotRef.current = sync.snapshot;
  submitInputRef.current = sync.submitInput;

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    if (multiplayerSessionId) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = ORBIT_BREAKER_WIDTH;
    canvas.height = ORBIT_BREAKER_HEIGHT;

    let state = createOrbitBreakerState();
    localStateRef.current = state;
    let active = true;
    let frameId = 0;
    let lastTime = 0;
    let uiFrame = 0;
    let pulseFrames = 0;
    let shownCombo = state.combo;
    let shownLevel = state.level;
    const keys = new Set<string>();
    const trail: Array<{ x: number; y: number }> = [];

    const saveBest = (value: number) => {
      const next = Math.max(bestRef.current, value);
      bestRef.current = next;
      setBest(next);
      try { window.localStorage.setItem(BEST_SCORE_KEY, String(next)); } catch { /* storage may be unavailable */ }
    };
    const keyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["arrowleft", "arrowright", "a", "d", " "].includes(key)) event.preventDefault();
      if (key === "p" && !event.repeat) {
        pausedRef.current = !pausedRef.current;
        setPaused(pausedRef.current);
        return;
      }
      keys.add(key);
    };
    const keyUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const onBlur = () => {
      keys.clear();
      pausedRef.current = true;
      setPaused(true);
    };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", onBlur);

    const draw = (now: number) => {
      if (!active) return;
      const frameDelta = lastTime ? Math.min(2.5, Math.max(0.4, (now - lastTime) / (1000 / 60))) : 1;
      lastTime = now;
      if (localStateRef.current !== state) {
        state = localStateRef.current;
        shownCombo = state.combo;
        shownLevel = state.level;
        setScore(state.score);
        setLives(state.lives);
        setLevel(state.level);
        setCombo(state.combo);
        setStatus("playing");
        setPaddleX(state.paddleX);
        trail.length = 0;
      }
      if (!pausedRef.current && state.status === "running") {
        const pad = readGamepadDirection(profile);
        const left = keys.has(profile.leftKey.toLowerCase()) || touchDirection.current < 0 || pad.left;
        const right = keys.has(profile.rightKey.toLowerCase()) || touchDirection.current > 0 || pad.right;
        const direction: -1 | 0 | 1 = left === right ? 0 : left ? -1 : 1;
        const previousScore = state.score;
        const previousLives = state.lives;
        state = stepOrbitBreaker(state, direction, frameDelta);
        localStateRef.current = state;
        if (state.lastBrickHit) {
          pulseFrames = 7;
          playGamepadRumble(profile.vibrationEnabled, 58, 0.18, profile.selectedGamepadIndex);
        }
        if (state.lives !== previousLives) {
          playGamepadRumble(profile.vibrationEnabled, 180, 0.5, profile.selectedGamepadIndex);
          setLives(state.lives);
        }
        if (state.score !== previousScore) {
          setScore(state.score);
          saveBest(state.score);
        }
        if (state.combo !== shownCombo) { shownCombo = state.combo; setCombo(state.combo); }
        if (state.level !== shownLevel) { shownLevel = state.level; setLevel(state.level); }
        if (state.status !== "running") {
          setStatus(state.status);
          saveBest(state.score);
        }
      }

      const ball = state.ball;
      trail.push({ x: ball.x, y: ball.y });
      const trailLimit = graphicsPresetRef.current === "low" ? 3 : graphicsPresetRef.current === "balanced" ? 6 : 9;
      if (trail.length > trailLimit) trail.shift();
      drawOrbitBreaker(ctx, state, trail, pulseFrames, graphicsPresetRef.current);
      if (pulseFrames > 0) pulseFrames -= 1;

      uiFrame += 1;
      if (uiFrame % 6 === 0) setPaddleX(state.paddleX);
      if (uiFrame % 30 === 0) {
        setScore(state.score);
        setLives(state.lives);
      }
      frameId = window.requestAnimationFrame(draw);
    };

    frameId = window.requestAnimationFrame(draw);
    return () => {
      active = false;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [profile, runKey, multiplayerSessionId]);

  useEffect(() => {
    if (!multiplayerSessionId) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = ORBIT_BREAKER_WIDTH;
    canvas.height = ORBIT_BREAKER_HEIGHT;
    const trail: Array<{ x: number; y: number }> = [];
    let raf = 0;
    let pending = false;
    let active = true;
    let previousTick = -1;
    let shownLevel = -1;
    let shownCombo = -1;
    const keys = new Set<string>();
    const down = (event: KeyboardEvent) => keys.add(event.key.toLowerCase());
    const up = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    const draw = () => {
      if (!active) return;
      const state = syncSnapshotRef.current?.state as MultiplayerState | undefined;
      if (state && Number(state.tick ?? -1) !== previousTick) {
        previousTick = Number(state.tick ?? -1);
        const nextScore = Number(state.score ?? 0);
        const nextLives = Number(state.lives ?? 3);
        if (nextScore !== scoreDisplayRef.current) { scoreDisplayRef.current = nextScore; setScore(nextScore); }
        if (nextLives !== livesDisplayRef.current) { livesDisplayRef.current = nextLives; setLives(nextLives); }
        if (Number(state.level ?? 1) !== shownLevel) { shownLevel = Number(state.level ?? 1); setLevel(shownLevel); }
        if (Number(state.combo ?? 0) !== shownCombo) { shownCombo = Number(state.combo ?? 0); setCombo(shownCombo); }
        if (Number.isFinite(Number(state.paddleX))) setPaddleX(Number(state.paddleX));
        if (state.status === "won" || state.status === "lost") setStatus(state.status);
        const point = state.ball;
        if (point && Number.isFinite(Number(point.x)) && Number.isFinite(Number(point.y))) {
          trail.push({ x: Number(point.x), y: Number(point.y) });
          if (trail.length > 9) trail.shift();
        }
      }
      drawOrbitBreaker(ctx, state ?? createOrbitBreakerState(), trail, 0, graphicsPresetRef.current);
      raf = window.requestAnimationFrame(draw);
    };
    const inputTimer = window.setInterval(() => {
      if (!active || multiplayerRole === "spectator" || pending) return;
      const pad = readGamepadDirection(profile);
      const left = keys.has(profile.leftKey.toLowerCase()) || touchDirection.current < 0 || pad.left;
      const right = keys.has(profile.rightKey.toLowerCase()) || touchDirection.current > 0 || pad.right;
      const direction: -1 | 0 | 1 = left === right ? 0 : left ? -1 : 1;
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
    setScore(0);
    setLives(3);
    setLevel(1);
    setCombo(0);
    setStatus("playing");
    pausedRef.current = false;
    setPaused(false);
    setRunKey(value => value + 1);
  };
  const nextLevel = () => {
    const next = advanceOrbitBreakerLevel(localStateRef.current);
    localStateRef.current = next;
    setScore(next.score);
    setLives(next.lives);
    setLevel(next.level);
    setCombo(0);
    setStatus("playing");
  };
  const setTouch = (direction: -1 | 1) => {
    touchDirection.current = direction;
    setTouchDirectionValue(direction);
  };
  const clearTouch = () => {
    touchDirection.current = 0;
    setTouchDirectionValue(0);
  };
  const captureTouchPointer = (event: ReactPointerEvent<HTMLButtonElement>, direction: -1 | 1) => {
    event.preventDefault();
    setTouch(direction);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic input and older WebViews may not expose active pointer capture.
    }
  };
  const releaseTouchPointer = (event: React.PointerEvent<HTMLButtonElement>) => {
    clearTouch();
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // A canceled or completed pointer may already have been released.
    }
  };
  const finishSession = multiplayerSessionId && (sync.sessionStatus === "finished" || sync.sessionStatus === "aborted");
  const finished = multiplayerSessionId ? finishSession : status !== "playing";

  return <div className="neon-game orbit-game orbit-breaker-premium" data-graphics-quality={graphicsQuality.profile.preset} data-orbit-status={status} data-orbit-paused={paused ? "true" : "false"} data-paddle-x={paddleX} data-touch-direction={touchDirectionValue}>
    <div className="neon-game-head">
      <button className="secondary-button" onClick={onExit}><ArrowLeft size={15}/> Back to library</button>
      <div className="orbit-title"><span className="eyebrow">{multiplayerSessionId ? `MULTIPLAYER · ${sync.connectionState.toUpperCase()}` : "GAMEWAVE ORIGINAL · ARCADE"}</span><h2>ORBIT BREAKER</h2><small>LEVEL {level} · NEON BRICK STORM</small></div>
      <div className="game-score"><span>SCORE · LIVES {lives}</span><b>{score.toString().padStart(5,"0")}</b></div>
    </div>
    <div className="orbit-stage">
      <canvas ref={canvasRef} className="neon-canvas orbit-canvas" aria-label="Orbit Breaker. Move the paddle with configured keyboard keys, touch controls, or a connected gamepad."/>
      <div className="orbit-hud">
        <span><small>LEVEL</small><b>{level}</b></span>
        <span><small>COMBO</small><b>{combo > 1 ? `×${combo}` : "—"}</b></span>
        <span><small>BEST</small><b>{best.toString().padStart(5,"0")}</b></span>
      </div>
      {!multiplayerSessionId && paused && <div className="game-over orbit-overlay"><Pause size={30}/><h3>PAUSED</h3><p>The ball and bricks are frozen.</p><button className="primary-button" onClick={() => { pausedRef.current = false; setPaused(false); }}><Play size={15}/> Resume</button></div>}
      {finished && <div className="game-over orbit-overlay">
        <Trophy size={30}/>
        <h3>{status === "won" ? `LEVEL ${level} CLEARED` : "OUT OF LIVES"}</h3>
        <p>Score {score.toLocaleString()} · Best {best.toLocaleString()}</p>
        {!multiplayerSessionId && status === "won" && <button className="primary-button" onClick={nextLevel}><Zap size={15}/> Next level</button>}
        {!multiplayerSessionId && <button className="secondary-button" onClick={restart}><RotateCcw size={15}/> Restart run</button>}
        {multiplayerSessionId && <span className="orbit-multiplayer-note">Match complete · results are server-authoritative</span>}
      </div>}
    </div>
    <div className="orbit-control-row">
      <div className="orbit-control-status"><span>{multiplayerSessionId ? (multiplayerRole === "spectator" ? "SPECTATOR · WATCH ONLY" : "SHARED SERVER SESSION") : `${profile.leftKey} / ${profile.rightKey} / GAMEPAD`}</span><span>BEST {best.toLocaleString()}</span></div>
      <div className="neon-controls orbit-controls">
        <div className="touch-controls">
          <button aria-label="Move left" onPointerDown={event => captureTouchPointer(event, -1)} onPointerUp={releaseTouchPointer} onPointerCancel={releaseTouchPointer} onLostPointerCapture={clearTouch}>◀</button>
          <button aria-label="Move right" onPointerDown={event => captureTouchPointer(event, 1)} onPointerUp={releaseTouchPointer} onPointerCancel={releaseTouchPointer} onLostPointerCapture={clearTouch}>▶</button>
        </div>
        {!multiplayerSessionId && status === "playing" && <div className="orbit-actions">
          <button className="secondary-button" onClick={() => { pausedRef.current = !pausedRef.current; setPaused(pausedRef.current); }} aria-label={paused ? "Resume game" : "Pause game"}>{paused ? <Play size={14}/> : <Pause size={14}/>} {paused ? "Resume" : "Pause"}</button>
          <button className="secondary-button" onClick={restart}><RotateCcw size={14}/> Restart</button>
        </div>}
      </div>
    </div>
    <p className="orbit-help">{multiplayerSessionId ? "Server-authoritative shared session" : "Paddle: configured left/right keys · Gamepad: mapped d-pad/axis · Mobile: touch arrows · P: pause / resume"}</p>
  </div>;
}
