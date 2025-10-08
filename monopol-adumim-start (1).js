
// Monopol Adumim — single-file bootstrap v0.3
// Usage:
// 1) Upload ONLY this file to a GitHub repo
// 2) Open Codespaces -> Terminal: node monopol-adumim-start.js
//    (First run creates files, installs deps, then launches the server)

import { existsSync, mkdirSync, writeFileSync, readFileSync } from "fs";
import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const root = __dirname;
const pub = path.join(root, "public");
if (!existsSync(pub)) mkdirSync(pub, { recursive: true });

function writeFile(fp, content){
  writeFileSync(fp, content, { encoding: "utf-8" });
  console.log("written:", path.relative(root, fp));
}
function writeFileOnce(fp, content){
  if (!existsSync(fp)) writeFile(fp, content);
}

// ----- package.json -----
const packageJson = {
  "name": "monopol-adumim-v3",
  "version": "0.3.0",
  "private": true,
  "type": "module",
  "scripts": { "start": "node server.js" },
  "dependencies": {
    "express": "^4.19.2",
    "socket.io": "^4.7.5",
    "cors": "^2.8.5"
  }
};
writeFileOnce(path.join(root, "package.json"), JSON.stringify(packageJson, null, 2));

// ----- server.js -----
const serverJs = `
import express from "express";
import http from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// ---------- Board (40 tiles ring) ----------
const GROUPS = {
  "נטעים": { color: "#7cff8a" },
  "תכלת": { color: "#5BC0EB" },
  "ורוד": { color: "#ff7ab6" },
  "כתום": { color: "#ffa946" },
  "אדום": { color: "#ff5a5a" },
  "צהוב": { color: "#ffd84d" },
  "ירוק": { color: "#48d17a" },
  "כחול כהה": { color: "#3b82f6" }
};

function prop({ name, price, group, rents, houseCost }) {
  return { type: "property", name, price, group, rents, houseCost, owner: null, houses: 0, mortgaged: false };
}
const rail  = (name) => ({ type: "rail", name, price: 200, baseRent: 25, owner: null });
const util  = (name) => ({ type: "utility", name, price: 150, owner: null });
const tax   = (name, amount) => ({ type: "tax", name, amount });
const chance= (name="הזדמנות") => ({ type: "chance", name });
const go    = () => ({ type: "go", name: "צא לדרך" });
const jail  = () => ({ type: "jail", name: "כלא (ביקור)" });
const gotojail = () => ({ type: "gotojail", name: "לך לכלא" });
const parking  = () => ({ type: "parking", name: "חניה חינם" });

const board = (()=>{
  const b = new Array(40);
  // שכונת הנטעים — ירוק בהיר — עם המדרגות שסיפקת
  b[0]  = go();
  b[1]  = prop({ name:"רח' הצפצפה", price:120, group:"נטעים", rents:[8,40,100,300,450,600], houseCost:50 });
  b[2]  = chance();
  b[3]  = prop({ name:"רח' האשל", price:140, group:"נטעים", rents:[10,50,150,400,550,750], houseCost:50 });
  b[4]  = tax("עיריית מעלה אדומים", 200);
  b[5]  = rail("התחנה המרכזית מעלה אדומים");
  b[6]  = prop({ name:"רח' הנחל", price:160, group:"נטעים", rents:[12,60,180,500,700,900], houseCost:50 });
  b[7]  = chance();
  b[8]  = prop({ name:"קאנטרי קלאב", price:180, group:"תכלת", rents:[14,70,200,550,750,950], houseCost:100 });
  b[9]  = prop({ name:"פארק שמיר", price:200, group:"תכלת", rents:[16,80,220,600,800,1000], houseCost:100 });
  b[10] = jail();
  b[11] = prop({ name:"קניון אדומים", price:220, group:"ורוד", rents:[18,90,250,700,875,1050], houseCost:100 });
  b[12] = util("חברת חשמל");
  b[13] = prop({ name:"תיכון דקל", price:240, group:"ורוד", rents:[20,100,300,750,925,1100], houseCost:100 });
  b[14] = prop({ name:"מרכז קהילתי", price:260, group:"כתום", rents:[22,110,330,800,975,1150], houseCost:150 });
  b[15] = rail("שער העיר");
  b[16] = prop({ name:"שד' משה דיין", price:280, group:"כתום", rents:[24,120,360,850,1025,1200], houseCost:150 });
  b[17] = chance();
  b[18] = prop({ name:"היכל התרבות", price:300, group:"אדום", rents:[26,130,390,900,1100,1275], houseCost:150 });
  b[19] = prop({ name:"הבריכה העירונית", price:320, group:"אדום", rents:[28,150,450,1000,1200,1400], houseCost:150 });
  b[20] = parking();
  b[21] = prop({ name:"שכונת 07", price:340, group:"צהוב", rents:[30,175,500,1100,1300,1500], houseCost:200 });
  b[22] = chance();
  b[23] = prop({ name:"תעשייה", price:360, group:"צהוב", rents:[32,200,550,1200,1400,1600], houseCost:200 });
  b[24] = prop({ name:"מדרחוב", price:380, group:"ירוק", rents:[35,220,600,1300,1500,1700], houseCost:200 });
  b[25] = rail("תחנת אוטובוס מרכזית");
  b[26] = prop({ name:"שער מזרחי", price:400, group:"ירוק", rents:[40,250,700,1500,1700,2000], houseCost:200 });
  b[27] = prop({ name:"שער מערבי", price:420, group:"כחול כהה", rents:[45,300,800,1600,1850,2200], houseCost:250 });
  b[28] = util("מפעלי מים");
  b[29] = prop({ name:"שכונת נופי", price:450, group:"כחול כהה", rents:[50,330,900,1800,2000,2400], houseCost:250 });
  b[30] = gotojail();
  b[31] = prop({ name:"רח' הרכס", price:480, group:"נטעים", rents:[55,360,950,1900,2200,2600], houseCost:250 });
  b[32] = chance();
  b[33] = prop({ name:"רח' הגיא", price:500, group:"נטעים", rents:[60,380,1000,2000,2300,2700], houseCost:250 });
  b[34] = prop({ name:"רח' המעלה", price:520, group:"נטעים", rents:[65,400,1100,2100,2400,2800], houseCost:250 });
  b[35] = rail("מסוף אוטובוסים");
  b[36] = chance();
  b[37] = prop({ name:"כיכר יהלום", price:540, group:"נטעים", rents:[70,450,1200,2200,2500,3000], houseCost:300 });
  b[38] = tax("מס עירוני", 100);
  b[39] = prop({ name:"מצפה אדומים", price:600, group:"נטעים", rents:[80,500,1400,2400,2800,3200], houseCost:300 });
  return b;
})();

// ------------- Rooms & Game State -------------
const rooms = new Map(); // roomId -> {players, turn, started, logs, lastRoll}
const genRoomId = () => crypto.randomBytes(3).toString("hex"); // 6-hex chars

function getRoom(roomId){
  if(!rooms.has(roomId)){
    rooms.set(roomId, {
      players: [], // {id,name,color,money,pos,inJail,rollsInJail}
      turn: 0,
      started: false,
      logs: [],
      lastRoll: null
    });
  }
  return rooms.get(roomId);
}

function toClient(room){
  return {
    board: board.map(t => {
      const base = {...t};
      if(base.owner) base.owner = { id: base.owner.id, name: base.owner.name };
      return base;
    }),
    players: room.players.map(p => ({ id:p.id, name:p.name, color:p.color, money:p.money, pos:p.pos, inJail:p.inJail })),
    turn: room.turn,
    started: room.started,
    logs: room.logs.slice(-120),
    lastRoll: room.lastRoll
  };
}

function addLog(room, msg){ room.logs.push({ t: Date.now(), msg }); }
function nextTurn(room){ if(room.players.length) room.turn = (room.turn + 1) % room.players.length; }
function isMyTurn(room, idx){ return room.turn === idx; }
function rollDie(){ return Math.floor(Math.random()*6)+1; }
function colorDefault(i){ const cols = ["#3b82f6","#22c55e","#f43f5e","#f59e0b","#a78bfa","#06b6d4"]; return cols[i%cols.length]; }

// -------- REST: create-room --------
app.post("/create-room", (_req,res)=>{
  let id;
  do { id = genRoomId(); } while (rooms.has(id));
  getRoom(id);
  res.json({ room: id, url: \`/?room=\${id}\` });
});

io.on("connection",(socket)=>{
  let current = { roomId:null, playerIdx:-1 };

  socket.on("join", ({ roomId, name, color }) => {
    if(!roomId){ socket.emit("errorMsg","חסר קוד חדר"); return; }
    const room = getRoom(roomId);
    if(room.players.find(p=>p.name===name)){ socket.emit("errorMsg","שם כבר בשימוש בחדר"); return; }
    const p = {
      id: socket.id, name: (name||"שחקן").trim(),
      color: color || colorDefault(room.players.length),
      money: 1500, pos: 0, inJail:false, rollsInJail:0
    };
    room.players.push(p);
    current.roomId = roomId;
    current.playerIdx = room.players.length-1;
    socket.join(roomId);
    addLog(room, \`✳️ \${p.name} הצטרף/ה\`);
    io.to(roomId).emit("state", toClient(room));
  });

  socket.on("start", ()=>{
    const room = rooms.get(current.roomId);
    if(!room || room.started) return;
    if(room.players.length<2){
      addLog(room,"ℹ️ מצב אימון: שחקן יחיד");
    }
    room.started = true;
    addLog(room,"🚀 המשחק התחיל");
    io.to(current.roomId).emit("state", toClient(room));
  });

  socket.on("roll", ()=>{
    const room = rooms.get(current.roomId);
    if(!room || !room.started) return;
    const me = room.players[current.playerIdx];
    if(!me){ return; }
    if(!isMyTurn(room, current.playerIdx)){ socket.emit("errorMsg","לא התורך"); return; }

    const d1 = rollDie(), d2 = rollDie();
    const steps = d1+d2;
    room.lastRoll = { d1, d2, total: steps, by: me.name };

    if(me.inJail){
      if(d1===d2){
        me.inJail=false; me.rollsInJail=0;
        addLog(room, \`🟨 \${me.name} יצא/ה מהכלא עם כפול \${d1}\`);
      }else{
        me.rollsInJail += 1;
        addLog(room, \`🟨 \${me.name} נשאר/ה בכלא (\${d1}+\${d2})\`);
        if(me.rollsInJail>=3){
          me.inJail=false; me.rollsInJail=0; me.money = Math.max(0, me.money-50);
          addLog(room, \`🟨 \${me.name} שילם/ה 50 ויצא/ה\`);
        }else{
          nextTurn(room);
          io.to(current.roomId).emit("state", toClient(room));
          return;
        }
      }
    }

    const prev = me.pos;
    me.pos = (me.pos + steps) % board.length;
    if(me.pos < prev){ me.money += 200; addLog(room, \`💵 \${me.name} עבר/ה ב'צא לדרך' וקיבל/ה 200\`); }
    addLog(room, \`🎲 \${me.name} גלגל/ה \${d1}+\${d2} → \${me.pos}\`);

    landOn(room, me);

    if(d1!==d2){ nextTurn(room); } else { addLog(room, \`✨ כפול! תור נוסף ל-\${me.name}\`); }
    io.to(current.roomId).emit("state", toClient(room));
  });

  socket.on("buy", ()=>{
    const room = rooms.get(current.roomId);
    if(!room || !room.started) return;
    const me = room.players[current.playerIdx];
    const tile = board[me.pos];
    if(tile.type!=="property" && tile.type!=="rail" && tile.type!=="utility"){ socket.emit("errorMsg","לא ניתן לקנות כאן"); return; }
    if(tile.owner){ socket.emit("errorMsg","כבר יש בעלים"); return; }
    const price = tile.price || 0;
    if(me.money < price){ socket.emit("errorMsg","אין מספיק כסף"); return; }
    me.money -= price;
    tile.owner = { id: me.id, name: me.name };
    addLog(room, \`🏠 \${me.name} קנה/תה את "\${tile.name}" ב-\${price}\`);
    io.to(current.roomId).emit("state", toClient(room));
  });

  socket.on("endTurn", ()=>{
    const room = rooms.get(current.roomId);
    if(!room || !room.started) return;
    if(!isMyTurn(room, current.playerIdx)){ socket.emit("errorMsg","לא התורך"); return; }
    nextTurn(room);
    io.to(current.roomId).emit("state", toClient(room));
  });

  socket.on("chat",(msg)=>{
    const room = rooms.get(current.roomId);
    if(!room) return;
    const me = room.players[current.playerIdx];
    addLog(room, \`💬 \${me?.name||"שחקן"}: \${String(msg||"").slice(0,140)}\`);
    io.to(current.roomId).emit("state", toClient(room));
  });

  socket.on("disconnect",()=>{
    const room = rooms.get(current.roomId);
    if(!room) return;
    const idx = current.playerIdx;
    if(idx>=0 && idx<room.players.length){
      const [p] = room.players.splice(idx,1);
      board.forEach(t=>{
        if((t.type==="property"||t.type==="rail"||t.type==="utility") && t.owner && t.owner.id===p.id){
          t.owner = null;
          t.houses = 0;
        }
      });
      addLog(room, \`⛔ \${p.name} יצא/ה\`);
      if(room.turn >= room.players.length){ room.turn = 0; }
      if(room.players.length===0){ rooms.delete(current.roomId); }
      else { io.to(current.roomId).emit("state", toClient(room)); }
    }
  });
});

function landOn(room, player){
  const tile = board[player.pos];
  switch(tile.type){
    case "go": break;
    case "jail": break;
    case "gotojail":
      player.pos = 10;
      player.inJail = true; player.rollsInJail=0;
      addLog(room, \`🚓 \${player.name} נשלח/ה לכלא\`);
      break;
    case "parking":
      addLog(room, \`🅿️ \${player.name} נח/ה בחניה\`);
      break;
    case "tax":
      const pay = Math.min(player.money, tile.amount);
      player.money -= pay;
      addLog(room, \`💸 \${player.name} שילם/ה \${pay} ל-\${tile.name}\`);
      break;
    case "chance":
      const delta = Math.random()<0.5 ? 50 : -50;
      player.money = Math.max(0, player.money + delta);
      addLog(room, \`🎴 הזדמנות: \${(delta>0? "קבל ":"שלם ")}\${Math.abs(delta)}\`);
      break;
    case "utility":
    case "rail":
    case "property":
      if(!tile.owner){
        addLog(room, \`❓ "\${tile.name}" פנוי לרכישה\`);
      } else if(tile.owner.id!==player.id){
        const rent = calcRent(tile);
        const paid = Math.min(player.money, rent);
        player.money -= paid;
        addLog(room, \`↔️ \${player.name} שילם/ה ל-\${tile.owner.name} \${paid} שכ"ד עבור "\${tile.name}"\`);
      } else {
        addLog(room, \`🏘️ ביקור עצמי ב"\${tile.name}"\`);
      }
      break;
  }
}

function calcRent(tile){
  if(tile.type==="rail") return tile.baseRent||25;
  if(tile.type==="utility") return 12;
  if(tile.type==="property"){
    if(!tile.houses || tile.houses===0) return tile.rents[0];
    if(tile.houses>=1 && tile.houses<=4) return tile.rents[tile.houses];
    if(tile.houses>=5) return tile.rents[5];
  }
  return 10;
}

app.get("/healthz", (_req,res)=>res.json({ok:true}));

const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=>{
  console.log("Monopol Adumim v3 running on http://localhost:"+PORT);
});
`;
writeFile(path.join(root, "server.js"), serverJs);

