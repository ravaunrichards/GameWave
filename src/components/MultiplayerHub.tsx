import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase, isGameWaveBackendConfigured } from "../lib/supabase";

type Room = { id: string; name: string; game_key: string; visibility: string; status: string; created_at: string };

export default function MultiplayerHub() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [user,setUser]=useState<string|null>(null);
  const [rooms,setRooms]=useState<Room[]>([]);
  const [roomName,setRoomName]=useState("Friday Night Crew");
  const [roomVisibility,setRoomVisibility]=useState("private");
  const [joinId,setJoinId]=useState("");
  const [inviteToken,setInviteToken]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);

  async function loadRooms() {
    if (!supabase) return;
    const { data,error } = await supabase.from("gamewave_rooms").select("id,name,game_key,visibility,status,created_at").order("created_at",{ascending:false}).limit(30);
    if(error) setMessage(error.message); else setRooms((data ?? []) as Room[]);
  }
  useEffect(()=>{
    if(!supabase) return;
    supabase.auth.getSession().then(({data})=>setUser(data.session?.user.id ?? null));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{setUser(session?.user.id ?? null);});
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    const client=supabase;
    if(!client || !user) {setRooms([]);return;}
    void loadRooms();
    const channel=client.channel("gamewave-room-updates")
      .on("postgres_changes",{event:"*",schema:"public",table:"gamewave_rooms"},()=>void loadRooms())
      .on("postgres_changes",{event:"*",schema:"public",table:"gamewave_room_members"},()=>void loadRooms())
      .subscribe();
    return ()=>{void client.removeChannel(channel);};
  },[user]);

  async function authenticate(event:FormEvent) {
    event.preventDefault(); if(!supabase)return;
    setBusy(true);setMessage("");
    const result=await supabase.auth.signInWithPassword({email,password});
    setBusy(false);
    if(result.error)setMessage(result.error.message);
  }
  async function signUp() {
    if(!supabase)return;
    setBusy(true);setMessage("");
    const result=await supabase.auth.signUp({email,password});
    setBusy(false);
    if(result.error)setMessage(result.error.message);
    else if(!result.data.session)setMessage("Check your email to confirm your account, then sign in.");
  }
  async function createRoom(event:FormEvent) {
    event.preventDefault();if(!supabase)return;
    setBusy(true);setMessage("");
    const {data,error}=await supabase.rpc("gamewave_create_room",{p_name:roomName,p_game_key:"neon-drift",p_visibility:roomVisibility,p_max_players:4,p_spectator_limit:20});
    setBusy(false);
    if(error)setMessage(error.message);else {setMessage("Room created. Share its room ID with invited players.");setJoinId(String(data));await loadRooms();}
  }
  async function joinRoom(event:FormEvent) {
    event.preventDefault();if(!supabase)return;
    setBusy(true);setMessage("");
    const {error}=await supabase.rpc("gamewave_join_public_room",{p_room_id:joinId,p_role:"player"});
    setBusy(false);setMessage(error?.message ?? "Joined public room.");if(!error)await loadRooms();
  }
  async function createInvite(roomId:string) {
    if(!supabase)return;
    setBusy(true);setMessage("");
    const {data,error}=await supabase.rpc("gamewave_create_invite",{p_room_id:roomId,p_role:"player",p_expires_in_seconds:3600,p_max_uses:1});
    setBusy(false);
    if(error)setMessage(error.message);else {setInviteToken(String(data));setMessage("One-time invite created. Copy and share it privately.");}
  }
  async function redeemInvite(event:FormEvent) {
    event.preventDefault();if(!supabase)return;
    setBusy(true);setMessage("");
    const {data,error}=await supabase.rpc("gamewave_redeem_invite",{p_token:inviteToken.trim()});
    setBusy(false);
    if(error)setMessage(error.message);else {setJoinId(String(data));setMessage("Invite accepted. You joined the room.");setInviteToken("");await loadRooms();}
  }
  async function signOut(){if(!supabase)return;await supabase.auth.signOut();setMessage("Signed out.");}

  if(!isGameWaveBackendConfigured || !supabase) return <div className="multiplayer-panel"><div className="panel-icon">🔐</div><h3>Backend configuration required</h3><p>Set the public Supabase project URL and publishable key in the GameWave Render static-site environment, then apply the GameWave database migration to that same project. No private service key belongs here.</p><p className="muted">Required browser keys: VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.</p></div>;
  return <div className="multiplayer-runtime">
    {message && <div className="notice" role="status">{message}</div>}
    {!user ? <div className="multiplayer-panel"><div className="panel-icon">🔐</div><h3>Sign in to play together</h3><p>GameWave accounts are authenticated by Supabase. Room access is checked by trusted database functions.</p>
      <form onSubmit={authenticate} className="settings-panel"><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)}/></label><div className="hero-actions"><button className="primary-button" disabled={busy}>Sign in</button><button type="button" className="secondary-button" disabled={busy} onClick={()=>void signUp()}>Create account</button></div></form>
    </div> : <>
      <div className="section-heading"><div><span className="eyebrow">AUTHENTICATED SESSION</span><h3>Your multiplayer rooms</h3></div><button className="secondary-button" onClick={signOut}>Sign out</button></div>
      <div className="role-grid"><form className="role-card" onSubmit={createRoom}><b>Create a room</b><label>Room name<input value={roomName} onChange={e=>setRoomName(e.target.value)} minLength={3} maxLength={64} required/></label><label>Visibility<select value={roomVisibility} onChange={e=>setRoomVisibility(e.target.value)}><option value="private">Private</option><option value="unlisted">Unlisted</option><option value="public">Public</option></select></label><button className="primary-button" disabled={busy}>Create room</button></form>
      <form className="role-card" onSubmit={joinRoom}><b>Join a public room</b><label>Room ID<input value={joinId} onChange={e=>setJoinId(e.target.value)} placeholder="Paste room UUID" required/></label><button className="secondary-button" disabled={busy}>Join as player</button></form>
      <form className="role-card" onSubmit={redeemInvite}><b>Accept a private invite</b><label>Invite token<input value={inviteToken} onChange={e=>setInviteToken(e.target.value)} placeholder="Paste private invite token" required/></label><button className="secondary-button" disabled={busy}>Redeem invite</button></form></div>
      <div className="settings-panel"><h4>Available rooms</h4>{rooms.length?rooms.map(room=><div className="device-row" key={room.id}><div><b>{room.name}</b><small>{room.game_key} · {room.visibility} · {room.status} · {room.id}</small></div><button className="small-button" disabled={busy} onClick={()=>void createInvite(room.id)}>Create invite</button><span className="active-label">{room.status.toUpperCase()}</span></div>):<p className="muted">No rooms visible to this account yet.</p>}{inviteToken && <p className="muted">Invite token: <code>{inviteToken}</code></p>}</div>
    </>}
  </div>;
}
