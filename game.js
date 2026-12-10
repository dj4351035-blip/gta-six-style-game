const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const mapCanvas = document.getElementById('map');
const map = mapCanvas.getContext('2d');

let w = 0, h = 0, dpr = 1;
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = innerWidth; h = innerHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
addEventListener('resize', resize); resize();

const keys = {};
addEventListener('keydown', e => { keys[e.key.toLowerCity?.() || e.key.toLowerCase()] = true; });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

const world = { width: 2600, height: 2600 };
const player = { x: 1300, y: 1300, angle: 0, radius: 15, speed: 0, inCar: false };
const car = { x: 1370, y: 1300, angle: 0, speed: 0, radius: 26 };
const mission = { x: 2050, y: 650, complete: false };
let camera = { x: 0, y: 0 };
let started = false;
let money = 0;

const buildings = [];
for (let bx = 120; bx < world.width - 120; bx += 230) {
  for (let by = 120; by < world.height - 120; by += 230) {
    if ((bx > 1180 && bx < 1420) || (by > 1180 && by < 1420)) continue;
    const size = 130 + ((bx * 7 + by * 13) % 55);
    buildings.push({ x: bx, y: by, w: size, h: size, color: ((bx + by) % 460) ? '#31235b' : '#25345f' });
  }
}

function roadRect(rx, ry, rw, rh) {
  ctx.fillStyle = '#17172d'; ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = '#75709a'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = rx + 30; x < rx + rw; x += 70) { ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); }
  ctx.setLineDash([18, 28]); ctx.strokeStyle = '#4b4966'; ctx.stroke(); ctx.setLineDash([]);
}

function dist(a,b) { return Math.hypot(a.x-b.x,a.y-b.y); }
function showMessage(text) {
  const el = document.getElementById('message'); el.textContent=text; el.classList.add('show');
  clearTimeout(showMessage.timer); showMessage.timer=setTimeout(()=>el.classList.remove('show'),1800);
}

function update(dt) {
  if (!started) return;
  const active = player.inCar ? car : player;
  let dx = 0, dy = 0;
  if (keys.w || keys.arrowup) dy -= 1;
  if (keys.s || keys.arrowdown) dy += 1;
  if (keys.a || keys.arrowleft) dx -= 1;
  if (keys.d || keys.arrowright) dx += 1;
  const len = Math.hypot(dx,dy);
  if (len) { dx /= len; dy /= len; }

  if (player.inCar) {
    const accel = (keys.w || keys.arrowup) ? 420 : (keys.s || keys.arrowdown) ? -280 : 0;
    car.speed += (accel - car.speed * 0.9) * dt;
    car.speed = Math.max(-180, Math.min(520, car.speed));
    if (dx) car.angle += dx * dt * 1.7 * Math.min(1, Math.abs(car.speed)/100);
    car.x += Math.sin(car.angle) * car.speed * dt;
    car.y -= Math.cos(car.angle) * car.speed * dt;
    car.x = Math.max(40, Math.min(world.width-40, car.x));
    car.y = Math.max(40, Math.min(world.height-40, car.y));
  } else {
    const sprint = keys.shift ? 1.75 : 1;
    player.x += dx * 220 * sprint * dt;
    player.y += dy * 220 * sprint * dt;
    if (len) player.angle = Math.atan2(dy,dx);
    player.x = Math.max(20, Math.min(world.width-20, player.x));
    player.y = Math.max(20, Math.min(world.height-20, player.y));
  }

  if (keys.e) {
    keys.e = false;
    if (player.inCar) {
      player.inCar=false; player.x=car.x+35; player.y=car.y+35; showMessage('You left the vehicle');
    } else if (dist(player,car)<75) {
      player.inCar=true; showMessage('SPORTS CLASS — acquired');
    }
  }

  if (!mission.complete && dist(active, mission)<55) {
    mission.complete=true; money += 2500;
    document.getElementById('objectiveText').textContent='Mission complete — Explore the city';
    document.getElementById('money').textContent=String(money).padStart(6,'0');
    showMessage('MISSION PASSED  + $2,500');
  }

  const targetX = active.x - w/2, targetY = active.y - h/2;
  camera.x += (targetX-camera.x)*Math.min(1,dt*4);
  camera.y += (targetY-camera.y)*Math.min(1,dt*4);
  camera.x = Math.max(0,Math.min(world.width-w,camera.x));
  camera.y = Math.max(0,Math.min(world.height-h,camera.y));

  document.getElementById('speed').textContent=player.inCar?Math.round(Math.abs(car.speed)/7):0;
  document.getElementById('vehicleInfo').classList.toggle('visible',player.inCar);
}

