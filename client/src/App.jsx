import React, { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  Brush, Pencil, PenLine, Eraser, PaintBucket, Pipette, Undo2, Redo2,
  RotateCcw, Copy, Users, Timer, Sparkles, Palette, Play, LogOut,
  Trophy, ArrowRight, Check, X, CircleHelp
} from "lucide-react";

const socket = io({
  autoConnect: true,
  transports: ["websocket", "polling"]
});

const PROMPTS = [
  "ปลาใส่เสื้อสูทไปประชุมบริษัท",
  "แมวหนัก 100 กิโลกรัมกำลังเต้นบัลเลต์",
  "เอเลี่ยนบุกโลก แต่เจอไก่ฮีโร่",
  "เป็ดเรียนหนังสือก่อนสอบวันพรุ่งนี้",
  "ไก่กำลังดำน้ำหาไข่มุก",
  "ช้างตัวจิ๋วขี่สเก็ตบอร์ด",
  "ปลาหมึกเปิดร้านกาแฟบนดวงจันทร์",
  "หมูเป็นนักสืบตามหาคุกกี้ที่หายไป",
  "ยีราฟเล่นเกมในห้องคอมพิวเตอร์",
  "หมีขั้วโลกไปเที่ยวทะเลทราย",
  "กบเป็นดีเจในงานปาร์ตี้กลางป่า",
  "หุ่นยนต์กำลังปลูกต้นไม้บนดาวอังคาร",
  "ไดโนเสาร์ไปสมัครงานเป็นเชฟ",
  "กระต่ายขับแท็กซี่รับส่งมนุษย์ต่างดาว",
  "แมวกับปลาทองเปิดวงดนตรีด้วยกัน"
];

const COLORS = [
  "#111111","#ffffff","#6b7280","#9ca3af","#d1d5db",
  "#ef4444","#f97316","#f59e0b","#facc15","#84cc16","#22c55e","#10b981","#06b6d4","#0ea5e9","#3b82f6","#6366f1","#8b5cf6","#a855f7","#d946ef","#ec4899","#f43f5e",
  "#7f1d1d","#9a3412","#92400e","#854d0e","#3f6212","#166534","#115e59","#155e75","#1e3a8a","#312e81","#581c87","#701a75","#831843",
  "#fca5a5","#fdba74","#fde68a","#bef264","#86efac","#67e8f9","#93c5fd","#a5b4fc","#d8b4fe","#f0abfc","#f9a8d4"
];
const COLOR_WHEEL = Array.from({length:24},(_,i)=>`hsl(${i*15} 90% 54%)`);
const PALETTE_COLORS = COLORS.slice(0,30);

const TOOL_CONFIG = {
  brush: { label: "พู่กัน", icon: Brush },
  pencil: { label: "ดินสอ", icon: Pencil },
  pen: { label: "ปากกา", icon: PenLine },
  eraser: { label: "ยางลบ", icon: Eraser },
  bucket: { label: "ถังสี", icon: PaintBucket },
  eyedropper: { label: "ดูดสี", icon: Pipette }
};

