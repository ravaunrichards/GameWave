import { useEffect, useState } from "react";
import { RotateCcw, Save, Gamepad2 } from "lucide-react";
import type { ControllerProfile } from "../lib/controller-profile";

type MappingTarget = "leftKey" | "rightKey";

export default function ControllerSettings({ profile, update, reset, connectedCount }: {
  profile: ControllerProfile;
  update: (patch: Partial<ControllerProfile>) => void;
  reset: () => void;
  connectedCount: number;
}) {
  const [listening, setListening] = useState<MappingTarget | null>(null);
  const [mappingError, setMappingError] = useState("");
  useEffect(() => {
    if (!listening) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setListening(null); return; }
      if (event.key.length === 1 || event.key.startsWith("Arrow")) {
        event.preventDefault();
        const otherKey = listening === "leftKey" ? profile.rightKey : profile.leftKey;
        if (event.key.toLowerCase() === otherKey.toLowerCase()) {
          setMappingError("Left and right controls must use different keys.");
          return;
        }
        setMappingError("");
        update({ [listening]: event.key } as Partial<ControllerProfile>);
        setListening(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listening, profile.leftKey, profile.rightKey, update]);

  return <div className="controller-settings">
    <div className="controller-settings-head"><div><h4>INPUT MAPPING</h4><p>Changes are saved locally on this device.</p></div><span className="controller-count"><Gamepad2 size={14}/>{connectedCount} detected</span></div>
    {mappingError && <p className="mapping-error" role="alert">{mappingError}</p>}
    <div className="mapping-row"><div><b>Move left</b><small>Keyboard binding</small></div><button className="mapping-key" onClick={() => setListening("leftKey")}>{listening === "leftKey" ? "Press a key…" : profile.leftKey}</button></div>
    <div className="mapping-row"><div><b>Move right</b><small>Keyboard binding</small></div><button className="mapping-key" onClick={() => setListening("rightKey")}>{listening === "rightKey" ? "Press a key…" : profile.rightKey}</button></div>
    <div className="mapping-row"><div><b>Gamepad horizontal axis</b><small>Most controllers use axis 0</small></div><select value={profile.axisIndex} onChange={event => update({ axisIndex: Number(event.target.value) })}>{Array.from({length:8},(_,index)=><option key={index} value={index}>Axis {index}</option>)}</select></div>
    <div className="mapping-row"><div><b>Stick deadzone</b><small>Ignore small accidental movement</small></div><select value={profile.axisDeadzone} onChange={event => update({ axisDeadzone: Number(event.target.value) })}><option value={0.1}>10%</option><option value={0.15}>15%</option><option value={0.2}>20%</option><option value={0.25}>25%</option><option value={0.3}>30%</option></select></div>
    <label className="mapping-toggle"><span><b>Invert horizontal axis</b><small>Swap left and right stick direction</small></span><input type="checkbox" checked={profile.invertHorizontal} onChange={event => update({ invertHorizontal: event.target.checked })}/></label>
    <label className="mapping-toggle"><span><b>Controller vibration preference</b><small>Preference only; game runtimes must support haptics</small></span><input type="checkbox" checked={profile.vibrationEnabled} onChange={event => update({ vibrationEnabled: event.target.checked })}/></label>
    <div className="controller-actions"><button className="secondary-button" onClick={reset}><RotateCcw size={14}/> Reset defaults</button><span><Save size={13}/> Auto-saved</span></div>
  </div>;
}
