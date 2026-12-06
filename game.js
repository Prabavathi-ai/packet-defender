const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const W=800,H=500,SERVER_X=W-46,LANES=[120,190,260,330,400];

// Phrases: add one line per commit. lvl = level index (0 to 4)
const PH=[
  {t:"DROP TABLE users;",bad:true,lvl:0},
  {t:"GET /index.html",bad:false,lvl:0},
  {t:"<script>steal()</script>",bad:true,lvl:0},
  {t:"HTTP 200 OK",bad:false,lvl:0},
  {t:"rm -rf /",bad:true,lvl:0},
  {t:"' OR 1=1 --",bad:true,lvl:1},
  {t:"POST /login",bad:false,lvl:1},
  {t:"PING 8.8.8.8",bad:false,lvl:1},
  {t:"../../etc/passwd",bad:true,lvl:1},
  {t:"SYN FLOOD x9999",bad:true,lvl:1},
  {t:"TLS handshake",bad:false,lvl:2},
  {t:"MALWARE.exe",bad:true,lvl:2},
  {t:"DNS query: example.com",bad:false,lvl:2},
  {t:"KEYLOGGER init",bad:true,lvl:2},
  {t:"ACK",bad:false,lvl:2},
  {t:"Phishing: verify acct",bad:true,lvl:3},
  {t:"Update checksum OK",bad:false,lvl:3},
  {t:"ransom_note.txt",bad:true,lvl:3},
  {t:"VPN keepalive",bad:false,lvl:3},
  {t:"botnet C2 beacon",bad:true,lvl:3},
  {t:"UDP flood 10Gbps",bad:true,lvl:4},
  {t:"Session cookie renew",bad:false,lvl:4},
  {t:"Zero-day payload",bad:true,lvl:4},
  {t:"SSH key auth",bad:false,lvl:4},
  {t:"worm.replicate()",bad:true,lvl:4},
];
const ALL=PH;

const LV=[
 {name:"Boot Camp",target:6,time:60,speed:60,iv:1.8,hint:1,dual:false,zig:0,
  obst:[[330,150,36,90],[520,300,36,90]],dyn:0,
  tip:["Step 1: Click RED-edged packets (harmful) before they reach the server.","Step 2: Let the cyan ones (useful data) pass. Don't block them!"]},
 {name:"Double Trouble",target:10,time:60,speed:75,iv:1.5,hint:1,dual:true,zig:0,
  obst:[[300,100,34,80],[470,310,34,100]],dyn:2,
  tip:["Two harmful packets can arrive at the same time.","Moving NOISE blocks hide packets. Click when they're clear."]},
 {name:"Wave Rider",target:12,time:60,speed:90,iv:1.3,hint:.5,dual:true,zig:1,
  obst:[[260,230,34,110],[560,110,34,100]],dyn:2,
  tip:["Packets now zig-zag. Hints are fading: read the phrase!"]},
 {name:"Blackout",target:14,time:60,speed:105,iv:1.1,hint:0,dual:true,zig:1,
  obst:[[250,100,34,90],[420,300,34,110],[600,180,34,90]],dyn:3,
  tip:["No colour hints anymore. Judge each packet by its phrase."]},
 {name:"Final Firewall",target:18,time:70,speed:120,iv:.95,hint:0,dual:true,zig:1,
  obst:[[240,180,34,100],[400,90,34,80],[400,330,34,100],[600,230,34,100]],dyn:3,
  tip:["Boss wave: max speed, max noise. Defend the server!"]}
];

let st='menu',li=0,score=0,integ=100,kills=0,timeLeft=0,spawnT=0,pk=[],hz=[],fx=[],msg=null,seen=new Set(),combo=0,uid=0;
const ov=document.getElementById('ov'),box=document.getElementById('box');

function show(html){box.innerHTML=html;ov.classList.remove('hide')}
function hide(){ov.classList.add('hide')}