function App() {
  const [screen, setScreen] = useState("home");
  const [roomCode, setRoomCode] = useState("");
  const [name, setName] = useState("");
  const [room, setRoom] = useState(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    socket.on("room:update", setRoom);
    socket.on("game:started", data => {
      setRoom(data.room);
      setScreen("draw");
    });
    socket.on("game:finished", data => {
      setRoom(data.room);
      setResult(data);
      setScreen("result");
    });
    socket.on("room:error", msg => setError(msg));
    socket.on("room:left", () => {
      setRoom(null);
      setScreen("home");
    });
    return () => {
      socket.off("room:update");
      socket.off("game:started");
      socket.off("game:finished");
      socket.off("room:error");
      socket.off("room:left");
    };
  }, []);

  const createRoom = () => {
    setError("");
    socket.emit("room:create", { name }, response => {
      if (!response?.ok) return setError(response?.message || "สร้างห้องไม่สำเร็จ");
      setRoomCode(response.code);
      setRoom(response.room);
      setScreen("lobby");
    });
  };

  const joinRoom = () => {
    setError("");
    const code = roomCode.trim().toUpperCase();
    if (!code || !name.trim()) return setError("กรอกชื่อและรหัสห้องก่อน");
    socket.emit("room:join", { code, name }, response => {
      if (!response?.ok) return setError(response?.message || "เข้าห้องไม่สำเร็จ");
      setRoomCode(code);
      setRoom(response.room);
      setScreen("lobby");
    });
  };

  const leave = () => {
    socket.emit("room:leave");
    setRoom(null);
    setResult(null);
    setScreen("home");
  };

  return (
    <main className="app-shell">
      <div className="paper-grain" />
      {screen === "home" && (
        <Home
          name={name}
          setName={setName}
          roomCode={roomCode}
          setRoomCode={setRoomCode}
          createRoom={createRoom}
          joinRoom={joinRoom}
          error={error}
        />
      )}
      {screen === "lobby" && room && (
        <Lobby room={room} code={roomCode} onLeave={leave} />
      )}
      {screen === "draw" && room && (
        <DrawingRoom room={room} onLeave={leave} />
      )}
      {screen === "result" && room && result && (
        <ResultScreen room={room} result={result} onLeave={leave} />
      )}
    </main>
  );
}

function Logo() {
  return (
    <div className="logo-mark">
      <div className="logo-brush">✦</div>
      <div>
        <div className="logo-th">วาดรูปกับน้องวิน</div>
        <div className="logo-en">DRAW WITH WIN</div>
      </div>
    </div>
  );
}

function Home({name,setName,roomCode,setRoomCode,createRoom,joinRoom,error}) {
  return (
    <section className="home-page">
      <div className="hero-layout">
        <div className="hero-copy">
          <h1>วาดรูปกับน้องวิน</h1>
        </div>
        <div className="paint-card">
          <h2>เริ่มวาดกันเลย</h2>
          <label>ชื่อของคุณ<input value={name} onChange={e=>setName(e.target.value)} placeholder="เช่น น้องวิน" /></label>
          <button className="primary-btn" onClick={createRoom}><span>สร้างห้องใหม่</span><ArrowRight size={18}/></button>
          <div className="or"><span>หรือ</span></div>
          <div className="join-row">
            <input value={roomCode} onChange={e=>setRoomCode(e.target.value.toUpperCase())} maxLength={6} placeholder="รหัสห้อง 6 ตัว" />
            <button className="outline-btn" onClick={joinRoom}>เข้าห้อง</button>
          </div>
          {error && <div className="error-box">{error}</div>}
        </div>
      </div>
    </section>
  );
}

