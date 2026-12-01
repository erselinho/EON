const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const server = http.createServer((req,res)=>{
  let pathname = decodeURIComponent((req.url||'/').split('?')[0]);
  if(pathname==='/') pathname='/index.html';
  const file=path.join(__dirname,'public',pathname.replace(/^\/+/,''));
  if(!file.startsWith(path.join(__dirname,'public'))) {res.writeHead(403);return res.end('Forbidden');}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404);return res.end('Not found');}
    const ext=path.extname(file);
    res.writeHead(200,{'Content-Type':ext==='.html'?'text/html; charset=utf-8':'application/octet-stream'});
    res.end(data);
  });
});
const wss=new WebSocket.Server({server});
const rooms=new Map();
const send=(ws,obj)=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj))};
function snapshot(room){const players={};for(const [id,p] of room.players)players[id]=p;return {type:'state',players,foundPages:[...room.foundPages],scores:room.scores}}
function broadcast(room,obj){for(const p of room.players.values())send(p.ws,obj)}
function makeCode(){let code;do{code=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code));return code}
wss.on('connection',ws=>{
  ws.id=crypto.randomUUID();ws.room=null;
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw)}catch{return}
    if(m.type==='create-room'){
      const code=makeCode(),room={code,players:new Map(),foundPages:new Set(),scores:{A:0,B:0},started:false};
      rooms.set(code,room);join(ws,room,m);return;
    }
    if(m.type==='join-room'){
      const room=rooms.get(String(m.room||'').toUpperCase());
      if(!room)return send(ws,{type:'error',message:'Bu oda koduyla açık bir oda bulunamadı.'});
      join(ws,room,m);return;
    }
    const room=rooms.get(ws.room);if(!room)return;
    const player=room.players.get(ws.id);if(!player)return;
    if(m.type==='move'){
      player.x=clamp(Number(m.x)||0,-60,60);player.z=clamp(Number(m.z)||0,-80,50);player.yaw=Number(m.yaw)||0;
      // Position updates are relayed to everyone in the room.
      broadcast(room,{type:'state',players:Object.fromEntries([...room.players].map(([id,p])=>[id,{id:p.id,name:p.name,team:p.team,x:p.x,z:p.z,yaw:p.yaw}])),foundPages:[...room.foundPages],scores:room.scores});
    }
    if(m.type==='collect-page'){
      const page=Math.floor(Number(m.page));
      if(page>=0&&page<8&&!room.foundPages.has(page)){
        room.foundPages.add(page);room.scores[player.team]++;
        broadcast(room,{type:'page-found',foundPages:[...room.foundPages],scores:room.scores});
        if(room.scores[player.team]>=4)broadcast(room,{type:'team-won',team:player.team});
      }
    }
    if(m.type==='start-game'){room.started=true;broadcast(room,{type:'game-started'})}
  });
  ws.on('close',()=>{
    const code=ws.room,room=rooms.get(code);if(!room)return;
    room.players.delete(ws.id);broadcast(room,{type:'player-left',playerId:ws.id});
    if(room.players.size===0)rooms.delete(code);
  });
});
function join(ws,room,m){
  const team=m.team==='B'?'B':'A';
  const p={id:ws.id,ws,name:String(m.name||'Player').slice(0,18),team,x:0,z:8,yaw:0};
  room.players.set(ws.id,p);ws.room=room.code;
  send(ws,{type:'joined',room:room.code,playerId:ws.id,team,players:Object.fromEntries([...room.players].map(([id,x])=>[id,{id:x.id,name:x.name,team:x.team,x:x.x,z:x.z,yaw:x.yaw}]))});
  broadcast(room,{type:'player-joined',player:{id:p.id,name:p.name,team:p.team,x:p.x,z:p.z,yaw:p.yaw}});
  broadcast(room,snapshot(room));
}
function clamp(n,min,max){return Math.max(min,Math.min(max,n))}
server.listen(PORT,()=>console.log(`Echoes of Night listening on ${PORT}`));