// ----- public/index.html -----
const indexHtml = `
<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Monopol Adumim v3</title>
  <link rel="stylesheet" href="/styles.css"/>
  <script src="https://cdn.socket.io/4.7.5/socket.io.min.js" crossorigin="anonymous"></script>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <div class="brand">Monopol Adumim <span class="emoji">🧱</span></div>
      <div class="roomControls">
        <input id="name" placeholder="השם שלך"/>
        <button id="createRoom">צור חדר פרטי</button>
        <button id="join">הצטרף</button>
        <button id="start">התחל משחק</button>
        <span class="roomhint">קוד חדר: <b id="rid">—</b></span>
      </div>
    </header>

    <main class="layout">
      <section class="board">
        <div id="grid" class="grid"></div>
      </section>
      <aside class="side">
        <div class="panel turn">
          <div>תור: <span id="turnName">—</span> <span id="dice" class="dice">🎲 —</span></div>
          <div class="actions">
            <button id="roll">🎲 גלגול</button>
            <button id="buy">🏠 קנה</button>
            <button id="end">⏭️ סיום תור</button>
          </div>
          <div id="share" class="share"></div>
        </div>
        <div class="panel players" id="players"></div>
        <div class="panel chat">
          <div id="log" class="log"></div>
          <div class="chatRow">
            <input id="msg" placeholder="הודעה..."/>
            <button id="send">שלח</button>
          </div>
        </div>
      </aside>
    </main>

    <footer class="foot">v3 • חדר פרטי בלחיצה • לוח מעגלי • Dice מוצגים • אונליין</footer>
  </div>

  <script src="/client.js"></script>
</body>
</html>
`;
writeFile(path.join(pub, "index.html"), indexHtml);

