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
    d.textContent = `[${new Date(l.t).toLocaleTimeString()}] ${l.msg}`;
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
    diceEl.textContent = `🎲 ${state.lastRoll.d1}+${state.lastRoll.d2}=${state.lastRoll.total}`;
  }else{
    diceEl.textContent = "🎲 —";
  }
}
