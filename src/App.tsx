import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Activity, Gamepad2, MonitorUp, Radio, Settings2, ShieldCheck, Users, Video, Mic, Play, Square, Wifi, ChevronRight, ChevronDown, Gift } from "lucide-react";
import GameCoverArtwork from "./components/GameCoverArtwork";
import { useGamepads } from "./hooks/useGamepads";
import { readCapabilities } from "./lib/capabilities";
import { startCameraCapture, startMicrophoneCapture, startScreenCapture, type CaptureSession } from "./lib/capture";
import NeonDrift from "./games/NeonDrift";
import NeonDrift3D from "./games/NeonDrift3D";
import OrbitBreaker from "./games/OrbitBreaker";
import NightshiftRacing3D from "./games/NightshiftRacing3D";
import ControllerSettings from "./components/ControllerSettings";
import { useControllerProfile } from "./hooks/useControllerProfile";
import { useCloudGameWavePreferences } from "./hooks/useCloudGameWavePreferences";
import { layoutProfileEvent, publishLayoutProfile, readActiveLayoutProfile } from "./lib/layout-profile";
import type { LayoutProfile } from "./lib/layout-profile";
import MultiplayerHub from "./components/MultiplayerHub";
import BroadcastRecorder from "./components/BroadcastRecorder";
import BroadcastProgramStage from "./components/BroadcastProgramStage";
import BroadcastSessionControl from "./components/BroadcastSessionControl";
import LiveKitBroadcastRoom from "./components/LiveKitBroadcastRoom";
import LayoutStudio from "./components/LayoutStudio";
import GameLaunchStage from "./components/GameLaunchStage";
import FloatingGameControls from "./components/FloatingGameControls";
import GameWaveChatPanel, { type GameWaveProgramChatMessage } from "./components/GameWaveChatPanel";
import GameWaveRoomGifts from "./components/GameWaveRoomGifts";
import type { GameWaveGiftEvent } from "./components/GameWaveRoomGifts";
import { useGameWaveAuth } from "./hooks/useGameWaveAuth";
import { useTikoraProfileBridge } from "./hooks/useTikoraProfileBridge";
import { useTikoraNativeGameWaveCapture } from "./hooks/useTikoraNativeGameWaveCapture";
import type { RemoteParticipantMedia } from "./lib/remote-media";

type Tab = "overview" | "library" | "multiplayer" | "broadcast" | "layouts" | "settings";
type LayoutMode = "immersive" | "pip" | "broadcast" | "multiplayer" | "custom";

type GameCatalogEntry = {
  id: string; name: string; genre: string; mode: string; color: string; description: string;
  sourceGameId?: string; launchType?: "legacy" | "plus" | "expanded";
};

const games: GameCatalogEntry[] = [
  { id: "neon-drift", name: "Neon Drift", genre: "Arcade racer", mode: "Solo / Local", color: "violet", description: "Drift through a neon city circuit, chain clean corners and chase your best lap." },
  { id: "orbit-breaker", name: "Orbit Breaker", genre: "Arcade action", mode: "Solo", color: "blue", description: "Clear the field, chain your hits, and beat your best score." },
];