// ----- public/styles.css -----
const stylesCss = `
:root{ --bg:#0b0f19; --panel:#111827; --muted:#94a3b8; --text:#e5e7eb; --line:#1f2937; --tile:#0f172a; --acc:#38bdf8; }
*{ box-sizing:border-box; }
body{ margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial; background:linear-gradient(180deg,#0b0f19,#0e1627); color:var(--text); }
.wrap{ max-width:1200px; margin:0 auto; padding:14px; }
.topbar{ display:flex; align-items:center; justify-content:space-between; padding:8px 12px; background:#0b1222; border:1px solid var(--line); border-radius:12px; }
.brand{ font-weight:700; letter-spacing:.3px; }
.roomControls input{ background:#0b1222; border:1px solid var(--line); color:var(--text); padding:6px 8px; border-radius:8px; }
.roomControls button{ background:#1f2937; color:var(--text); border:1px solid #334155; padding:6px 10px; border-radius:10px; cursor:pointer; margin-inline-start:6px; }
.roomControls button:hover{ border-color:var(--acc); }
.roomhint{ margin-inline-start:10px; color:#cbd5e1; }

.layout{ display:grid; grid-template-columns:1.3fr .7fr; gap:14px; margin-top:12px; }
.board{ background:#0b1222; border:1px solid var(--line); border-radius:14px; padding:10px; }
.grid{ position:relative; width:100%; aspect-ratio:1/1; display:grid; grid-template-columns: repeat(11, 1fr); grid-template-rows: repeat(11, 1fr); gap:4px; }
.tile{ background:var(--tile); border:1px solid #334155; border-radius:10px; padding:4px; position:relative; overflow:hidden; }
.tile .name{ font-size:11px; color:#cbd5e1; line-height:1.3; }
.tile .owner{ position:absolute; right:4px; bottom:4px; width:12px; height:12px; border:1px solid #0008; border-radius:4px; }
.tile.property{ box-shadow: inset 0 2px 0 #0003; }
.tile.tax{ background:#3f1d1d; }
.tile.chance{ background:#0b3a5b; }
.tile.utility{ background:#1f2a44; }
.tile.rail{ background:#1f2433; }
.tile.go{ background:#14532d; }
.tile.jail{ background:#7c2d12; }
.tile.gotojail{ background:#9a3412; }
.tile.parking{ background:#1e293b; }

.side{ display:flex; flex-direction:column; gap:12px; }
.panel{ background:#0b1222; border:1px solid var(--line); border-radius:14px; padding:10px; }
.players .row{ display:flex; align-items:center; gap:8px; padding:6px 0; border-bottom:1px dashed var(--line); }
.players .row:last-child{ border-bottom:none; }
.badge{ width:12px; height:12px; border-radius:4px; border:1px solid #0006; }
.money{ margin-inline-start:auto; color:#86efac; font-weight:600; }
.actions button{ margin-inline-end:6px; }
.log{ height:180px; overflow:auto; background:#0a0f1d; border:1px solid var(--line); border-radius:10px; padding:6px; font-size:12px; }
.chatRow{ display:flex; gap:8px; margin-top:6px; }
.chatRow input{ flex:1; background:#0b1222; border:1px solid var(--line); color:#e5e7eb; padding:6px; border-radius:8px; }
.foot{ margin-top:10px; color:#94a3b8; font-size:12px; text-align:center; }

.token{ position:absolute; width:12px; height:12px; border-radius:50%; border:1px solid #0008; }
.dice{ margin-inline-start:8px; color:#cbd5e1; font-weight:600; }
.share{ margin-top:6px; font-size:12px; color:#cbd5e1; }
.share code{ background:#0b1222; border:1px solid var(--line); padding:2px 6px; border-radius:6px; }
`;
writeFile(path.join(pub, "styles.css"), stylesCss);