function showMenu(){
  st='menu';
  show(`<h2>PACKET DEFENDER</h2>
  <p>Intercept harmful packets without blocking useful data.</p>
  <p><span class="step">5 levels</span><span class="step">25 phrases</span><span class="step">Click / tap to block</span></p>
  <p>Blocking safe data costs integrity. Harmful packets reaching the server cost more.</p>
  <button class="btn" onclick="intro(0,true)">Start Level 1</button>`);
}
function intro(i,reset){
  if(reset){score=0;seen=new Set()}
  li=i;st='intro';const L=LV[i];
  show(`<h2>Level ${i+1}/5: ${L.name}</h2>
  ${L.tip.map(t=>`<p><span class="step">${t}</span></p>`).join('')}
  <p>Goal: intercept <b>${L.target}</b> harmful packets in <b>${L.time}s</b>.</p>
  <button class="btn" onclick="begin()">Go</button>`);
}
function begin(){
  const L=LV[li];hide();st='play';
  integ=100;kills=0;combo=0;timeLeft=L.time;spawnT=.6;pk=[];fx=[];msg=null;
  hz=[];for(let i=0;i<L.dyn;i++)hz.push({x:200+i*150+Math.random()*60,y:100+Math.random()*250,w:70,h:50,vy:(40+Math.random()*40)*(i%2?1:-1)});
}
function endGame(win){
  st=win?'win':'lose';
  if(win&&li<4){
    show(`<h2>Level ${li+1} cleared!</h2><p>Score: ${Math.round(score)} | Integrity: ${Math.round(integ)}%</p>
    <p>Phrases learned: ${seen.size}/25</p>
    <button class="btn" onclick="intro(${li+1},false)">Next Level</button>`);
  }else if(win){
    show(`<h2>SERVER SECURED!</h2><p>All 5 levels complete.</p><p>Final score: ${Math.round(score)}</p><p>Phrases learned: ${seen.size}/25</p>
    <button class="btn" onclick="intro(0,true)">Play Again</button>`);
  }else{
    show(`<h2>Breach detected</h2><p>${integ<=0?'Server integrity hit 0%.':'Time ran out before the quota.'}</p>
    <p>Score: ${Math.round(score)} | Blocked: ${kills}/${LV[li].target}</p>
    <button class="btn" onclick="intro(${li},false)">Retry Level</button>
    <button class="btn alt" onclick="intro(0,true)">Restart Game</button>`);
  }
}
document.getElementById('restart').onclick=()=>intro(0,true);

function pick(bad){
  let pool=ALL.filter(p=>p.lvl<=li&&p.bad===bad);
  if(!pool.length)pool=ALL.filter(p=>p.lvl<=li);
  const cur=pool.filter(p=>p.lvl===li);
  if(cur.length&&Math.random()<.65)pool=cur;
  return pool[Math.floor(Math.random()*pool.length)];
}
function spawnOne(bad,lane){
  const p=pick(bad);ctx.font='13px monospace';
  const w=ctx.measureText(p.t).width+22;
  const L=LV[li];
  pk.push({id:uid++,p,x:-w,y:LANES[lane],w,h:28,vx:L.speed*(.85+Math.random()*.3),ph:Math.random()*6,zig:L.zig});
  seen.add(p.t);
}
function spawn(){
  const L=LV[li];
  const lanes=[0,1,2,3,4].sort(()=>Math.random()-.5);
  if(L.dual&&Math.random()<.4){spawnOne(true,lanes[0]);spawnOne(true,lanes[1])}
  else spawnOne(Math.random()<.45,lanes[0]);
}
function blocked(x,y){
  const L=LV[li];
  for(const o of L.obst)if(x>=o[0]&&x<=o[0]+o[2]&&y>=o[1]&&y<=o[1]+o[3])return true;
  for(const h of hz)if(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h)return true;
  return false;
}
function flash(t,c){msg={t,c,life:1.2}}
function click(e){
  if(st!=='play')return;
  const r=cv.getBoundingClientRect();
  const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
  if(blocked(x,y))return;
  for(let i=pk.length-1;i>=0;i--){
    const k=pk[i];
    const ky=k.y+(k.zig?Math.sin(k.ph+k.x/60)*28:0);
    if(x>=k.x&&x<=k.x+k.w&&y>=ky-k.h/2&&y<=ky+k.h/2){
      if(k.p.bad){combo++;kills++;score+=10+Math.min(combo,10);flash('Intercepted +'+(10+Math.min(combo,10)),'#ff7a8f');burst(k.x+k.w/2,ky,'#ff4d6d')}
      else{combo=0;integ-=12;score=Math.max(0,score-10);flash('Blocked useful data! -12%','#ffd24d');burst(k.x+k.w/2,ky,'#ffd24d')}
      pk.splice(i,1);return;
    }
  }
}
cv.addEventListener('pointerdown',click);
function burst(x,y,c){for(let i=0;i<14;i++)fx.push({x,y,vx:(Math.random()-.5)*220,vy:(Math.random()-.5)*220,l:.5,c})}