const migratedGames: GameCatalogEntry[] = [
  { id: "migrated-memory", sourceGameId: "memory", launchType: "legacy", name: "Memory Match", genre: "Puzzle", mode: "Solo", color: "violet", description: "Match pairs, sharpen recall and clear the board." },
  { id: "migrated-mines", sourceGameId: "mines", launchType: "legacy", name: "Mines", genre: "Logic puzzle", mode: "Solo", color: "blue", description: "Reveal safe squares and flag hidden mines." },
  { id: "migrated-merge", sourceGameId: "merge", launchType: "legacy", name: "Number Merge", genre: "Number puzzle", mode: "Solo", color: "violet", description: "Slide matching tiles together and build toward 2048." },
  { id: "migrated-snake", sourceGameId: "snake", launchType: "legacy", name: "Snake", genre: "Arcade", mode: "Solo", color: "blue", description: "Collect food, grow longer and avoid collisions." },
  { id: "migrated-simon", sourceGameId: "simon", launchType: "legacy", name: "Simon Says", genre: "Memory arcade", mode: "Solo", color: "violet", description: "Repeat increasingly challenging light and sound sequences." },
  { id: "migrated-math", sourceGameId: "math", launchType: "legacy", name: "Math Challenge", genre: "Brain game", mode: "Solo", color: "blue", description: "Solve timed arithmetic challenges." },
  { id: "migrated-scramble", sourceGameId: "scramble", launchType: "legacy", name: "Word Scramble", genre: "Word puzzle", mode: "Solo", color: "violet", description: "Unscramble letters to uncover the hidden word." },
  { id: "migrated-capitals", sourceGameId: "capitals", launchType: "legacy", name: "Capital Cities", genre: "Trivia", mode: "Solo", color: "blue", description: "Test your knowledge of countries and capital cities." },
  { id: "migrated-typing", sourceGameId: "typing", launchType: "legacy", name: "Typing Test", genre: "Skill challenge", mode: "Solo", color: "violet", description: "Build speed and accuracy with timed typing rounds." },
  { id: "migrated-runner", sourceGameId: "runner", launchType: "plus", name: "Lane Runner", genre: "Action", mode: "Solo", color: "blue", description: "Dodge falling obstacles and survive as the pace increases." },
  { id: "migrated-catch", sourceGameId: "catch", launchType: "plus", name: "Star Catch", genre: "Action", mode: "Solo", color: "violet", description: "Catch stars and avoid bombs in a fast arcade challenge." },
  { id: "migrated-pursuit", sourceGameId: "pursuit", launchType: "expanded", name: "Street Pursuit", genre: "Racing", mode: "Solo", color: "blue", description: "Race through traffic, collect boosts and escape pursuit." },
  { id: "migrated-nightshift", sourceGameId: "nightshift", launchType: "expanded", name: "Nightshift Racing", genre: "Racing", mode: "Solo", color: "violet", description: "Overtake rivals on a night circuit before time expires." },
  { id: "migrated-moto", sourceGameId: "moto", launchType: "expanded", name: "Velocity Moto", genre: "Motorcycle racing", mode: "Solo", color: "blue", description: "Weave through traffic and use nitro boosts." },
  { id: "migrated-garden", sourceGameId: "garden", launchType: "expanded", name: "Garden Guardians", genre: "Strategy", mode: "Solo", color: "violet", description: "Build a defence and stop incoming waves." },
  { id: "migrated-forge", sourceGameId: "forge", launchType: "expanded", name: "Battle Forge", genre: "Fighting", mode: "Solo vs AI", color: "blue", description: "Fight an adaptive opponent with strikes, blocks and combos." },
  { id: "migrated-strikers", sourceGameId: "strikers", launchType: "expanded", name: "World Strikers", genre: "Sports", mode: "Solo vs CPU", color: "violet", description: "Play top-down football against a tactical CPU team." },
  { id: "migrated-skybound", sourceGameId: "skybound", launchType: "expanded", name: "Skybound Adventure", genre: "Platformer", mode: "Solo", color: "blue", description: "Jump across floating worlds and complete each level." },
  { id: "migrated-void", sourceGameId: "void", launchType: "expanded", name: "Void Frontier", genre: "Sci-fi shooter", mode: "Solo", color: "violet", description: "Survive escalating waves in a sci-fi arena." },
  { id: "migrated-chess", sourceGameId: "chess", launchType: "expanded", name: "Grandmaster Canvas", genre: "Board game", mode: "Solo vs AI", color: "blue", description: "Play chess with full rules and an evaluating AI." },
  { id: "migrated-cards", sourceGameId: "cards", launchType: "expanded", name: "Card Arena", genre: "Card strategy", mode: "Solo vs AI", color: "violet", description: "Challenge an adaptive AI in a strategic card duel." }
];