function drawBuilding(b) {
  ctx.fillStyle='rgba(0,0,0,.28)'; ctx.fillRect(b.x+12,b.y+12,b.w,b.h);
  ctx.fillStyle=b.color; ctx.fillRect(b.x,b.y,b.w,b.h);
  ctx.strokeStyle='#7463a5'; ctx.lineWidth=3; ctx.strokeRect(b.x,b.y,b.w,b.h);
  ctx.fillStyle='#ffd66b';
  for(let wy=b.y+18;wy<b.y+b.h-10;wy+=28) for(let wx=b.x+18;wx<b.x+b.w-10;wx+=28) {
    if(((wx+wy)%55)>35) ctx.fillRect(wx,wy,13,7);
  }
}

function drawPerson(p) {
  ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.angle);
  ctx.fillStyle='#ff56bd'; ctx.beginPath(); ctx.arc(0,-7,8,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#f4b36d'; ctx.beginPath(); ctx.arc(0,-16,6,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle='#53c7ff'; ctx.lineWidth=6; ctx.beginPath(); ctx.moveTo(-5,0);ctx.lineTo(-9,10);ctx.moveTo(5,0);ctx.lineTo(9,10);ctx.stroke();
  ctx.restore();
}

function drawCar(c) {
  ctx.save(); ctx.translate(c.x,c.y); ctx.rotate(c.angle);
  ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fillRect(-29,-43,58,82);
  ctx.fillStyle='#e24f78'; ctx.fillRect(-25,-40,50,76); ctx.strokeStyle='#ffb1ca'; ctx.lineWidth=3; ctx.strokeRect(-25,-40,50,76);
  ctx.fillStyle='#16162d'; ctx.fillRect(-19,-24,38,25);
  ctx.fillStyle='#111'; ctx.fillRect(-31,-28,7,18); ctx.fillRect(24,-28,7,18); ctx.fillRect(-31,13,7,18); ctx.fillRect(24,13,7,18);
  ctx.fillStyle='#fff6b0'; ctx.fillRect(-17,-43,10,5); ctx.fillRect(7,-43,10,5);
  ctx.restore();
}

function drawMinimap() {
  map.clearRect(0,0,180,180); map.fillStyle='#17172d'; map.fillRect(0,0,180,180);
  map.strokeStyle='#625e82'; map.lineWidth=15;
  map.beginPath(); map.moveTo(90,0);map.lineTo(90,180);map.moveTo(0,90);map.lineTo(180,90);map.stroke();
  const mx = x => x/world.width*180, my=y=>y/world.height*180;
  if(!mission.complete){map.fillStyle='#ff4fc3';map.beginPath();map.arc(mx(mission.x),my(mission.y),7,0,Math.PI*2);map.fill();}
  const active=player.inCar?car:player;
  map.fillStyle='white';map.beginPath();map.arc(mx(active.x),my(active.y),5,0,Math.PI*2);map.fill();
}

function draw() {
  ctx.clearRect(0,0,w,h);
  const sky=ctx.createLinearGradient(0,0,0,h); sky.addColorStop(0,'#17134f');sky.addColorStop(.6,'#9e4b91');sky.addColorStop(1,'#351a46'); ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  ctx.save(); ctx.translate(-camera.x,-camera.y);
  ctx.fillStyle='#26243e'; ctx.fillRect(0,0,world.width,world.height);
  for(let x=0;x<world.width;x+=230) roadRect(x,0,100,world.height);
  for(let y=0;y<world.height;y+=230) roadRect(0,y,world.width,100);
  buildings.forEach(drawBuilding);

  if(!mission.complete){
    ctx.save();ctx.translate(mission.x,mission.y);
    ctx.fillStyle='rgba(255,79,195,.25)';ctx.beginPath();ctx.ellipse(0,8,42,20,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ff62c8';ctx.beginPath();ctx.moveTo(0,-75);ctx.lineTo(-28,-20);ctx.lineTo(28,-20);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  drawCar(car);
  if(!player.inCar) drawPerson(player); else { player.x=car.x;player.y=car.y; }
  ctx.restore();
  drawMinimap();
}

let last=performance.now();
function loop(now){ const dt=Math.min(.033,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop); }
requestAnimationFrame(loop);

document.getElementById('startButton').addEventListener('click',()=>{
  started=true; document.getElementById('startScreen').classList.add('hidden'); showMessage('Get to the pink marker');
});
