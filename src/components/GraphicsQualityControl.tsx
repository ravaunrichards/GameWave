import { useState } from "react";
import { Gauge, ChevronDown, Check, RotateCcw } from "lucide-react";
import { useGraphicsQuality, type GraphicsQualityMode } from "../lib/graphics-quality";

const OPTIONS: Array<{ value: GraphicsQualityMode; title: string; detail: string }> = [
  { value: "auto", title: "Auto", detail: "Adapts to device capability and measured frame rate." },
  { value: "low", title: "Low", detail: "Lowest rendering load and reduced visual effects." },
  { value: "balanced", title: "Balanced", detail: "Balances visual detail, resolution and smooth play." },
  { value: "high", title: "High", detail: "Higher render resolution and full scenery detail." }
];

export default function GraphicsQualityControl() {
  const { mode, profile, fps, setMode, reset } = useGraphicsQuality();
  const [open, setOpen] = useState(false);

  return <div className="graphics-quality-control">
    <button
      type="button"
      className={"game-launch-control graphics-quality-trigger" + (open ? " active" : "")}
      aria-label={"Graphics quality settings. Current: " + (mode === "auto" ? "Auto, " + profile.label : profile.label)}
      aria-expanded={open}
      onClick={() => setOpen(value => !value)}
    >
      <Gauge size={16}/><span>{mode === "auto" ? "Auto · " + profile.label : profile.label}</span><ChevronDown size={14}/>
    </button>
    {open && <section className="graphics-quality-menu" role="dialog" aria-label="Graphics quality settings">
      <div className="graphics-quality-menu-head">
        <div><b>Graphics quality</b><small>{mode === "auto" ? "Adaptive mode" : "Manual mode"}</small></div>
        <button type="button" className="graphics-quality-reset" onClick={reset} aria-label="Reset to automatic"><RotateCcw size={14}/></button>
      </div>
      <div className="graphics-quality-options" role="group" aria-label="Choose graphics quality">
        {OPTIONS.map(option => <button
          key={option.value}
          type="button"
          className={mode === option.value ? "selected" : ""}
          aria-pressed={mode === option.value}
          onClick={() => { setMode(option.value); }}
        >
          <span><b>{option.title}</b><small>{option.detail}</small></span>
          {mode === option.value && <Check size={16}/>}
        </button>)}
      </div>
      <div className="graphics-quality-current">
        <span>Active profile <b>{profile.label}</b></span>
        <span>Frame rate <b>{fps === null ? "Measuring…" : fps + " FPS"}</b></span>
      </div>
      <p>{profile.reason} Changes only adjust graphics workload; gameplay speed, physics, controller input and saved progress are not changed.</p>
    </section>}
  </div>;
}