export default function App({ embedded = false }: { embedded?: boolean } = {}) {
  const tikoraProfile = useTikoraProfileBridge(embedded);
  const nativeCapture = useTikoraNativeGameWaveCapture(embedded);
  const { session: standaloneSession, loading: standaloneAuthLoading, configured: standaloneAuthConfigured, signInWithPassword, signOut } = useGameWaveAuth(!embedded);
  const standaloneMetadata = standaloneSession?.user.user_metadata ?? {};
  const standaloneProfile = standaloneSession ? {
    userId: standaloneSession.user.id,
    displayName: String(standaloneMetadata.display_name ?? standaloneMetadata.full_name ?? standaloneMetadata.name ?? standaloneSession.user.email?.split("@")[0] ?? "GameWave player"),
    username: String(standaloneMetadata.username ?? standaloneMetadata.preferred_username ?? ""),
    avatarUrl: typeof standaloneMetadata.avatar_url === "string" ? standaloneMetadata.avatar_url : typeof standaloneMetadata.picture === "string" ? standaloneMetadata.picture : null,
    coverUrl: null,
  } : null;
  // Both standalone and embedded GameWave use the canonical TIKORA identity.
  // Standalone obtains a session from the same TIKORA Supabase project; embedded
  // mode uses the authenticated parent profile/session bridge.
  const activeProfile = embedded ? tikoraProfile : standaloneProfile;
  const profileName = activeProfile?.displayName || (embedded ? "TIKORA player" : standaloneAuthLoading ? "Loading profile…" : "Guest player");
  const profileUsername = activeProfile?.username ? "@" + activeProfile.username : "";
  const profileInitials = profileName.trim().split(/\s+/).slice(0, 2).map(part => part[0] ?? "").join("").toUpperCase() || "GW";
  const [tab, setTab] = useState<Tab>("overview");
  const [expandedNavGroup, setExpandedNavGroup] = useState("discover-play");
  const [layout, setLayout] = useState<LayoutMode>("immersive");
  const [selectedGame, setSelectedGame] = useState(games[0].id);
  const [nightshiftClassic, setNightshiftClassic] = useState(false);
  const [neonClassic, setNeonClassic] = useState(false);
  const [playing, setPlaying] = useState(false);

  // Tell the authenticated TIKORA host when an individual game takes over the
  // embedded workspace. The host validates both this iframe's origin and source.
  useEffect(() => {
    if (!embedded || window.parent === window) return;
    let parentOrigin = "";
    try {
      parentOrigin = document.referrer ? new URL(document.referrer).origin : "";
    } catch {
      parentOrigin = "";
    }
    if (!parentOrigin || parentOrigin === "null") return;
    window.parent.postMessage({
      type: "GAMEWAVE_GAMEPLAY_STATE_V1",
      version: 1,
      active: tab === "library" && playing,
    }, parentOrigin);
  }, [embedded, tab, playing]);
  const [launchInstance, setLaunchInstance] = useState(0);
  const [multiplayerSessionId, setMultiplayerSessionId] = useState<string | null>(null);
  const [multiplayerRole, setMultiplayerRole] = useState("member");
  const [multiplayerGameKey, setMultiplayerGameKey] = useState("neon-drift");
  const [broadcastRoomId, setBroadcastRoomId] = useState<string | null>(null);
  const [broadcastRoomIsHost, setBroadcastRoomIsHost] = useState(false);
  const handleMultiplayerSession = useCallback((sessionId: string | null, role: string, gameKey: string) => {
    setMultiplayerSessionId(sessionId);
    setMultiplayerRole(role);
    setMultiplayerGameKey(gameKey);
  }, []);

  const handleBroadcastRoomChange = useCallback((roomId: string | null, isHost: boolean) => {
    setBroadcastRoomId(roomId);
    setBroadcastRoomIsHost(isHost);
  }, []);

  const selectBroadcastLayout = useCallback((mode: LayoutMode) => {
    const current = readActiveLayoutProfile();
    const defaultPlacements: NonNullable<LayoutProfile["placements"]> = {
      game: { x: 0, y: 0, width: 100, height: 100 },
      camera: { x: 74, y: 4, width: 23, height: 24 },
      chat: { x: 75, y: 32, width: 22, height: 45 },
      players: { x: 3, y: 68, width: 40, height: 27 },
    };
    const hiddenByMode: Record<Exclude<LayoutMode, "custom">, LayoutProfile["hidden"]> = {
      immersive: ["camera", "chat", "players"],
      pip: ["chat", "players"],
      broadcast: ["chat"],
      multiplayer: [],
    };
    const next: LayoutProfile = {
      ...current,
      name: mode === "custom" && current.preset === "custom" ? current.name :
        mode === "pip" ? "Picture-in-picture" : mode[0].toUpperCase() + mode.slice(1),
      preset: mode,
      tiles: ["game", "camera", "chat", "players"],
      hidden: mode === "custom"
        ? current.preset === "custom" ? current.hidden : ["chat"]
        : hiddenByMode[mode],
      placements: mode === "custom" ? current.placements ?? defaultPlacements : current.placements,
    };
    setLayout(mode);
    publishLayoutProfile(next);
  }, []);

  useEffect(() => {
    const syncSelectedLayout = (event: Event) => {
      const next = (event as CustomEvent<LayoutProfile>).detail;
      if (next && ["immersive", "pip", "broadcast", "multiplayer", "custom"].includes(next.preset)) {
        setLayout(next.preset as LayoutMode);
      }
    };
    window.addEventListener(layoutProfileEvent, syncSelectedLayout);
    const activePreset = readActiveLayoutProfile().preset;
    if (["immersive", "pip", "broadcast", "multiplayer", "custom"].includes(activePreset)) {
      setLayout(activePreset as LayoutMode);
    }
    return () => window.removeEventListener(layoutProfileEvent, syncSelectedLayout);
  }, []);
  const [screen, setScreen] = useState<CaptureSession | null>(null);
  const [cameraCapture, setCameraCapture] = useState<CaptureSession | null>(null);
  const [microphoneCapture, setMicrophoneCapture] = useState<CaptureSession | null>(null);
  const avStream = useMemo(() => new MediaStream([
    ...(cameraCapture?.stream.getTracks() ?? []),
    ...(microphoneCapture?.stream.getTracks() ?? [])
  ].filter(track => track.readyState === "live")), [cameraCapture, microphoneCapture]);
  const [programStream, setProgramStream] = useState<MediaStream | null>(null);
  const [notice, setNotice] = useState("");
  const [broadcastConnected, setBroadcastConnected] = useState(false);
  const [showGuestCameras, setShowGuestCameras] = useState(true);
  const [showLiveChat, setShowLiveChat] = useState(false);
  const [programChatMessages, setProgramChatMessages] = useState<GameWaveProgramChatMessage[]>([]);
  const handleProgramChatMessages = useCallback((messages: GameWaveProgramChatMessage[]) => {
    setProgramChatMessages(messages.slice(-40));
  }, []);
  useEffect(() => { setProgramChatMessages([]); }, [broadcastRoomId]);
  const [showGifts, setShowGifts] = useState(false);
  const [programGiftEvent, setProgramGiftEvent] = useState<GameWaveGiftEvent | null>(null);
  const handleProgramGiftEvent = useCallback((event: GameWaveGiftEvent) => setProgramGiftEvent(event), []);
  useEffect(() => {
    if (!programGiftEvent) return;
    const timeout = window.setTimeout(() => setProgramGiftEvent(null), 6200);
    return () => window.clearTimeout(timeout);
  }, [programGiftEvent]);
  const [remoteMedia, setRemoteMedia] = useState<RemoteParticipantMedia[]>([]);
  const [broadcastCommand, setBroadcastCommand] = useState<"connect" | "disconnect" | null>(null);
  const [broadcastCommandId, setBroadcastCommandId] = useState(0);
  const issueBroadcastCommand = useCallback((command: "connect" | "disconnect") => {
    setBroadcastCommand(command);
    setBroadcastCommandId(value => value + 1);
  }, []);
  const handleBroadcastConnectedChange = useCallback((connected: boolean) => {
    setBroadcastConnected(connected);
  }, []);
  const handleRemoteMediaChange = useCallback((participants: RemoteParticipantMedia[]) => {
    setRemoteMedia(participants);
  }, []);
  const handleNativeCaptureStart = useCallback(() => {
    if (!broadcastRoomId) {
      setNotice("Join a GameWave multiplayer room before sharing your Android screen.");
      return;
    }
    void nativeCapture.start(broadcastRoomId).catch(error => {
      setNotice(error instanceof Error ? error.message : "Android gameplay capture could not start.");
    });
  }, [broadcastRoomId, nativeCapture.start]);
  const handleNativeCaptureStop = useCallback(() => {
    if (!broadcastRoomId) return;
    void nativeCapture.stop(broadcastRoomId).catch(error => {
      setNotice(error instanceof Error ? error.message : "Android gameplay capture could not stop.");
    });
  }, [broadcastRoomId, nativeCapture.stop]);
  const previousNativeRoomRef = useRef<string | null>(null);
  useEffect(() => {
    const previousRoomId = previousNativeRoomRef.current;
    if (nativeCapture.active && previousRoomId && previousRoomId !== broadcastRoomId) {
      void nativeCapture.stop(previousRoomId).catch(error => {
        setNotice(error instanceof Error ? error.message : "Android capture could not stop after leaving its room.");
      });
    }
    previousNativeRoomRef.current = broadcastRoomId;
  }, [broadcastRoomId, nativeCapture.active, nativeCapture.stop]);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const previewRef = useRef<HTMLVideoElement>(null);
  const gamepads = useGamepads();
  const controller = useControllerProfile();
  const cloudPreferences = useCloudGameWavePreferences(activeProfile?.userId ?? null);
  const [cloudPreferencesRestoredUser, setCloudPreferencesRestoredUser] = useState<string | null>(null);
  useEffect(() => {
    const userId = activeProfile?.userId;
    if (!userId || !cloudPreferences.loaded || !cloudPreferences.snapshot || cloudPreferencesRestoredUser === userId) return;
    controller.update(cloudPreferences.snapshot.controller);
    publishLayoutProfile(cloudPreferences.snapshot.layout);
    setCloudPreferencesRestoredUser(userId);
  }, [activeProfile?.userId, cloudPreferences.loaded, cloudPreferences.snapshot, cloudPreferencesRestoredUser, controller.update]);
  useEffect(() => {
    const userId = activeProfile?.userId;
    if (!userId || cloudPreferencesRestoredUser !== userId || !cloudPreferences.loaded) return;
    void cloudPreferences.save({ controller: controller.profile });
  }, [activeProfile?.userId, cloudPreferencesRestoredUser, cloudPreferences.loaded, controller.profile, cloudPreferences.save]);
  useEffect(() => {
    const userId = activeProfile?.userId;
    if (!userId || cloudPreferencesRestoredUser !== userId || !cloudPreferences.loaded) return;
    const onLayoutChange = (event: Event) => {
      const profile = (event as CustomEvent<LayoutProfile>).detail;
      void cloudPreferences.save({ layout: profile });
    };
    window.addEventListener(layoutProfileEvent, onLayoutChange);
    return () => window.removeEventListener(layoutProfileEvent, onLayoutChange);
  }, [activeProfile?.userId, cloudPreferencesRestoredUser, cloudPreferences.loaded, cloudPreferences.save]);

  const capabilities = useMemo(() => readCapabilities(), []);
  const game = [...games, ...migratedGames].find(item => item.id === selectedGame) ?? games[0];

  // Legacy engines run in a dedicated same-origin player iframe. Their old
  // "Quit / Back to games" actions must exit this player, never render a second
  // Game Centre catalogue inside the iframe.
  useEffect(() => {
    if (tab !== "library" || !playing || !game.sourceGameId) return;
    const onLegacyExit = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const playerFrame = document.querySelector<HTMLIFrameElement>(".game-launch-stage iframe");
      if (event.source !== playerFrame?.contentWindow) return;
      const message = event.data as Record<string, unknown> | null;
      if (!message || message.type !== "GAMEWAVE_LEGACY_EXIT_V1" ||
          message.version !== 1 || message.game !== game.sourceGameId) return;
      setPlaying(false);
    };
    window.addEventListener("message", onLegacyExit);
    return () => window.removeEventListener("message", onLegacyExit);
  }, [tab, playing, game.sourceGameId]);

  useEffect(() => {
    if (previewRef.current && screen) previewRef.current.srcObject = screen.stream;
    return () => { if (previewRef.current) previewRef.current.srcObject = null; };
  }, [screen]);

  useEffect(() => () => { screen?.stop(); }, [screen]);
  useEffect(() => () => { cameraCapture?.stop(); }, [cameraCapture]);
  useEffect(() => () => { microphoneCapture?.stop(); }, [microphoneCapture]);

  async function beginScreen() {
    try { setNotice(""); const session = await startScreenCapture(); setScreen(old => { old?.stop(); return session; }); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Unable to start screen capture."); }
  }
  async function beginCamera() {
    try {
      setNotice("");
      const session = await startCameraCapture();
      setCameraCapture(session);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to access the camera.");
    }
  }
  async function beginMicrophone() {
    try {
      setNotice("");
      const session = await startMicrophoneCapture();
      setMicrophoneCapture(session);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to access the microphone.");
    }
  }
  function stopAV() {
    setCameraCapture(null);
    setMicrophoneCapture(null);
  }

  const nav: { id: Tab; label: string; icon: typeof Activity }[] = [
    { id: "overview", label: "Command center", icon: Activity },
    { id: "library", label: "Game library", icon: Gamepad2 },
    { id: "multiplayer", label: "Multiplayer", icon: Users },
    { id: "broadcast", label: "Broadcast studio", icon: Radio },
    { id: "layouts", label: "Layout editor", icon: MonitorUp },
    { id: "settings", label: "Preferences", icon: Settings2 }
  ];
  const navGroups: { id: string; label: string; items: typeof nav }[] = [
    { id: "discover-play", label: "Discover & play", items: nav.filter(item => item.id === "overview" || item.id === "library") },
    { id: "community", label: "Community", items: nav.filter(item => item.id === "multiplayer") },
    { id: "creator-studio", label: "Creator studio", items: nav.filter(item => item.id === "broadcast" || item.id === "layouts") },
    { id: "system", label: "System", items: nav.filter(item => item.id === "settings") }
  ];
  useEffect(() => {
    const activeGroup = navGroups.find(group => group.items.some(item => item.id === tab));
    if (activeGroup) setExpandedNavGroup(activeGroup.id);
  }, [tab]);

  return <div className={"app-shell" + (embedded ? " embedded-app" : "") + (tab === "library" && playing ? " game-active" : "")}>
    <aside className="sidebar">
      <div className="brand"><img className="tikora-symbol" src="/tikora-symbol.png" alt="TIKORA logo" /><div><b>GAMEWAVE</b><small>PLAY • CONNECT • BROADCAST</small></div></div>
      <div className="workspace-label">{embedded ? "TIKORA GAMEWAVE" : "WORKSPACE"}</div>
      <nav className="gamewave-navigation" aria-label="GameWave navigation">{navGroups.map(group => <div className="nav-group" key={group.id}><button type="button" className={"nav-group-toggle" + (expandedNavGroup === group.id ? " expanded" : "")} onClick={() => setExpandedNavGroup(current => current === group.id ? "" : group.id)} aria-expanded={expandedNavGroup === group.id}><span>{group.label}</span><ChevronDown size={14}/></button>{expandedNavGroup === group.id && <div className="nav-group-items">{group.items.map(item => <button key={item.id} className={tab === item.id ? "nav-item active" : "nav-item"} onClick={() => { setTab(item.id); setPlaying(false); setExpandedNavGroup(group.id); }} aria-current={tab === item.id ? "page" : undefined}><item.icon size={18}/><span>{item.label}</span>{tab === item.id && <ChevronRight size={15}/>}</button>)}</div>}</div>)}</nav>
      <div className="sidebar-bottom"><div className="connection"><span className="pulse-dot"/><span>Local workspace ready</span></div>{activeProfile?.coverUrl && <div className="profile-cover"><img src={activeProfile.coverUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(event) => { event.currentTarget.hidden = true; }}/></div>}<div className="profile">
        <div className="avatar profile-avatar-frame"><span>{profileInitials}</span>{activeProfile?.avatarUrl && <img className="profile-avatar-image" src={activeProfile.avatarUrl} alt={profileName + " profile photo"} referrerPolicy="no-referrer" onError={(event) => { event.currentTarget.hidden = true; }} />}</div>
        <div className="profile-copy"><b>{profileName}</b>{profileUsername && <small>{profileUsername}</small>}<small>{embedded ? (activeProfile ? "TIKORA profile · synced" : "Waiting for TIKORA profile") : standaloneProfile ? "TIKORA account · connected" : standaloneAuthLoading ? "Loading account…" : "Sign in with TIKORA"}</small></div>
        <Settings2 size={17}/>
      </div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><span className="eyebrow">INDEPENDENT GAMING PLATFORM</span><h1>{nav.find(item => item.id === tab)?.label}</h1></div><div className="top-actions"><span className="secure-pill"><ShieldCheck size={15}/> Permission-first</span><button className="icon-button" onClick={() => { setTab("settings"); setPlaying(false); setExpandedNavGroup("system"); }} aria-label="Settings"><Settings2 size={19}/></button></div></header>
      {notice && <div className="notice" role="alert">{notice}<button onClick={() => setNotice("")}>Dismiss</button></div>}
      {tab === "overview" && <section className="page">
        {!embedded && !standaloneSession && !standaloneAuthLoading && <div className="settings-panel gamewave-auth-panel">
          <span className="eyebrow">TIKORA ACCOUNT</span>
          <h3>Sign in with your TIKORA account</h3>
          <p>Standalone GameWave uses the same TIKORA Supabase project and account. Your GameWave activity does not create a separate GameWave identity or database.</p>
          {standaloneAuthConfigured ? <form onSubmit={async event => {
            event.preventDefault();
            setAuthBusy(true);
            const error = await signInWithPassword(authEmail, authPassword);
            setAuthBusy(false);
            setNotice(error ?? "Signed in with your TIKORA account.");
            if (!error) setAuthPassword("");
          }}>
            <label htmlFor="gamewave-tikora-email">Email address</label>
            <input id="gamewave-tikora-email" type="email" autoComplete="username" required value={authEmail} onChange={event => setAuthEmail(event.target.value)} placeholder="Your TIKORA email" />
            <label htmlFor="gamewave-tikora-password">Password</label>
            <input id="gamewave-tikora-password" type="password" autoComplete="current-password" required value={authPassword} onChange={event => setAuthPassword(event.target.value)} placeholder="Your TIKORA password" />
            <button className="primary-button" type="submit" disabled={authBusy}>{authBusy ? "Signing in…" : "Sign in to GameWave with TIKORA"}</button>
          </form> : <p role="alert">The shared TIKORA Supabase URL and publishable key are not configured on this deployment. Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY with the existing TIKORA project values.</p>}
        </div>}
        <div className="hero"><div className="hero-copy"><span className="hero-tag"><span className="pulse-dot"/> YOUR GAME. YOUR STAGE.</span><h2>Every session<br/><em>starts here.</em></h2><p>Launch a game, connect your controller, invite your crew, and prepare gameplay for broadcast — all from one independent workspace.</p><div className="hero-actions"><button className="primary-button" onClick={() => setTab("library")}><Play size={17} fill="currentColor"/> Explore games</button><button className="secondary-button" onClick={() => setTab("broadcast")}><Radio size={17}/> Open broadcast studio</button></div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-console"><Gamepad2 size={112} strokeWidth={1.1}/><span className="console-glow"/></div><div className="floating-chip chip-top"><Wifi size={14}/> STAGE READY</div><div className="floating-chip chip-bottom"><Gamepad2 size={14}/> {gamepads.length} CONTROLLER{gamepads.length === 1 ? "" : "S"}</div></div></div>
        <div className="section-heading"><div><span className="eyebrow">YOUR SETUP</span><h3>Session readiness</h3></div><span className="muted">Browser and device capabilities</span></div>
        <div className="stats-grid"><StatusCard icon={<Gamepad2/>} title="Controllers" value={String(gamepads.length).padStart(2,"0")} detail={gamepads.length ? "Connected and detected" : "Connect a gamepad"} good={gamepads.length > 0}/><StatusCard icon={<MonitorUp/>} title="Screen capture" value={capabilities.screenCapture === "permission-required" ? "Ready" : "N/A"} detail="Permission requested when started" good={capabilities.screenCapture !== "unsupported"}/><StatusCard icon={<Video/>} title="Camera & mic" value={capabilities.camera === "permission-required" ? "Ready" : "N/A"} detail="Local preview only; not streaming" good={capabilities.camera !== "unsupported"}/><StatusCard icon={<ShieldCheck/>} title="Secure context" value={capabilities.secureContext ? "Secure" : "Required"} detail="HTTPS needed for media devices" good={capabilities.secureContext}/></div>
        <div className="section-heading"><div><span className="eyebrow">PICK UP AND PLAY</span><h3>Featured games</h3></div><button className="text-button" onClick={() => setTab("library")}>View library <ChevronRight size={16}/></button></div>
        <div className="game-grid">{games.map(item => <GameCard key={item.id} game={item} onSelect={() => { setSelectedGame(item.id); setNightshiftClassic(false); setNeonClassic(false); setTab("library"); setPlaying(true); setLaunchInstance(value => value + 1); }}/>)}</div>
      </section>}
      {tab === "library" && <section className="page">
        {!playing ? <>
          <div className="section-heading"><div><span className="eyebrow">ALL PLAYABLE GAMES</span><h3>Game library</h3><p className="muted">Every game is listed individually. Tap any game cover to launch it in its own dedicated play screen.</p></div></div>
          <div className="library-scroll-region" role="region" aria-label="All games in the Game Library" tabIndex={0}><div className="game-grid library-grid">{[...games, ...migratedGames].map(item => <GameCard key={item.id} game={item} onSelect={() => { setSelectedGame(item.id); setNightshiftClassic(false); setNeonClassic(false); setPlaying(true); setLaunchInstance(value => value + 1); }} selected={selectedGame === item.id}/>)}</div></div>
        </> : <GameLaunchStage title={game.name} subtitle={game.genre + " · " + game.mode} onExit={() => setPlaying(false)} onRestart={() => setLaunchInstance(value => value + 1)} showGraphicsQuality={!game.sourceGameId || (selectedGame === "migrated-nightshift" && !nightshiftClassic)} key={launchInstance}>
          {game.sourceGameId
            ? selectedGame === "migrated-nightshift" && !nightshiftClassic
              ? <NightshiftRacing3D onUseClassic={() => setNightshiftClassic(true)}/>
              : selectedGame === "migrated-nightshift"
                ? <div className="nightshift-classic-shell">
                    <button type="button" className="nightshift-classic-switch" onClick={() => setNightshiftClassic(false)}>Switch to 3D edition</button>
                    <iframe title={game.name + " classic 2D edition"} src={"/legacy/play.html?game=" + encodeURIComponent(game.sourceGameId)} allow="autoplay; gamepad; fullscreen" loading="eager"/>
                  </div>
                : <iframe title={game.name} src={"/legacy/play.html?game=" + encodeURIComponent(game.sourceGameId)} allow="autoplay; gamepad; fullscreen" loading="eager"/>
            : selectedGame === "neon-drift"
              ? multiplayerGameKey === "neon-drift" && multiplayerSessionId
                ? <NeonDrift onExit={() => setPlaying(false)} profile={controller.profile} multiplayerSessionId={multiplayerSessionId} multiplayerRole={multiplayerRole}/>
                : neonClassic
                  ? <NeonDrift onExit={() => setPlaying(false)} profile={controller.profile}/>
                  : <NeonDrift3D onExit={() => setPlaying(false)} profile={controller.profile} onUseClassic={() => setNeonClassic(true)}/>
              : <OrbitBreaker onExit={() => setPlaying(false)} profile={controller.profile} multiplayerSessionId={multiplayerGameKey === "orbit-breaker" ? multiplayerSessionId : null} multiplayerRole={multiplayerRole}/>} 
        </GameLaunchStage>}
      </section>}
      {tab === "multiplayer" && <MultiplayerHub onSessionChange={handleMultiplayerSession} onBroadcastRoomChange={handleBroadcastRoomChange}/>}
      {tab === "broadcast" && <section className="page"><div className="section-heading"><div><span className="eyebrow">CREATOR CONTROL ROOM</span><h3>Broadcast studio</h3><p className="muted">Manage your local capture sources. Media only enters the live broadcast after the host explicitly connects the authorized LiveKit session.</p></div><div className="broadcast-studio-actions"><button type="button" className="small-button" onClick={() => setShowGifts(true)} disabled={!broadcastRoomId || !activeProfile?.userId}><Gift size={14}/> Room gifts</button><span className="status-live"><span className="pulse-dot"/> LOCAL STUDIO</span></div></div><div className="studio-grid"><div className="preview-panel"><div className="preview-head"><b>STAGE PREVIEW</b><span>{screen ? "SCREEN CAPTURE ACTIVE" : "AWAITING SOURCE"}</span></div><div className="preview-stage">{screen ? <video ref={previewRef} autoPlay muted playsInline/> : <div className="empty-preview"><MonitorUp size={42}/><b>Your stage, your rules.</b><span>Start a screen capture to preview your gameplay here.</span></div>}</div><div className="preview-foot"><span><span className={screen ? "pulse-dot" : "idle-dot"}/>{screen ? "Capture active locally" : "No active source"}</span><button className="small-button" onClick={() => { screen?.stop(); setScreen(null); }}>Stop capture</button></div></div><div className="source-panel"><h4>MEDIA SOURCES</h4><button className="source-row" onClick={beginScreen}><span className="source-icon"><MonitorUp/></span><span><b>Share screen</b><small>Choose a screen, window, or tab; enable audio if offered</small></span>{screen ? <span className="active-label">ACTIVE</span> : <ChevronRight/>}</button><button className="source-row" onClick={beginCamera}><span className="source-icon"><Video/></span><span><b>Camera</b><small>{cameraCapture ? "Camera active" : "Request camera permission only"}</small></span>{cameraCapture ? <span className="active-label">ACTIVE</span> : <ChevronRight/>}</button><button className="source-row" onClick={beginMicrophone}><span className="source-icon"><Mic/></span><span><b>Microphone</b><small>{microphoneCapture ? "Microphone active" : "Request microphone permission only"}</small></span>{microphoneCapture ? <span className="active-label">ACTIVE</span> : <ChevronRight/>}</button><div className="source-note"><ShieldCheck size={17}/><span>Browser or Android capture requires explicit device consent. Starting a source alone does not start the broadcast; the host must explicitly go live.</span></div>{avStream.getTracks().some(track => track.readyState === "live") && <button className="secondary-button full-width" onClick={stopAV}><Square size={15}/> Stop camera & microphone</button>}</div></div><BroadcastSessionControl roomId={broadcastRoomId} isHost={broadcastRoomIsHost}/><div className="section-heading"><div><span className="eyebrow">STAGE COMPOSITION</span><h3>Choose a layout</h3></div></div><div className="layout-grid">{(["immersive","pip","broadcast","multiplayer","custom"] as LayoutMode[]).map(mode => <button key={mode} className={layout === mode ? "layout-card selected" : "layout-card"} onClick={() => selectBroadcastLayout(mode)}><div className={"layout-preview " + mode}><i/><i/><i/></div><b>{mode === "pip" ? "Picture in picture" : mode[0].toUpperCase()+mode.slice(1)}</b><small>{mode === "immersive" ? "Gameplay first" : mode === "pip" ? "Gameplay with camera overlay" : mode === "broadcast" ? "Creator-focused stage" : mode === "multiplayer" ? "Multi-player composition" : "Arrange your own stage"}</small></button>)}</div></section>}
      {tab === "layouts" && <LayoutStudio/>}
      {tab === "settings" && <section className="page"><div className="section-heading"><div><span className="eyebrow">YOUR EXPERIENCE</span><h3>Preferences & devices</h3></div></div><div className="settings-panel"><h4>Connected controllers</h4>{gamepads.length ? gamepads.map(pad => <div className="device-row" key={pad.index}><Gamepad2/><div><b>{pad.id}</b><small>Index {pad.index} · {pad.mapping} mapping · {pad.buttonsPressed} buttons pressed</small></div><span className="active-label">CONNECTED</span></div>) : <p className="muted">No controller detected. Connect a USB or Bluetooth gamepad and press any button. Browser support varies by device.</p>}<div className="divider"/><ControllerSettings profile={controller.profile} update={controller.update} reset={controller.reset} gamepads={gamepads}/><div className="device-row"><ShieldCheck/><div><b>Cross-device preferences</b><small>{cloudPreferences.status}</small></div><span className={cloudPreferencesRestoredUser === activeProfile?.userId && activeProfile?.userId ? "active-label" : "muted"}>{cloudPreferencesRestoredUser === activeProfile?.userId && activeProfile?.userId ? "SYNCED" : "LOCAL"}</span></div>{!embedded && standaloneSession && <><div className="divider"/><div className="device-row"><ShieldCheck/><div><b>TIKORA account connected</b><small>{standaloneSession.user.email ?? standaloneSession.user.id}</small></div><button className="secondary-button" onClick={async () => { const error = await signOut(); setNotice(error ?? "Signed out of your TIKORA account."); }}>Sign out</button></div></>}<div className="divider"/><h4>Platform capabilities</h4>{Object.entries(capabilities).map(([key,value]) => <div className="capability-row" key={key}><span>{key.replace(/([A-Z])/g," $1")}</span><span className={value === true || value === "available" ? "active-label" : "muted"}>{String(value)}</span></div>)}</div></section>}
      {broadcastRoomId && activeProfile?.userId && <div
         className={tab === "broadcast" ? "gamewave-chat-inline" : tab === "library" && playing && showLiveChat ? "gamewave-chat-overlay" : "gamewave-chat-hidden"}
         aria-hidden={tab !== "broadcast" && !(tab === "library" && playing && showLiveChat)}
       >
         <GameWaveChatPanel
           roomId={broadcastRoomId}
           userId={activeProfile.userId}
           isHost={broadcastRoomIsHost}
           compact={tab !== "broadcast"}
           onMessagesChange={handleProgramChatMessages}
         />
       </div>}
       {broadcastRoomId && activeProfile?.userId && <GameWaveRoomGifts roomId={broadcastRoomId} userId={activeProfile.userId} visible={showGifts} onClose={() => setShowGifts(false)} onBroadcastEvent={handleProgramGiftEvent}/>}
       <div className={(tab === "broadcast" ? "broadcast-runtime broadcast-runtime-active" : "broadcast-runtime broadcast-runtime-parked") + (!showGuestCameras ? " broadcast-runtime-guests-hidden" : "")} aria-hidden={tab !== "broadcast" && (!broadcastConnected || !showGuestCameras)}>
        <BroadcastProgramStage screen={screen?.stream ?? null} av={avStream} remoteMedia={remoteMedia} giftEvent={programGiftEvent} chatMessages={programChatMessages} showGuestCameras={showGuestCameras} onProgramStream={setProgramStream}/>
        <LiveKitBroadcastRoom roomId={broadcastRoomId} isHost={broadcastRoomIsHost} programStream={programStream} cameraAndMicStream={avStream} screenStream={screen?.stream ?? null} command={broadcastCommand} commandId={broadcastCommandId} onConnectedChange={handleBroadcastConnectedChange} onRemoteMediaChange={handleRemoteMediaChange}/>
        <BroadcastRecorder program={programStream} screen={screen?.stream ?? null} av={avStream} roomId={broadcastRoomId} userId={activeProfile?.userId ?? null} isHost={broadcastRoomIsHost}/>
      </div>
      <FloatingGameControls
        visible={playing && tab === "library"}
        screen={screen?.stream ?? null}
        av={avStream}
        broadcastConnected={broadcastConnected}
        canGoLive={Boolean(broadcastRoomId) && (!broadcastRoomIsHost || Boolean(programStream?.getVideoTracks().some(track => track.readyState === "live")))}
        controllerCount={gamepads.length}
        nativeCaptureAvailable={nativeCapture.available}
        nativeCaptureActive={nativeCapture.active}
        nativeCaptureBusy={nativeCapture.busy}
        nativeCaptureRoomId={broadcastRoomId}
        nativeCaptureError={nativeCapture.error}
        onStartNativeCapture={handleNativeCaptureStart}
        onStopNativeCapture={handleNativeCaptureStop}
        showGuestCameras={showGuestCameras}
        onToggleGuestCameras={() => setShowGuestCameras(value => !value)}
        showChat={showLiveChat}
        onToggleChat={() => setShowLiveChat(value => !value)}
        showGifts={showGifts}
        onToggleGifts={() => setShowGifts(value => !value)}
        onStartScreen={() => void beginScreen()}
        onStopScreen={() => { screen?.stop(); setScreen(null); }}
        onStartMic={() => void beginMicrophone()}
        onStartCamera={() => void beginCamera()}
        onStopAV={stopAV}
        onToggleBroadcast={() => issueBroadcastCommand(broadcastConnected ? "disconnect" : "connect")}
      />
      <footer className="footer"><span>GAMEWAVE <span className="muted">· Standalone foundation</span></span><span>Capabilities are permission-gated and platform-dependent.</span></footer>
    </main>
  </div>;
}