function Lobby({room,code,onLeave}) {
  const [duration,setDuration] = useState(room.duration || 5);
  const [rounds,setRounds] = useState(room.rounds || 1);
  const players = room.players || [];
  const isHost = room.hostId === socket.id;
  const start = () => socket.emit("game:start",{duration, rounds}, res => { if (!res?.ok) alert(res?.message); });

  return (
    <section className="lobby-page">
      <header className="topbar"><Logo /><button className="ghost-btn" onClick={onLeave}><LogOut size={16}/> ออก</button></header>
      <div className="lobby-card">
        <div className="brush-line" />
        <div className="lobby-title">
          <div className="eyebrow">ห้องพร้อมแล้ว</div>
          <h1>เตรียมพู่กันให้พร้อม</h1>
          <p>ส่งรหัสนี้ให้อีกคน แล้วรอให้เข้าห้อง</p>
        </div>
        <button className="room-code" onClick={()=>navigator.clipboard?.writeText(code)} title="คัดลอก">
          <span>{code}</span><Copy size={18}/>
        </button>
        <div className="players">
          {[0,1].map(i => {
            const p=players[i];
            return <div className={"player-slot "+(p?"filled":"")} key={i}>
              <div className="avatar">{p ? initials(p.name) : "?"}</div>
              <div><b>{p ? p.name : "รอผู้เล่น..."}</b><small>{p ? (p.id===room.hostId?"เจ้าของห้อง":"ศิลปินคู่หู") : "ส่งรหัสให้เพื่อน"}</small></div>
              {p && <Check size={18}/>}
            </div>
          })}
        </div>
        <div className="game-settings">
          <div className="setting-block">
            <div className="setting-heading"><Timer size={18}/><b>เวลาแต่ละรูป</b></div>
            <div className="segmented">
              {[1,3,5,10].map(v=><button key={v} className={duration===v?"active":""} onClick={()=>isHost && setDuration(v)} disabled={!isHost}>{v} นาที</button>)}
            </div>
          </div>
          <div className="setting-block">
            <div className="setting-heading"><Sparkles size={18}/><b>จำนวนรูป</b></div>
            <div className="segmented">
              {[1,3,10].map(v=><button key={v} className={rounds===v?"active":""} onClick={()=>isHost && setRounds(v)} disabled={!isHost}>{v} รูป</button>)}
            </div>
          </div>
          {!isHost && <div className="host-only-note">โฮสต์เป็นคนกำหนดเวลาและจำนวนรูป</div>}
        </div>
        <button className="primary-btn start-btn" disabled={!isHost || players.length<2} onClick={start}>
          <Play size={18} fill="currentColor"/> {isHost ? (players.length<2?"รออีกคนเข้าห้อง":"เริ่มเกม") : "รอเจ้าของห้องเริ่มเกม"}
        </button>
        <div className="tip"><CircleHelp size={15}/> โจทย์จะสุ่มให้ทั้งสองคนเหมือนกัน</div>
      </div>
    </section>
  );
}

