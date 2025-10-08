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

const rooms = new Map();
const genRoomId = () => crypto.randomBytes(3).toString("hex");

function getRoom(roomId){
  if(!rooms.has(roomId)){
    rooms.set(roomId, { players: [], turn:0, started:false, logs:[], lastRoll:null });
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

app.post("/create-room", (_req,res)=>{
  let id;
  do { id = genRoomId(); } while (rooms.has(id));
  getRoom(id);
  res.json({ room: id, url: `/?room=${id}` });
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
    addLog(room, `✳️ ${p.name} הצטרף/ה`);
    io.to(roomId).emit("state", toClient(room));
  });

  socket.on("start", ()=>{
    const room = rooms.get(current.roomId);
    if(!room || room.started) return;
    if(room.players.length<2){ addLog(room,"ℹ️ מצב אימון: שחקן יחיד"); }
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
        addLog(room, `🟨 ${me.name} יצא/ה מהכלא עם כפול ${d1}`);
      }else{
        me.rollsInJail += 1;
        addLog(room, `🟨 ${me.name} נשאר/ה בכלא (${d1}+${d2})`);
        if(me.rollsInJail>=3){
          me.inJail=false; me.rollsInJail=0; me.money = Math.max(0, me.money-50);
          addLog(room, `🟨 ${me.name} שילם/ה 50 ויצא/ה`);
        }else{
          nextTurn(room);
          io.to(current.roomId).emit("state", toClient(room));
          return;
        }
      }
    }

    const prev = me.pos;
    me.pos = (me.pos + steps) % 40;
    if(me.pos < prev){ me.money += 200; addLog(room, `💵 ${me.name} עבר/ה ב'צא לדרך' וקיבל/ה 200`); }
    addLog(room, `🎲 ${me.name} גלגל/ה ${d1}+${d2} → ${me.pos}`);

    landOn(room, me);

    if(d1!==d2){ nextTurn(room); } else { addLog(room, `✨ כפול! תור נוסף ל-${me.name}`); }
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
    addLog(room, `🏠 ${me.name} קנה/תה את "${tile.name}" ב-${price}`);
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
    addLog(room, `💬 ${me?.name||"שחקן"}: ${String(msg||"").slice(0,140)}`);
    io.to(current.roomId).emit("state", toClient(room));
  });

  socket.on("disconnect",()=>{
    const room = rooms.get(current.roomId);
    if(!room) return;
    const idx = current.playerIdx;
    if(idx>=0 && idx<room.players.length){
      const [p] = room.players.splice(idx,1);
      // release owned tiles
      // (simple release; no auctions etc.)
      addLog(room, `⛔ ${p.name} יצא/ה`);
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
      addLog(room, `🚓 ${player.name} נשלח/ה לכלא`);
      break;
    case "parking":
      addLog(room, `🅿️ ${player.name} נח/ה בחניה`);
      break;
    case "tax":
      const pay = Math.min(player.money, tile.amount);
      player.money -= pay;
      addLog(room, `💸 ${player.name} שילם/ה ${pay} ל-${tile.name}`);
      break;
    case "chance":
      const delta = Math.random()<0.5 ? 50 : -50;
      player.money = Math.max(0, player.money + delta);
      addLog(room, `🎴 הזדמנות: ${(delta>0? "קבל ":"שלם ")}${Math.abs(delta)}`);
      break;
    case "utility":
    case "rail":
    case "property":
      if(!tile.owner){
        addLog(room, `❓ "${tile.name}" פנוי לרכישה`);
      } else if(tile.owner.id!==player.id){
        const rent = 25; // simplified for rail/util; property rents from data
        const paid = Math.min(player.money, rent);
        player.money -= paid;
        addLog(room, `↔️ ${player.name} שילם/ה ל-${tile.owner.name} ${paid} שכ"ד עבור "${tile.name}"`);
      } else {
        addLog(room, `🏘️ ביקור עצמי ב"${tile.name}"`);
      }
      break;
  }
}

app.get("/healthz", (_req,res)=>res.json({ok:true}));

const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=>{
  console.log("Monopol Adumim online running on http://localhost:"+PORT);
});
