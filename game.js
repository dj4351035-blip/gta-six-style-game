import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x17134f);
scene.fog = new THREE.FogExp2(0x3a225e, 0.00065);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 3000);

scene.add(new THREE.HemisphereLight(0x829cff, 0x241332, 1.8));
const sun = new THREE.DirectionalLight(0xffa2d7, 3.2);
sun.position.set(-300, 700, -300);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -700; sun.shadow.camera.right = 700;
sun.shadow.camera.top = 700; sun.shadow.camera.bottom = -700;
scene.add(sun);

const WORLD = 1800;
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(WORLD * 2, WORLD * 2),
  new THREE.MeshStandardMaterial({ color: 0x24213b, roughness: 0.92 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const roadMat = new THREE.MeshStandardMaterial({ color: 0x17172d, roughness: 0.82 });
const curbMat = new THREE.MeshStandardMaterial({ color: 0xddd1cb, roughness: 0.7 });
for (let x = -900; x <= 900; x += 180) {
  const road = new THREE.Mesh(new THREE.BoxGeometry(100, 0.08, 2100), roadMat);
  road.position.set(x, 0.05, 0); road.receiveShadow = true; scene.add(road);
  addRoadMarkings(x, true);
}
for (let z = -900; z <= 900; z += 180) {
  const road = new THREE.Mesh(new THREE.BoxGeometry(2100, 0.08, 100), roadMat);
  road.position.set(0, 0.05, z); road.receiveShadow = true; scene.add(road);
  addRoadMarkings(z, false);
}

function addRoadMarkings(pos, vertical) {
  const markMat = new THREE.MeshBasicMaterial({ color: 0x777493 });
  for (let i = -990; i <= 990; i += 45) {
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(vertical ? 2 : 18, vertical ? 18 : 2), markMat);
    mark.rotation.x = -Math.PI / 2;
    mark.position.set(vertical ? pos : i, 0.105, vertical ? i : pos);
    scene.add(mark);
  }
}

const buildingBoxes = [];
const palettes = [0x31235b, 0x25345f, 0x4a285e, 0x1d4261, 0x542845];
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
for (let bx = -810; bx <= 810; bx += 180) {
  for (let bz = -810; bz <= 810; bz += 180) {
    if (Math.abs(bx) < 100 && Math.abs(bz) < 100) continue;
    if ((bx + bz) % 360 === 0) continue;
    const w = 118 + ((bx * 7 + bz * 13) % 38);
    const d = 118 + ((bx * 5 - bz * 9) % 34 + 34) % 34;
    const h = 90 + ((bx * 11 + bz * 17) % 190);
    const building = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({
      color: palettes[Math.abs(bx + bz) % palettes.length], roughness: 0.72, metalness: 0.12
    }));
    building.scale.set(w, h, d);
    building.position.set(bx, h / 2, bz);
    building.castShadow = true; building.receiveShadow = true;
    scene.add(building);
    buildingBoxes.push({ x: bx, z: bz, w: w + 18, d: d + 18 });

    const windowMat = new THREE.MeshBasicMaterial({ color: ((bx + bz) % 2) ? 0xffdc78 : 0x71dfff });
    for (let y = 24; y < h - 10; y += 28) {
      for (let x = -w / 2 + 18; x < w / 2 - 10; x += 24) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), windowMat);
        win.position.set(bx + x, y, bz + d / 2 + 0.55); win.lookAt(camera.position); scene.add(win);
      }
    }
  }
}

function makePalm(x, z) {
  const palm = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.8, 28, 7), new THREE.MeshStandardMaterial({ color: 0x8a5736 }));
  trunk.position.y = 14; trunk.castShadow = true; palm.add(trunk);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x37a35a, roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(4, 23, 5), leafMat);
    leaf.position.y = 30; leaf.rotation.z = Math.PI / 2.7; leaf.rotation.y = i * Math.PI / 4; leaf.translateY(10);
    palm.add(leaf);
  }
  palm.position.set(x, 0, z); scene.add(palm);
}
for (let i = -6; i <= 6; i++) { makePalm(i * 80 + 65, -910); makePalm(i * 80 + 65, 910); }

function makePlayer() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(7, 18, 4, 8), new THREE.MeshStandardMaterial({ color: 0x49b9df, roughness: 0.6 }));
  body.position.y = 17; body.castShadow = true; group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf2b26f }));
  head.position.y = 37; head.castShadow = true; group.add(head);
  const jacket = new THREE.Mesh(new THREE.BoxGeometry(18, 14, 8), new THREE.MeshStandardMaterial({ color: 0xff52bd }));
  jacket.position.set(0, 20, -1); jacket.castShadow = true; group.add(jacket);
  return group;
}
const player = makePlayer(); player.position.set(0, 0, 35); scene.add(player);

function makeCar() {
  const car = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: 0xe84f82, roughness: 0.25, metalness: 0.55 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(42, 10, 78), paint); body.position.y = 10; body.castShadow = true; car.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(34, 14, 38), new THREE.MeshStandardMaterial({ color: 0x17172d, roughness: 0.15, metalness: 0.7 }));
  cabin.position.set(0, 20, -3); cabin.castShadow = true; car.add(cabin);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x090910, roughness: 0.9 });
  [[-23,-24],[23,-24],[-23,24],[23,24]].forEach(([x,z])=>{
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(8,8,6,12), wheelMat);
    wheel.rotation.z = Math.PI/2; wheel.position.set(x,7,z); wheel.castShadow=true; car.add(wheel);
  });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6b0 });
  [-13,13].forEach(x=>{ const lamp=new THREE.Mesh(new THREE.SphereGeometry(3,8,8),headMat);lamp.position.set(x,12,-40);car.add(lamp); });
  car.position.set(70, 0, 35); car.rotation.y = Math.PI; scene.add(car);
  return car;
}
const car = makeCar();