function StatusCard({icon,title,value,detail,good}:{icon:ReactNode;title:string;value:string;detail:string;good:boolean}) {
  return <div className="stat-card"><div className="stat-top"><span className="stat-icon">{icon}</span><span className={good ? "tiny-status good" : "tiny-status"}>{good ? "AVAILABLE" : "LIMITED"}</span></div><b className="stat-value">{value}</b><strong>{title}</strong><small>{detail}</small></div>;
}

function GameCard({game,onSelect,selected=false}:{game:GameCatalogEntry;onSelect:()=>void;selected?:boolean}) {
  const genreKey = game.genre.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const launchLabel = "Launch " + game.name + " — " + game.genre;
  return <article className={`game-card premium-game-card ${game.color} ${selected ? "chosen" : ""}`} data-game-id={game.id} data-genre={genreKey} aria-label={game.name}>
    <div className="game-art premium-game-art">
      <div className="art-orb" aria-hidden="true"/>
      <div className="game-art-depth" aria-hidden="true"><span/><span/><span/></div>
      <GameCoverArtwork gameId={game.id} title={game.name} genre={game.genre}/>
      <span className="game-type">{game.genre}</span>
      <span className="premium-card-badge"><span>✦</span> GAMEWAVE PREMIUM</span>
      <button type="button" className="game-art-launch" onClick={onSelect} aria-label={launchLabel}>
        <span className="game-art-play"><Play size={12} fill="currentColor"/> PLAY</span>
      </button>
    </div>
    <div className="game-info">
      <div className="game-info-copy"><b>{game.name}</b><small>{game.mode}</small></div>
      <button type="button" className="game-arrow-launch" onClick={onSelect} aria-label={launchLabel + " using arrow"} title={"Launch " + game.name}><ChevronRight size={20}/></button>
    </div>
  </article>;
}