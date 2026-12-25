import { useEffect, useRef, useState } from "react";
import { ArrowLeft, RotateCcw, Trophy } from "lucide-react";
import type { ControllerProfile } from "../lib/controller-profile";
import { playGamepadRumble } from "../lib/gamepad-haptics";

type Obstacle = { x: number; y: number; width: number; height: number; speed: number };

export default function NeonDrift({ onExit, profile }: { onExit: () => void; profile: ControllerProfile }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const touchDirection = useRef(0);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => {
    try { return Number(window.localStorage.getItem("gamewave.neondrift.best") || 0); } catch { return 0; }
  });
  const [gameOver, setGameOver] = useState(false);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const width = 800;
    const height = 450;
    canvas.width = width;
    canvas.height = height;
    let playerX = width / 2;
    const playerY = height - 74;
    let obstacles: Obstacle[] = [];
    let frame = 0;
    let currentScore = 0;
    let animationFrame = 0;
    let active = true;
    const keys = new Set<string>();

    const down = (event: KeyboardEvent) => {
      if ([profile.leftKey, profile.rightKey].includes(event.key)) event.preventDefault();
      keys.add(event.key.toLowerCase());
    };
    const up = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    const draw = () => {
      if (!active) return;
      frame++;
      const pad = navigator.getGamepads?.()[0];
      const rawAxis = pad?.axes?.[profile.axisIndex] ?? 0;
      const axis = Math.abs(rawAxis) < profile.axisDeadzone ? 0 : (profile.invertHorizontal ? -rawAxis : rawAxis);
      const left = keys.has(profile.leftKey.toLowerCase()) || touchDirection.current < 0 || axis < -profile.axisDeadzone;
      const right = keys.has(profile.rightKey.toLowerCase()) || touchDirection.current > 0 || axis > profile.axisDeadzone;
      if (left) playerX -= 5.5;
      if (right) playerX += 5.5;
      playerX = Math.max(28, Math.min(width - 28, playerX));

      if (frame % Math.max(20, 54 - Math.floor(currentScore / 100)) === 0) {
        const obstacleWidth = 30 + Math.random() * 38;
        obstacles.push({
          x: 20 + Math.random() * (width - obstacleWidth - 40),
          y: -40,
          width: obstacleWidth,
          height: 20 + Math.random() * 25,
          speed: 3 + Math.min(5, currentScore / 450)
        });
      }
      obstacles = obstacles.filter(item => item.y < height + 60);
      obstacles.forEach(item => item.y += item.speed);

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#090d1b";
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "#7c5cff20";
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      }
      for (let y = (frame * 3) % 40; y < height; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      }
      ctx.fillStyle = "#b78cff";
      ctx.shadowColor = "#a855f7";
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.moveTo(playerX, playerY - 25);
      ctx.lineTo(playerX - 22, playerY + 20);
      ctx.lineTo(playerX + 22, playerY + 20);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      let hit = false;
      obstacles.forEach(item => {
        ctx.fillStyle = "#ff6b9d";
        ctx.shadowColor = "#ff4f87";
        ctx.shadowBlur = 14;
        ctx.fillRect(item.x, item.y, item.width, item.height);
        ctx.shadowBlur = 0;
        const closestX = Math.max(item.x, Math.min(playerX, item.x + item.width));
        const closestY = Math.max(item.y, Math.min(playerY, item.y + item.height));
        if (Math.hypot(playerX - closestX, playerY - closestY) < 22) hit = true;
      });

      if (hit) {
        playGamepadRumble(profile.vibrationEnabled, 180, 0.7);
        active = false;
        const finalScore = Math.floor(currentScore);
        setScore(finalScore);
        setGameOver(true);
        setBest(previous => {
          const next = Math.max(previous, finalScore);
          try { window.localStorage.setItem("gamewave.neondrift.best", String(next)); } catch { /* storage may be disabled */ }
          return next;
        });
        return;
      }
      currentScore += 0.18;
      if (frame % 8 === 0) setScore(Math.floor(currentScore));
      animationFrame = window.requestAnimationFrame(draw);
    };

    animationFrame = window.requestAnimationFrame(draw);
    return () => {
      active = false;
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [profile, runKey]);

  return <div className="neon-game">
    <div className="neon-game-head">
      <button className="secondary-button" onClick={onExit}><ArrowLeft size={15}/> Back to library</button>
      <div><span className="eyebrow">GAMEWAVE ORIGINAL</span><h2>NEON DRIFT</h2></div>
      <div className="game-score"><span>SCORE</span><b>{score.toString().padStart(4, "0")}</b></div>
    </div>
    <canvas ref={canvasRef} className="neon-canvas" aria-label="Neon Drift. Use configured keyboard keys, touch buttons, or a connected gamepad."/>
    {gameOver && <div className="game-over"><Trophy size={30}/><h3>Run complete</h3><p>Final score: {score}</p><button className="primary-button" onClick={() => { setScore(0); setGameOver(false); setRunKey(value => value + 1); }}><RotateCcw size={15}/> Play again</button></div>}
    <div className="neon-controls">
      <span>{profile.leftKey} / {profile.rightKey} / GAMEPAD</span>
      <div className="touch-controls">
        <button aria-label="Move left" onPointerDown={() => touchDirection.current = -1} onPointerUp={() => touchDirection.current = 0} onPointerCancel={() => touchDirection.current = 0} onPointerLeave={() => touchDirection.current = 0}>◀</button>
        <button aria-label="Move right" onPointerDown={() => touchDirection.current = 1} onPointerUp={() => touchDirection.current = 0} onPointerCancel={() => touchDirection.current = 0} onPointerLeave={() => touchDirection.current = 0}>▶</button>
      </div>
      <span><Trophy size={13}/> BEST {best}</span>
    </div>
  </div>;
}