const mission = new THREE.Group();
const marker = new THREE.Mesh(new THREE.CylinderGeometry(38,38,3,32), new THREE.MeshBasicMaterial({ color:0xff55c8, transparent:true, opacity:.7 }));
marker.position.y=.2; mission.add(marker);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(22,38,150,32,1,true), new THREE.MeshBasicMaterial({color:0xff55c8,transparent:true,opacity:.18,side:THREE.DoubleSide}));
beam.position.y=75; mission.add(beam);
mission.position.set(720,0,-540); scene.add(mission);

const keys = {};
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventEventDefault?.(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

let started=false, inCar=false, speed=0, heading=0, money=0, missionComplete=false;
const playerState = { x:0, z:35, heading:0 };

function showMessage(text) {
  const el=document.querySelector('#message'); el.textContent=text; el.classList.add('show'); clearTimeout(showMessage.timer); showMessage.timer=setTimeout(()=>el.classList.remove('show'),1800);
}
function canEnterBuilding(x,z) {
  return buildingBoxes.some(b=>Math.abs(x-b.x)<b.w/2 && Math.abs(z-b.z)<b.d/2);
}

document.querySelector('#startButton').addEventListener('click',()=>{
  started=true; document.querySelector('#startScreen').classList.add('hidden'); showMessage('Get to the pink marker');
});

function update(dt) {
  if(!started) return;
  let forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);
  let turn=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);

  if(inCar) {
    speed += forward * 180 * dt;
    speed *= Math.pow(.988, dt*60);
    speed=Math.max(-120,Math.min(320,speed));
    if(Math.abs(speed)>8) heading += turn * dt * 1.7 * (speed>=0?1:-1);
    const nx=car.position.x-Math.sin(heading)*speed*dt;
    const nz=car.position.z-Math.cos(heading)*speed*dt;
    if(Math.abs(nx)<WORLD*.95 && Math.abs(nz)<WORLD*.95 && !canEnterBuilding(nx,nz)){ car.position.x=nx; car.position.z=nz; }
    car.rotation.y=heading;
  } else {
    const movement=Math.hypot(turn,forward);
    if(movement>0){
      const sx=turn/movement, sz=-forward/movement;
      const run=keys.shift?1.8:1;
      const nx=playerState.x+sx*190*run*dt;
      const nz=playerState.z+sz*190*run*dt;
      if(!canEnterBuilding(nx,nz)){ playerState.x=nx; playerState.z=nz; }
      playerState.heading=Math.atan2(sx,sz);
      player.rotation.y=playerState.heading;
    }
    player.position.set(playerState.x,0,playerState.z);
  }

  if(keys.e){
    keys.e=false;
    if(inCar){ inCar=false; playerState.x=car.position.x+50; playerState.z=car.position.z; player.position.set(playerState.x,0,playerState.z); showMessage('You left the vehicle'); }
    else if(player.position.distanceTo(car.position)<85){ inCar=true; showMessage('SPORTS CLASS — acquired'); }
  }

  const active=inCar?car:player;
  if(!missionComplete && active.position.distanceTo(mission.position)<65){
    missionComplete=true; mission.visible=false; money+=2500;
    document.querySelector('#objectiveText').textContent='Mission complete — Explore the city';
    document.querySelector('#money').textContent=String(money).padStart(6,'0'); showMessage('MISSION PASSED  + $2,500');
  }

  const behind=inCar?12:18;
  const camDistance=inCar?210:155;
  const angle=inCar?heading:playerState.heading;
  const target=active.position;
  const desired=new THREE.Vector3(target.x-Math.sin(angle)*camDistance,target.y+(inCar?95:75),target.z-Math.cos(angle)*camDistance);
  camera.position.lerp(desired,1-Math.pow(.002,dt));
  camera.lookAt(target.x,target.y+behind,target.z);
  document.querySelector('#speed').textContent=Math.round(Math.abs(speed)*.28);
  document.querySelector('#vehicleInfo').classList.toggle('visible',inCar);
  drawMinimap(active);
}

function drawMinimap(active) {
  const c=document.querySelector('#map'), ctx=c.getContext('2d'); ctx.clearRect(0,0,180,180);
  ctx.fillStyle='#17172d';ctx.fillRect(0,0,180,180);
  ctx.strokeStyle='#625e82';ctx.lineWidth=14;
  ctx.beginPath();ctx.moveTo(90,0);ctx.lineTo(90,180);ctx.moveTo(0,90);ctx.lineTo(180,90);ctx.stroke();
  if(!missionComplete){ctx.fillStyle='#ff4fc3';ctx.beginPath();ctx.arc(90+mission.position.x/WORLD*180,90+mission.position.z/WORLD*180,7,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(90+active.position.x/WORLD*180,90+active.position.z/WORLD*180,5,0,Math.PI*2);ctx.fill();
}

let last=performance.now();
function animate(now){
  const dt=Math.min(.033,(now-last)/1000);last=now;
  update(dt); marker.rotation.y += dt*.8;
  renderer.render(scene,camera); requestAnimationFrame(animate);
}

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
requestAnimationFrame(animate);