function update(dt){
  if(st!=='play')return;
  const L=LV[li];
  timeLeft-=dt;
  spawnT-=dt;if(spawnT<=0){spawn();spawnT=L.iv*(.8+Math.random()*.4)}
  for(const h of hz){h.y+=h.vy*dt;if(h.y<80||h.y+h.h>H-20)h.vy*=-1}
  for(let i=pk.length-1;i>=0;i--){
    const k=pk[i];k.x+=k.vx*dt;
    if(k.x>=SERVER_X-k.w+10){
      if(k.p.bad){integ-=15;combo=0;flash('Harmful packet hit the server! -15%','#ff4d6d')}
      else{score+=5}
      pk.splice(i,1);
    }
  }
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.x+=f.vx*dt;f.y+=f.vy*dt;f.l-=dt;if(f.l<=0)fx.splice(i,1)}
  if(msg){msg.life-=dt;if(msg.life<=0)msg=null}
  if(integ<=0){integ=0;endGame(false)}
  else if(kills>=L.target){score+=Math.round(timeLeft)*2+Math.round(integ);endGame(true)}
  else if(timeLeft<=0){timeLeft=0;endGame(false)}
}

function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w,h,r):ctx.rect(x,y,w,h)}
function draw(){
  const L=LV[li];
  ctx.clearRect(0,0,W,H);
  ctx.strokeStyle='#15213b';ctx.lineWidth=1;
  for(const y of LANES){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(SERVER_X,y);ctx.stroke()}
  ctx.fillStyle='#10264a';ctx.fillRect(SERVER_X,70,W-SERVER_X,H-80);
  ctx.strokeStyle=integ>40?'#35e0ff':'#ff4d6d';ctx.strokeRect(SERVER_X,70,W-SERVER_X,H-80);
  ctx.save();ctx.translate(SERVER_X+23,H/2+10);ctx.rotate(-Math.PI/2);ctx.fillStyle='#35e0ff';ctx.font='bold 14px monospace';ctx.textAlign='center';ctx.fillText('SERVER',0,0);ctx.restore();
  ctx.textAlign='left';ctx.font='13px monospace';
  for(const k of pk){
    const y=k.y+(k.zig?Math.sin(k.ph+k.x/60)*28:0);
    let fill='#1c2a44',edge='#4a6197';
    if(L.hint>=1){fill=k.p.bad?'#3a1620':'#12323a';edge=k.p.bad?'#ff4d6d':'#35e0ff'}
    rr(k.x,y-k.h/2,k.w,k.h,7);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#e8f1ff';ctx.fillText(k.p.t,k.x+11,y+4);
    if(L.hint>0&&L.hint<1&&k.p.bad){ctx.fillStyle='#ff4d6d';ctx.beginPath();ctx.arc(k.x+k.w-6,y-k.h/2+6,3,0,7);ctx.fill()}
  }
  for(const o of L.obst){ctx.fillStyle='#2a3350';ctx.fillRect(o[0],o[1],o[2],o[3]);ctx.strokeStyle='#4b5a85';ctx.strokeRect(o[0],o[1],o[2],o[3])}
  for(const h of hz){ctx.fillStyle='rgba(255,170,40,.92)';ctx.fillRect(h.x,h.y,h.w,h.h);ctx.fillStyle='#2a1800';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText('NOISE',h.x+h.w/2,h.y+h.h/2+4);ctx.textAlign='left'}
  for(const f of fx){ctx.globalAlpha=Math.max(f.l*2,0);ctx.fillStyle=f.c;ctx.fillRect(f.x,f.y,4,4)}
  ctx.globalAlpha=1;
  ctx.fillStyle='#0f1930';ctx.fillRect(0,0,W,56);
  ctx.fillStyle='#d8e6ff';ctx.font='bold 14px monospace';
  ctx.fillText(`LEVEL ${li+1}/5  ${L.name}`,14,22);
  ctx.fillText(`SCORE ${Math.round(score)}`,14,44);
  ctx.fillText(`BLOCKED ${kills}/${L.target}`,230,22);
  ctx.fillText(`PHRASES ${seen.size}/25`,230,44);
  ctx.fillText(`TIME ${Math.max(0,Math.ceil(timeLeft))}s`,420,22);
  ctx.fillText(`COMBO x${combo}`,420,44);
  ctx.fillText('INTEGRITY',600,22);
  ctx.fillStyle='#1d2b4a';ctx.fillRect(600,30,180,14);
  ctx.fillStyle=integ>50?'#4dff9a':integ>25?'#ffd24d':'#ff4d6d';ctx.fillRect(600,30,180*Math.max(0,integ)/100,14);
  if(msg){ctx.globalAlpha=Math.min(1,msg.life*2);ctx.fillStyle=msg.c;ctx.font='bold 16px monospace';ctx.textAlign='center';ctx.fillText(msg.t,W/2,H-16);ctx.textAlign='left';ctx.globalAlpha=1}
}
let last=performance.now();
function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;update(dt);draw();requestAnimationFrame(loop)}
showMenu();requestAnimationFrame(loop);