import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Camera, Gamepad2, MessageSquare, MonitorPlay, RotateCcw, Save, Users } from "lucide-react";
import { isLayoutProfile, publishLayoutProfile, type LayoutPlacement, type LayoutProfile, type LayoutTile } from "../lib/layout-profile";

type Tile = LayoutTile;
type Profile = LayoutProfile;
type Gesture = {
  tile: Tile;
  mode: "move" | "resize";
  pointerId: number;
  startX: number;
  startY: number;
  rectWidth: number;
  rectHeight: number;
  placement: LayoutPlacement;
};
const storageKey = "gamewave.layout-profiles.v1";
const defaultPlacements: Record<Tile, LayoutPlacement> = {
  game: { x: 0, y: 0, width: 100, height: 100 },
  camera: { x: 74, y: 4, width: 23, height: 24 },
  chat: { x: 75, y: 32, width: 22, height: 45 },
  players: { x: 3, y: 68, width: 40, height: 27 },
};
const defaults: Profile[] = [
  { name: "Immersive", preset: "immersive", tiles: ["game", "camera", "chat", "players"], hidden: ["camera", "chat", "players"] },
  { name: "Picture-in-picture", preset: "pip", tiles: ["game", "camera", "chat", "players"], hidden: ["chat", "players"] },
  { name: "Broadcast", preset: "broadcast", tiles: ["game", "camera", "chat", "players"], hidden: ["chat"] },
  { name: "Multiplayer", preset: "multiplayer", tiles: ["game", "camera", "chat", "players"], hidden: [] },
  { name: "Custom", preset: "custom", tiles: ["game", "camera", "chat", "players"], hidden: ["chat"], placements: defaultPlacements },
];
const labels: Record<Tile, string> = { game: "Gameplay", camera: "Camera", chat: "Chat", players: "Players" };
const descriptions: Record<Tile, string> = {
  game: "Primary gameplay source",
  camera: "Host camera overlay",
  chat: "Live moderated room messages in the outgoing program; editor shows a layout preview",
  players: "Real host-authorized subscribed guest video feeds",
};
const icons = { game: Gamepad2, camera: Camera, chat: MessageSquare, players: Users };

function readProfiles(): Profile[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return defaults;
    const saved = parsed.filter(isLayoutProfile);
    if (!saved.length) return defaults;
    const missingDefaults = defaults.filter(item => !saved.some(existing => existing.preset === item.preset));
    return [...saved, ...missingDefaults];
  } catch { return defaults; }
}

function placementFor(profile: Profile, tile: Tile): LayoutPlacement {
  return profile.placements?.[tile] ?? defaultPlacements[tile];
}