function DrawingRoom({room,onLeave}) {
  const me = room.players.find(p=>p.id===socket.id);
  const canvasRef = useRef(null);
  const [tool,setTool] = useState("brush");
  const [color,setColor] = useState("#1f2937");
  const [size,setSize] = useState(8);
  const [history,setHistory] = useState([]);
  const [redoStack,setRedoStack] = useState([]);
  const historyRef = useRef([]);
  const redoRef = useRef([]);
  const drawing = useRef(false);
  const currentStroke = useRef(null);
  const initialSeconds = Number.isFinite(Number(room?.duration)) ? Number(room.duration) * 60 : 0;
  const [timeLeft,setTimeLeft] = useState(initialSeconds);
  const [round,setRound] = useState(room.round || 1);
  const [paletteOpen,setPaletteOpen] = useState(false);

  const snapshot = () => canvasRef.current?.toDataURL("image/png") || "";
  const restore = (dataUrl) => {
    const c=canvasRef.current; if(!c || !dataUrl) return;
    const img=new Image();
    img.onload=()=>{ const ctx=c.getContext("2d"); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,c.width,c.height); ctx.drawImage(img,0,0,c.width,c.height); };
    img.src=dataUrl;
  };
  const commitSnapshot = () => {
    const snap=snapshot(); if(!snap) return;
    const h=[...historyRef.current];
    if(h[h.length-1]!==snap) h.push(snap);
    historyRef.current=h.slice(-30);
    redoRef.current=[];
    setHistory(historyRef.current);
    setRedoStack([]);
  };

  useEffect(() => {
    const c=canvasRef.current;
    resizeCanvas(c);
    const blank=snapshot();
    historyRef.current=blank?[blank]:[];
    redoRef.current=[];
    setHistory(historyRef.current);
    setRedoStack([]);
    const onResize=()=>resizeCanvas(c);
    window.addEventListener("resize",onResize);
    return ()=>window.removeEventListener("resize",onResize);
  },[]);

  useEffect(() => {
    socket.on("game:round", data => {
      setRound(data.round);
      const nextLeft = Math.ceil((Number(data?.endsAt) - Date.now()) / 1000);
      setTimeLeft(Number.isFinite(nextLeft) ? Math.max(0, nextLeft) : 0);
      clearCanvas(canvasRef.current);
      const blank=snapshot();
      historyRef.current=blank?[blank]:[];
      redoRef.current=[];
      setHistory(historyRef.current);
      setRedoStack([]);
    });
    return () => socket.off("game:round");
  }, []);

  const submittedRound = useRef(0);
  useEffect(() => {
    submittedRound.current = 0;
    const timer = setInterval(() => {
      const nextLeft = Math.ceil((Number(room?.endsAt) - Date.now())/1000);
      const left = Number.isFinite(nextLeft) ? Math.max(0, nextLeft) : 0;
      setTimeLeft(left);
      if (left===0 && submittedRound.current !== round) {
        submittedRound.current = round;
        const dataUrl = canvasRef.current?.toDataURL("image/png") || "";
        socket.emit("draw:submit", { dataUrl, round });
      }
    },250);
    return ()=>clearInterval(timer);
  },[room?.endsAt, round]);

  const pointer = e => {
    const c=canvasRef.current, r=c.getBoundingClientRect();
    return {x:(e.clientX-r.left)*(c.width/r.width), y:(e.clientY-r.top)*(c.height/r.height)};
  };

  const startDraw = e => {
    e.preventDefault();
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch {}
    const c=canvasRef.current;
    if(tool==="bucket"){
      bucketFill(c, pointer(e), color);
      commitSnapshot();
      return;
    }
    if(tool==="eyedropper"){
      const p=pointer(e), ctx=c.getContext("2d"), d=ctx.getImageData(Math.floor(p.x),Math.floor(p.y),1,1).data;
      setColor(rgbHex(d[0],d[1],d[2])); setTool("brush"); return;
    }
    drawing.current=true;
    const p=pointer(e);
    currentStroke.current={tool,color,size,points:[p]};
    drawStroke(c,currentStroke.current);
  };

  const moveDraw=e=>{
    e.preventDefault();
    if(!drawing.current) return;
    const p=pointer(e);
    currentStroke.current.points.push(p);
    drawStroke(canvasRef.current,currentStroke.current);
  };

  const endDraw=e=>{
    e?.preventDefault?.();
    try { if (e?.currentTarget?.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    if(!drawing.current) return;
    drawing.current=false;
    const stroke=currentStroke.current;
    if(stroke){
      socket.emit("draw:stroke",stroke);
      commitSnapshot();
    }
    currentStroke.current=null;
  };

  const undo=()=>{
    const h=[...historyRef.current];
    if(h.length<=1) return;
    const current=h.pop();
    const previous=h[h.length-1];
    historyRef.current=h;
    redoRef.current=[current,...redoRef.current].slice(0,30);
    setHistory(h);
    setRedoStack(redoRef.current);
    restore(previous);
  };
  const redo=()=>{
    const r=[...redoRef.current];
    if(!r.length) return;
    const next=r.shift();
    const h=[...historyRef.current,next].slice(-30);
    historyRef.current=h;
    redoRef.current=r;
    setHistory(h);
    setRedoStack(r);
    restore(next);
  };

  const reset=()=>{
    clearCanvas(canvasRef.current);
    const blank=snapshot();
    historyRef.current=blank?[blank]:[];
    redoRef.current=[];
    setHistory(historyRef.current);
    setRedoStack([]);
    socket.emit("draw:clear");
  };

  const mins=String(Math.floor(timeLeft/60)).padStart(2,"0");
  const secs=String(timeLeft%60).padStart(2,"0");

  return (
    <section className="draw-page">
      <header className="draw-header">
        <div className="prompt-pill"><span>รูปที่ {round}/{room.rounds}</span><b>{room.prompt}</b></div>
        <div className={"timer "+(timeLeft<=10?"urgent":"")}><Timer size={15}/><strong>{mins}:{secs}</strong></div>
        <button className="ghost-btn" onClick={onLeave}><X size={16}/></button>
      </header>
      <div className="canvas-stage">
        <div className="canvas-wrap">
          <canvas
            ref={canvasRef}
            onPointerDown={startDraw}
            onPointerMove={moveDraw}
            onPointerUp={endDraw}
            onPointerCancel={endDraw}
            onPointerLeave={endDraw}
            style={{touchAction:"none", WebkitUserSelect:"none", WebkitTouchCallout:"none"}}
          />
        </div>
        <div className="toolbox">
          <div className="tool-group">
            {Object.entries(TOOL_CONFIG).map(([key,cfg])=>{
              const Icon=cfg.icon;
              return (
                <button
                  type="button"
                  title={cfg.label}
                  aria-label={cfg.label}
                  className={tool===key?"selected":""}
                  onClick={()=>setTool(key)}
                >
                  <Icon size={18}/>
                </button>
              );
            })}
          </div>
          <div className="tool-divider"/>
          <button type="button" title="ย้อนกลับ" aria-label="ย้อนกลับ" onClick={undo} disabled={history.length<=1}><Undo2 size={18}/></button>
          <button type="button" title="ทำซ้ำ" aria-label="ทำซ้ำ" onClick={redo} disabled={!redoStack.length}><Redo2 size={18}/></button>
          <button type="button" title="ล้างกระดาน" aria-label="ล้างกระดาน" onClick={reset}><RotateCcw size={17}/></button>

          <div className="tool-divider"/>
          <div className="color-setting">
            <button
              type="button"
              className={"palette-trigger "+(paletteOpen?"selected-setting":"")}
              title="เลือกสี"
              aria-label="เลือกสี"
              onClick={()=>setPaletteOpen(v=>!v)}
            >
              <Palette size={18}/>
              <span className="palette-current-dot" style={{background:color}} />
            </button>
            {paletteOpen && (
              <div className="palette-panel" role="dialog" aria-label="เลือกสี">
                <div className="palette-title">สี</div>
                <div className="palette-dots">
                  {PALETTE_COLORS.map((c,i)=>(
                    <button
                      key={`${c}-${i}`}
                      type="button"
                      className={"palette-dot "+(color.toLowerCase()===c.toLowerCase()?"active":"")}
                      style={{"--swatch-color":c, backgroundColor:c}}
                      title={c}
                      aria-label={`เลือกสี ${c}`}
                      onClick={()=>setColor(c)}
                    />
                  ))}
                  <label className="custom-color-dot" title="กำหนดสีเอง">
                    <input
                      aria-label="กำหนดสีเอง"
                      type="color"
                      value={color}
                      onChange={e=>setColor(e.target.value)}
                    />
                    <span>+</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="tool-size-popover">
            <input aria-label="ขนาดเครื่องมือ" type="range" min="1" max="60" value={size} onChange={e=>setSize(Number(e.target.value))}/>
            <span>{size}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function ResultScreen({room,result,onLeave}) {
  const allowedRounds = [1,3,10].includes(Number(room?.rounds)) ? Number(room.rounds) : 1;
  const canvases = Array.isArray(result?.canvases) ? result.canvases : [];
  return (
    <section className="result-page">
      <div className="result-head"><h1>ผลลัพธ์</h1></div>
      <div className="art-compare">
        {Array.from({length: allowedRounds},(_,roundIndex)=>(
          <React.Fragment key={roundIndex}>
            <div className="round-result-title">รูปที่ {roundIndex+1}</div>
            {canvases.map(item=>{
              const image = item?.rounds?.[roundIndex];
              if(!image) return null;
              return (
                <div className="art-card" key={`${item.id}-${roundIndex}`}>
                  <div className="art-meta"><b>{item.name}</b></div>
                  <div className="art-image"><img src={image} alt={`ผลงานรูปที่ ${roundIndex+1} ของ ${item.name}`}/></div>
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
      <button className="primary-btn result-btn" onClick={()=>location.reload()}>เล่นอีกครั้ง</button>
    </section>
  );
}

function initials(s="") { return s.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase() || "A"; }

function resizeCanvas(c) {
  if(!c) return;
  const r=c.getBoundingClientRect(), dpr=window.devicePixelRatio||1;
  const old=c.width?c.toDataURL():null;
  c.width=Math.max(1,Math.floor(r.width*dpr)); c.height=Math.max(1,Math.floor(r.height*dpr));
  c.style.touchAction="none";
  const ctx=c.getContext("2d"); ctx.setTransform(dpr,0,0,dpr,0,0);
  if(old){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0,r.width,r.height);img.src=old;}
}

function styleContext(ctx,stroke){
  const type=stroke.tool;
  ctx.lineCap="round";ctx.lineJoin="round";
  ctx.strokeStyle=type==="eraser"?"#fff":stroke.color;
  ctx.globalCompositeOperation=type==="eraser"?"destination-out":"source-over";
  const factor=type==="pencil"?.55:type==="pen"?1:type==="brush"?1.7:1;
  ctx.lineWidth=Math.max(1,stroke.size*factor);
  ctx.globalAlpha=type==="pencil"?.7:1;
}
function drawStroke(c,s){
  if(!c||!s?.points?.length)return;
  const ctx=c.getContext("2d");
  const rect=c.getBoundingClientRect(), sx=c.width/rect.width, sy=c.height/rect.height;
  ctx.save();
  ctx.setTransform(sx,0,0,sy,0,0);
  styleContext(ctx,s);
  const pts=s.points;
  if(pts.length===1){ctx.beginPath();ctx.arc(pts[0].x,pts[0].y,Math.max(1,s.size/2),0,Math.PI*2);ctx.fill();ctx.restore();return;}
  ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);
  for(let i=1;i<pts.length;i++){const p=pts[i], prev=pts[i-1];const mx=(prev.x+p.x)/2,my=(prev.y+p.y)/2;ctx.quadraticCurveTo(prev.x,prev.y,mx,my);}
  const last=pts[pts.length-1];ctx.lineTo(last.x,last.y);ctx.stroke();ctx.restore();
}
function redrawAll(c,history){clearCanvas(c);history.forEach(s=>drawStroke(c,s));}
function clearCanvas(c){if(!c)return;const ctx=c.getContext("2d");ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height);ctx.restore();}
function rgbHex(r,g,b){return "#"+[r,g,b].map(x=>x.toString(16).padStart(2,"0")).join("");}
function bucketFill(c,p,color){
  const ctx=c.getContext("2d"),r=c.getBoundingClientRect(),sx=c.width/r.width,sy=c.height/r.height;
  const x=Math.floor(p.x*sx),y=Math.floor(p.y*sy),w=c.width,h=c.height;
  const image=ctx.getImageData(0,0,w,h), data=image.data;
  const hex=color.replace("#",""), target=[parseInt(hex.slice(0,2),16),parseInt(hex.slice(2,4),16),parseInt(hex.slice(4,6),16),255];
  const idx=(y*w+x)*4, base=[data[idx],data[idx+1],data[idx+2],data[idx+3]];
  if(base.every((v,i)=>Math.abs(v-target[i])<5))return;
  const stack=[[x,y]], seen=new Uint8Array(w*h);
  const same=(xx,yy)=>{if(xx<0||yy<0||xx>=w||yy>=h)return false;const j=(yy*w+xx)*4;return Math.abs(data[j]-base[0])<12&&Math.abs(data[j+1]-base[1])<12&&Math.abs(data[j+2]-base[2])<12&&Math.abs(data[j+3]-base[3])<12;};
  while(stack.length){const [xx,yy]=stack.pop(), k=yy*w+xx;if(seen[k]||!same(xx,yy))continue;seen[k]=1;const j=k*4;data[j]=target[0];data[j+1]=target[1];data[j+2]=target[2];data[j+3]=255;stack.push([xx+1,yy],[xx-1,yy],[xx,yy+1],[xx,yy-1]);}
  ctx.putImageData(image,0,0);
}
export default App;