// ----- public/client.js -----
const clientJs = `
const socket = io();

const qs = (s)=>document.querySelector(s);
const grid = qs("#grid");
const playersEl = qs("#players");
const logEl = qs("#log");
const turnNameEl = qs("#turnName");
const diceEl = qs("#dice");
const ridEl = qs("#rid");
const shareEl = qs("#share");

const state = { board:[], players:[], turn:0, started:false, logs:[], lastRoll:null };

const params = new URLSearchParams(location.search);
let roomId = params.get("room") || "";

qs("#createRoom").onclick = async ()=>{
  const res = await fetch("/create-room", { method:"POST", headers:{ "Content-Type":"application/json" }});
  const data = await res.json();
  const url = new URL(location.href);
  url.searchParams.set("room", data.room);
  window.history.replaceState({}, "", url.toString());
  roomId = data.room;
  ridEl.textContent = roomId;
  shareEl.innerHTML = '🔗 שתף לחברים: <code>'+url.toString()+'</code>';
};

qs("#join").onclick = ()=>{
  const name = qs("#name").value.trim() || "שחקן";
  if(!roomId){
    alert("צור חדר פרטי או הכנס עם לינק ?room=..."); return;
  }
  socket.emit("join", { roomId, name });
};
qs("#start").onclick = ()=> socket.emit("start");
qs("#roll").onclick = ()=> socket.emit("roll");
qs("#buy").onclick = ()=> socket.emit("buy");
qs("#end").onclick = ()=> socket.emit("endTurn");
qs("#send").onclick = sendChat;
qs("#msg").addEventListener("keydown", (e)=>{ if(e.key==="Enter") sendChat(); });

function sendChat(){
  const v = qs("#msg").value.trim();
  if(!v) return; socket.emit("chat", v); qs("#msg").value="";
}

socket.on("state",(s)=>{ Object.assign(state, s); render(); });
socket.on("errorMsg",(m)=> appendLog("❗ "+m));

function render(){
  renderBoard();
  renderPlayers();
  renderLogs();
  renderTurn();
  renderDice();
}

function renderBoard(){
  grid.innerHTML = "";
  if(!state.board.length) return;
  if(roomId){ ridEl.textContent = roomId; }
  const coords = ringCoords(11);
  state.board.forEach((t, i)=>{
    const cell = document.createElement("div");
    cell.className = "tile "+t.type;
    cell.style.gridColumn = (coords[i][1]+1);
    cell.style.gridRow = (coords[i][0]+1);
    const nm = document.createElement("div");
    nm.className = "name";
    let label = t.name || t.type.toUpperCase();
    if(t.type==="property"){ label = label + " • ₪"+t.price; }
    else if(t.type==="tax"){ label = label + " • ₪"+t.amount; }
    nm.textContent = label;
    cell.appendChild(nm);

    if(t.owner){
      const owner = state.players.find(p=>p.id===t.owner.id);
      const dot = document.createElement("div");
      dot.className = "owner";
      dot.style.background = owner ? owner.color : "#666";
      cell.appendChild(dot);
    }

    const here = state.players.filter(p=>p.pos===i);
    here.forEach((p,idx)=>{
      const token = document.createElement("div");
      token.className = "token";
      token.style.background = p.color;
      token.style.right = (4 + idx*14) + "px";
      token.style.top = "4px";
      cell.appendChild(token);
    });

    grid.appendChild(cell);
  });
}

function ringCoords(n){
  const coords=[]; let i=0;
  for(let c=0;c<n;c++){ coords.push([0,c]); i++; if(i===40) return coords; }
  for(let r=1;r<n;r++){ coords.push([r,n-1]); i++; if(i===40) return coords; }
  for(let c=n-2;c>=0;c--){ coords.push([n-1,c]); i++; if(i===40) return coords; }
  for(let r=n-2;r>0;r--){ coords.push([r,0]); i++; if(i===40) return coords; }
  return coords.slice(0,40);
}

function renderPlayers(){
  playersEl.innerHTML = "";
  state.players.forEach((p,i)=>{
    const row = document.createElement("div");
    row.className = "row";
    const b = document.createElement("span"); b.className="badge"; b.style.background = p.color;
    const n = document.createElement("span"); n.textContent = p.name + (i===state.turn? " • בתור": "");
    const m = document.createElement("span"); m.className="money"; m.textContent = "₪"+p.money;
    row.appendChild(b); row.appendChild(n); row.appendChild(m);
    playersEl.appendChild(row);
  });
}

function renderLogs(){
  logEl.innerHTML = "";
  state.logs.forEach(l=>{
    const d = document.createElement("div");
    d.textContent = \`[\${new Date(l.t).toLocaleTimeString()}] \${l.msg}\`;
    logEl.appendChild(d);
  });
  logEl.scrollTop = logEl.scrollHeight;
}

function renderTurn(){
  const p = state.players[state.turn];
  turnNameEl.textContent = p? p.name : "—";
}
function renderDice(){
  if(state.lastRoll){
    diceEl.textContent = \`🎲 \${state.lastRoll.d1}+\${state.lastRoll.d2}=\${state.lastRoll.total}\`;
  }else{
    diceEl.textContent = "🎲 —";
  }
}
`;
writeFile(path.join(pub, "client.js"), clientJs);

// ----- Install and run -----
function run(cmd, args, opts={}){
  return new Promise((resolve, reject)=>{
    const child = spawn(cmd, args, { stdio: "inherit", ...opts });
    child.on("exit", (code)=> code===0 ? resolve() : reject(new Error(cmd+" exited "+code)));
  });
}

const needInstall = !existsSync(path.join(root, "node_modules"));

(async () => {
  if(needInstall){
    console.log("Installing dependencies... (this can take 1-2 minutes in Codespaces)");
    await run("npm", ["install"]);
  }
  console.log("Starting server...");
  await run("npm", ["start"]);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