export default function LayoutStudio() {
  const [profiles, setProfiles] = useState<Profile[]>(readProfiles);
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState<Tile | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const profile = profiles[Math.min(active, profiles.length - 1)] ?? defaults[0];
  const visible = useMemo(() => profile.tiles.filter(tile => !profile.hidden.includes(tile)), [profile]);
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(profiles)); } catch { /* storage may be disabled */ }
    const activeProfile = profiles[Math.min(active, profiles.length - 1)] ?? defaults[0];
    publishLayoutProfile(activeProfile);
  }, [profiles, active]);

  function patch(next: Partial<Profile>) {
    setProfiles(current => current.map((item, index) => index === active ? { ...item, ...next } : item));
  }
  function toggle(tile: Tile) {
    const hidden = profile.hidden.includes(tile)
      ? profile.hidden.filter(item => item !== tile)
      : [...profile.hidden, tile];
    if (tile === "game" && hidden.includes("game")) return;
    patch({ hidden });
  }
  function move(target: Tile) {
    if (!dragging || dragging === target) return;
    const tiles = [...profile.tiles];
    const from = tiles.indexOf(dragging), to = tiles.indexOf(target);
    if (from < 0 || to < 0) return;
    tiles.splice(from, 1);
    tiles.splice(to, 0, dragging);
    patch({ tiles });
    setDragging(null);
  }
  function beginPlacementEdit(event: ReactPointerEvent<HTMLElement>, tile: Tile, mode: Gesture["mode"]) {
    if (profile.preset !== "custom") return;
    const canvas = canvasRef.current;
    const rect = canvas?.getBoundingClientRect();
    if (!canvas || !rect?.width || !rect.height) return;
    event.preventDefault();
    event.stopPropagation();
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* capture may be unavailable */ }
    gestureRef.current = {
      tile, mode, pointerId: event.pointerId,
      startX: event.clientX, startY: event.clientY,
      rectWidth: rect.width, rectHeight: rect.height,
      placement: { ...placementFor(profile, tile) },
    };
  }
  function updatePlacement(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId || profile.preset !== "custom") return;
    const dx = (event.clientX - gesture.startX) / gesture.rectWidth * 100;
    const dy = (event.clientY - gesture.startY) / gesture.rectHeight * 100;
    const minWidth = gesture.tile === "game" ? 40 : 10;
    const minHeight = gesture.tile === "game" ? 40 : 10;
    let next = { ...gesture.placement };
    if (gesture.mode === "move") {
      next.x = Math.max(0, Math.min(100 - next.width, gesture.placement.x + dx));
      next.y = Math.max(0, Math.min(100 - next.height, gesture.placement.y + dy));
    } else {
      next.width = Math.max(minWidth, Math.min(100 - next.x, gesture.placement.width + dx));
      next.height = Math.max(minHeight, Math.min(100 - next.y, gesture.placement.height + dy));
    }
    patch({ placements: { ...profile.placements, [gesture.tile]: next } });
  }
  function endPlacementEdit(event: ReactPointerEvent<HTMLDivElement>) {
    if (gestureRef.current?.pointerId === event.pointerId) gestureRef.current = null;
  }
  function saveAs() {
    const name = window.prompt("Name this layout profile", "My layout");
    if (!name?.trim()) return;
    const copy = { ...profile, name: name.trim().slice(0, 32) };
    setProfiles(current => [...current, copy]);
    setActive(profiles.length);
  }
  function remove() {
    if (profiles.length <= 1) return;
    setProfiles(current => current.filter((_, index) => index !== active));
    setActive(Math.max(0, active - 1));
  }
  function reset() {
    setProfiles(defaults);
    setActive(0);
  }

  return <section className="page layout-studio">
    <div className="section-heading">
      <div><span className="eyebrow">PERSONALIZE YOUR STAGE</span><h3>Layout editor</h3><p className="muted">Choose one of five stage modes. In Custom, drag panel headers to move them and the corner handles to resize them; gameplay, camera and subscribed guest video use those saved positions. Chat renders the real moderated room feed in the outgoing program when visible.</p></div>
      <span className="status-live">SAVED PROFILES</span>
    </div>
    <div className="layout-editor-grid">
      <aside className="layout-editor-controls">
        <h4>LAYOUT PROFILES</h4>
        <div className="profile-picker">{profiles.map((item, index) =>
          <button key={index} className={active === index ? "layout-profile active" : "layout-profile"} onClick={() => setActive(index)}>
            <span>{item.name}</span><small>{item.hidden.length ? 4 - item.hidden.length : 4} visible panels</small>
          </button>
        )}</div>
        <div className="layout-control-actions"><button className="primary-button" onClick={saveAs}><Save size={14}/> Save as new</button><button className="small-button" onClick={remove} disabled={profiles.length <= 1}>Delete</button></div>
        <div className="divider"/>
        <h4>STAGE PANELS</h4>
        {(["game","camera","chat","players"] as Tile[]).map(tile => {
          const Icon = icons[tile];
          return <label className="layout-toggle" key={tile}><span className="layout-toggle-icon"><Icon size={15}/></span><span><b>{labels[tile]}</b><small>{descriptions[tile]}</small></span><input type="checkbox" checked={!profile.hidden.includes(tile)} disabled={tile === "game"} onChange={() => toggle(tile)}/></label>;
        })}
        <div className="divider"/>
        <h4>COMPOSITION PRESETS</h4>
        <div className="preset-grid">{[
          ["immersive","Immersive"],["pip","Picture-in-picture"],["broadcast","Broadcast"],["multiplayer","Multiplayer"],["custom","Custom"]
        ].map(([id,label]) => <button key={id} className={profile.preset === id ? "preset-button selected" : "preset-button"} onClick={() => patch({ preset: id })}>{label}</button>)}</div>
        <button className="secondary-button full-width" onClick={reset}><RotateCcw size={14}/> Restore defaults</button>
      </aside>
      <div className="layout-editor-preview">
        <div className="layout-editor-toolbar"><div><b>LAYOUT PREVIEW</b><small>{profile.preset === "custom" ? "Drag headers to move and the lower-right handles to resize" : "Preview panel order; choose Custom for free positioning"}</small></div><span>{visible.length} PANELS ACTIVE</span></div>
        <div ref={canvasRef} onPointerMove={updatePlacement} onPointerUp={endPlacementEdit} onPointerCancel={endPlacementEdit} className={"layout-canvas preset-" + profile.preset}>
          {visible.map(tile => {
            const Icon = icons[tile];
            const placement = placementFor(profile, tile);
            const customStyle = profile.preset === "custom" ? {
              left: placement.x + "%", top: placement.y + "%",
              width: placement.width + "%", height: placement.height + "%",
            } : undefined;
            return <div key={tile} draggable={profile.preset !== "custom"} onDragStart={() => setDragging(tile)} onDragOver={event => event.preventDefault()} onDrop={() => move(tile)} onDragEnd={() => setDragging(null)} style={customStyle} className={"layout-tile tile-" + tile + (profile.preset === "custom" ? " custom-position" : "") + (dragging === tile ? " dragging" : "")}>
              <div className="layout-tile-head" onPointerDown={profile.preset === "custom" ? event => beginPlacementEdit(event, tile, "move") : undefined}>
                <span><Icon size={14}/>{labels[tile]}</span><small>{profile.preset === "custom" ? "DRAG TO MOVE" : "DRAG TO REORDER"}</small>
              </div>
              <div className="layout-tile-content">{tile === "game" ? <><MonitorPlay size={38}/><b>Gameplay source</b><small>Game or screen capture appears here</small></> : tile === "camera" ? <><Camera size={30}/><b>Camera source</b><small>Camera preview appears here</small></> : tile === "chat" ? <><MessageSquare size={24}/><b>Chat layout preview</b><small>Editor preview; live messages render in the outgoing program</small></> : <><Users size={26}/><b>Guest layout preview</b><small>Real subscribed participant video uses this panel's saved size and position</small></>}</div>
              {profile.preset === "custom" && <button type="button" className="layout-resize-handle" aria-label={"Resize " + labels[tile]} onPointerDown={event => beginPlacementEdit(event, tile, "resize")} />}
            </div>;
          })}
        </div>
        <p className="layout-editor-note">Custom positions and sizes are saved with the selected profile and feed the outgoing game, camera and permitted guest-video compositor. Chat's editor tile is a layout preview; its outgoing program panel renders the actual moderated Realtime messages.</p>
      </div>
    </div>
  </section>;
}
