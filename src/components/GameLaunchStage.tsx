import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Maximize2, Minimize2, RotateCcw, Gamepad2, Keyboard, Smartphone, X } from "lucide-react";
import { GraphicsQualityProvider } from "../lib/graphics-quality";
import GraphicsQualityControl from "./GraphicsQualityControl";

type Props = {
  title: string;
  subtitle: string;
  onExit: () => void;
  onRestart: () => void;
  showGraphicsQuality?: boolean;
  children: ReactNode;
};

export default function GameLaunchStage({ title, subtitle, onExit, onRestart, showGraphicsQuality = true, children }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isWindowed, setIsWindowed] = useState(false);
  const [showControls, setShowControls] = useState(false);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === stageRef.current) await document.exitFullscreen();
      else await stageRef.current?.requestFullscreen();
    } catch {
      // The stage still fills the available viewport when native fullscreen is unavailable.
    }
  }

  async function toggleWindowed() {
    if (document.fullscreenElement === stageRef.current) {
      try { await document.exitFullscreen(); } catch { /* Preserve the current state if the browser blocks exit. */ }
    }
    setIsWindowed(current => !current);
  }

  return <GraphicsQualityProvider><div className={"game-launch-stage" + (isWindowed ? " game-launch-windowed" : "")} ref={stageRef} data-game-launch="true" data-windowed={isWindowed} data-fullscreen={isFullscreen}>
    <header className="game-launch-toolbar">
      <div className="game-launch-brand">
        <button className="game-launch-icon" onClick={onExit} aria-label="Exit game" title="Exit game"><ArrowLeft size={19}/></button>
        <div className="game-launch-title"><b>{title}</b><small>{subtitle}</small></div>
      </div>
      <div className="game-launch-actions">
        {showGraphicsQuality && <GraphicsQualityControl/>}
        <button className={"game-launch-control" + (showControls ? " active" : "")} onClick={() => setShowControls(value => !value)} aria-expanded={showControls}><Gamepad2 size={16}/><span>Controls</span></button>
        <button className="game-launch-control" onClick={onRestart}><RotateCcw size={16}/><span>Restart</span></button>
        <button className="game-launch-control game-launch-windowed-toggle" onClick={() => void toggleWindowed()} aria-label={isWindowed ? "Expand game to full view" : "Minimize to windowed size"} title={isWindowed ? "Expand game to full view" : "Minimize to windowed size"}>{isWindowed ? <Maximize2 size={16}/> : <Minimize2 size={16}/>}<span>{isWindowed ? "Expand" : "Windowed"}</span></button>
        <button className="game-launch-control game-launch-fullscreen" onClick={toggleFullscreen} aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"} title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}>{isFullscreen ? <Minimize2 size={17}/> : <Maximize2 size={17}/>}<span>{isFullscreen ? "Exit full screen" : "Full screen"}</span></button>
        <button className="game-launch-icon game-launch-close" onClick={onExit} aria-label="Close game" title="Close game"><X size={18}/></button>
      </div>
    </header>
    {showControls && <aside className="game-launch-help" role="dialog" aria-label="Game controls">
      <div className="game-launch-help-head"><b>How to play</b><button onClick={() => setShowControls(false)} aria-label="Close controls"><X size={16}/></button></div>
      <div className="game-launch-help-row"><Keyboard size={17}/><span><b>Keyboard</b><small>Use the keys shown in the selected game's instructions.</small></span></div>
      <div className="game-launch-help-row"><Smartphone size={17}/><span><b>Touch</b><small>Use on-screen game controls where the game supports touch input.</small></span></div>
      <div className="game-launch-help-row"><Gamepad2 size={17}/><span><b>Controller</b><small>Connect a supported gamepad; button mapping depends on the game.</small></span></div>
      <p>Each game keeps its own gameplay rules and controls. The GameWave toolbar stays available for leaving, restarting, and resizing the play area.</p>
    </aside>}
    <main className="game-launch-viewport">{children}</main>
  </div></GraphicsQualityProvider>;
}
