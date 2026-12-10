import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

// A fresh, original coastal-city treatment: warm sunset, humid haze, dense streets,
// palms, a detailed sports coupe, and a compact diegetic-style HUD.
const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc88478, 900, 3000);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 4000);

// Procedural sky gradient avoids external art assets and gives the city a sunset horizon.
const sky = new THREE.Mesh(new THREE.SphereGeometry(3600, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide,
  vertexShader: 'varying vec3 vWorld; void main(){ vec4 p=modelMatrix*vec4(position,1.0); vWorld=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader: 'varying vec3 vWorld; void main(){ float h=normalize(vWorld).y; vec3 horizon=vec3(0.94,0.48,0.39); vec3 mid=vec3(0.34,0.32,0.55); vec3 top=vec3(0.09,0.16,0.34); vec3 c=mix(horizon,mid,smoothstep(-0.08,0.32,h)); c=mix(c,top,smoothstep(0.28,0.88,h)); gl_FragColor=vec4(c,1.0); }'
}));
scene.add(sky);

scene.add(new THREE.HemisphereLight(0xffd5bd, 0x273148, 1.65));
const sunLight = new THREE.DirectionalLight(0xffb184, 3.1);
sunLight.position.set(-650, 520, -950); sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -950; sunLight.shadow.camera.right = 950;
sunLight.shadow.camera.top = 950; sunLight.shadow.camera.bottom = -950;
sunLight.shadow.bias = -0.00015; scene.add(sunLight);
const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(82, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffd4a0, fog: false }));
sunDisc.position.set(-1250, 500, -2100); scene.add(sunDisc);

const WORLD = 1800;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD * 2, WORLD * 2), new THREE.MeshStandardMaterial({ color: 0x77706c, roughness: 0.96 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

// Ocean, pale sand, and a coastal boulevard give the grid a recognizable island-city edge.
const ocean = new THREE.Mesh(new THREE.PlaneGeometry(5000, 1100), new THREE.MeshStandardMaterial({ color: 0x286b83, roughness: 0.26, metalness: 0.2 }));
ocean.rotation.x = -Math.PI / 2; ocean.position.set(0, -0.1, -1580); scene.add(ocean);
const beach = new THREE.Mesh(new THREE.PlaneGeometry(3700, 150), new THREE.MeshStandardMaterial({ color: 0xd4b68d, roughness: 0.96 }));
beach.rotation.x = -Math.PI / 2; beach.position.set(0, 0.015, -1035); scene.add(beach);

const roadMat = new THREE.MeshStandardMaterial({ color: 0x292a32, roughness: 0.88 });
const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xa59a8a, roughness: 0.95 });
const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe7d8b6 });
for (let x = -900; x <= 900; x += 180) {
  const road = new THREE.Mesh(new THREE.BoxGeometry(104, 0.12, 2100), roadMat);
  road.position.set(x, 0.04, -20); road.receiveShadow = true; scene.add(road);
  // Crosswalks make intersections legible at street level.
  for (let side of [-1, 1]) for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(5, 0.025, 22), stripeMat);
    stripe.position.set(x + i * 10, 0.12, side * 57); scene.add(stripe);
  }
  for (let z = -990; z <= 950; z += 45) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2, 0.025, 18), stripeMat);
    dash.position.set(x, 0.115, z); scene.add(dash);
  }
  for (let side of [-1,1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(5, 0.25, 2050), sidewalkMat);
    curb.position.set(x + side * 55, 0.12, -20); scene.add(curb);
  }
}
for (let z = -900; z <= 900; z += 180) {
  const road = new THREE.Mesh(new THREE.BoxGeometry(2100, 0.12, 104), roadMat);
  road.position.set(0, 0.04, z); road.receiveShadow = true; scene.add(road);
  for (let i = -3; i <= 3; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(22, 0.025, 5), stripeMat);
    dash.position.set(i * 10, 0.115, z); scene.add(dash);
  }
  for (let side of [-1,1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(2050, 0.25, 5), sidewalkMat);
    curb.position.set(0, 0.12, z + side * 55); scene.add(curb);
  }
}

// Reusable handmade facade maps add facade rhythm without downloaded assets.
function facadeTexture(seed, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0,0,256,256);
  g.fillStyle = 'rgba(20,24,39,.32)'; g.fillRect(0,0,256,12); g.fillRect(0,244,256,12);
  for (let y=20; y<238; y+=30) for (let x=15; x<250; x+=34) {
    const lit = ((Math.floor(x/34)*7 + Math.floor(y/30)*11 + seed) % 8) < 4;
    g.fillStyle = lit ? (seed%2 ? '#f3c77d' : '#f5d49a') : '#354253';
    g.fillRect(x,y,20,13); g.fillStyle='rgba(255,255,255,.14)';g.fillRect(x,y,20,2);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy=4; return tex;
}
const facades = [facadeTexture(1,'#77685f'), facadeTexture(2,'#53636a'), facadeTexture(3,'#846b68'), facadeTexture(4,'#59616b'), facadeTexture(5,'#786f61')];
const buildingBoxes = [];
const buildingMaterials = facades.map(map => new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0.04 }));
const boxGeo = new THREE.BoxGeometry(1,1,1);
let seed=8675309; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
for (let bx=-810; bx<=810; bx+=180) for (let bz=-810; bz<=810; bz+=180) {
  if ((bx+bz)%360===0) continue;
  const bw=106+rand()*28, bd=106+rand()*28, bh=70+rand()*205;
  const building = new THREE.Mesh(boxGeo, buildingMaterials[Math.floor(rand()*buildingMaterials.length)]);
  building.scale.set(bw,bh,bd); building.position.set(bx,bh/2,bz); building.castShadow=true;building.receiveShadow=true;scene.add(building);
  buildingBoxes.push({x:bx,z:bz,w:bw+15,d:bd+15});
  // Rooftop water tanks / HVAC boxes break up the skyline.
  for(let n=0;n<1+Math.floor(rand()*3);n++){
    const unit=new THREE.Mesh(new THREE.BoxGeometry(12+rand()*12,7+rand()*8,12+rand()*12),new THREE.MeshStandardMaterial({color:0x55545a,roughness:.8}));
    unit.position.set(bx+(rand()-.5)*bw*.65,bh+5,bz+(rand()-.5)*bd*.65);unit.castShadow=true;scene.add(unit);
  }
  // Occasional rooftop signs and warm neon accents.
  if(rand()>.52){
    const sign=new THREE.Mesh(new THREE.BoxGeometry(30,12,2),new THREE.MeshBasicMaterial({color:rand()>.5?0xf36c89:0x64d6d3}));
    sign.position.set(bx,bh+10,bz+bd/2+1);scene.add(sign);
  }
}

const palmTrunkMat=new THREE.MeshStandardMaterial({color:0x79543b,roughness:1});
const palmLeafMat=new THREE.MeshStandardMaterial({color:0x3e7354,roughness:.9,side:THREE.DoubleSide});
function makePalm(x,z,scale=1){
  const group=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(1.8*scale,3*scale,24*scale,7),palmTrunkMat);trunk.position.y=12*scale;trunk.castShadow=true;group.add(trunk);
  for(let i=0;i<9;i++){
    const leaf=new THREE.Mesh(new THREE.ConeGeometry(3.2*scale,20*scale,5),palmLeafMat);
    leaf.position.y=25*scale;leaf.rotation.z=Math.PI/2.5;leaf.rotation.y=i*Math.PI*2/9;leaf.translateY(8*scale);group.add(leaf);
  }
  group.position.set(x,0,z);scene.add(group);
}
for(let i=-13;i<=13;i++) { makePalm(i*105+42,-965,.9); if(i%2===0)makePalm(i*110+35,-1080,1.08); }
for(let x=-810;x<=810;x+=180) for(let z=-810;z<=810;z+=180) {
  if(rand()>.57) makePalm(x+(rand()-.5)*85,z+(rand()-.5)*85,.65+rand()*.28);
}

// Warm street lamps, emissive but restrained so the sunset remains the key light.
const lampMat=new THREE.MeshStandardMaterial({color:0x333943,metalness:.65,roughness:.45});
const bulbMat=new THREE.MeshBasicMaterial({color:0xffd59a});
for(let x=-900;x<=900;x+=180) for(let z=-900;z<=900;z+=360){
  for(let side of [-1,1]){
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(1,1.5,23,7),lampMat);pole.position.set(x+side*64,11.5,z+35);scene.add(pole);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(9,1,1),lampMat);arm.position.set(x+side*60,22,z+35);scene.add(arm);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(2.2,8,6),bulbMat);bulb.position.set(x+side*56,21.5,z+35);scene.add(bulb);
  }
}

function makePlayer(){
  const g=new THREE.Group();
  const pants=new THREE.Mesh(new THREE.CapsuleGeometry(5,12,3,7),new THREE.MeshStandardMaterial({color:0x273342,roughness:.85}));pants.position.set(0,10,0);pants.castShadow=true;g.add(pants);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(7,15,4,8),new THREE.MeshStandardMaterial({color:0xd9d1c2,roughness:.8}));torso.position.y=25;torso.castShadow=true;g.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(6.5,14,10),new THREE.MeshStandardMaterial({color:0xb97855,roughness:.8}));head.position.y=42;head.castShadow=true;g.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(6.7,12,7,0,Math.PI*2,0,Math.PI*.48),new THREE.MeshStandardMaterial({color:0x27201f}));hair.position.y=44;g.add(hair);
  return g;
}
const player=makePlayer();player.position.set(0,0,35);scene.add(player);

function makeCar(){
  const g=new THREE.Group();
  const paint=new THREE.MeshPhysicalMaterial({color:0xc95143,roughness:.22,metalness:.5,clearcoat:1,clearcoatRoughness:.16});
  const body=new THREE.Mesh(new THREE.BoxGeometry(42,11,80),paint);body.position.y=11;body.castShadow=true;g.add(body);
  const hood=new THREE.Mesh(new THREE.BoxGeometry(38,5,24),paint);hood.position.set(0,16,-25);g.add(hood);
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(33,14,38),new THREE.MeshPhysicalMaterial({color:0x26343a,roughness:.16,metalness:.5,transparent:true,opacity:.88}));cabin.position.set(0,21,2);cabin.castShadow=true;g.add(cabin);
  const bumperMat=new THREE.MeshStandardMaterial({color:0x24252a,metalness:.55,roughness:.4});
  for(const z of [-41,41]){const bumper=new THREE.Mesh(new THREE.BoxGeometry(44,4,3),bumperMat);bumper.position.set(0,7,z);g.add(bumper);}
  const tireMat=new THREE.MeshStandardMaterial({color:0x171719,roughness:.93});
  const rimMat=new THREE.MeshStandardMaterial({color:0xc2b9a2,metalness:.75,roughness:.28});
  const wheels=[];
  for(const [x,z] of [[-22,-25],[22,-25],[-22,25],[22,25]]){
    const wheel=new THREE.Group();const tire=new THREE.Mesh(new THREE.CylinderGeometry(8,8,6,16),tireMat);tire.rotation.z=Math.PI/2;tire.castShadow=true;wheel.add(tire);
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(4.5,4.5,6.4,12),rimMat);rim.rotation.z=Math.PI/2;wheel.add(rim);wheel.position.set(x,8,z);g.add(wheel);wheels.push(wheel);
  }
  const headMat=new THREE.MeshBasicMaterial({color:0xffe6bd});
  for(const x of [-14,14]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(9,3,1),headMat);lamp.position.set(x,13,-40.5);g.add(lamp);}
  const tailMat=new THREE.MeshBasicMaterial({color:0xff4a40});
  for(const x of [-14,14]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(9,3,1),tailMat);lamp.position.set(x,13,40.5);g.add(lamp);}
  g.position.set(70,0,35);g.rotation.y=Math.PI;scene.add(g);g.userData.wheels=wheels;return g;
}
const car=makeCar();

const mission=new THREE.Group();
const ring=new THREE.Mesh(new THREE.TorusGeometry(30,2,8,48),new THREE.MeshBasicMaterial({color:0xffd07b}));ring.rotation.x=Math.PI/2;ring.position.y=2;mission.add(ring);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(16,30,125,24,1,true),new THREE.MeshBasicMaterial({color:0xffb46e,transparent:true,opacity:.15,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=63;mission.add(beam);
mission.position.set(720,0,-540);scene.add(mission);

const keys={};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
let started=false,inCar=false,speed=0,heading=0,money=0,missionComplete=false;
const playerState={x:0,z:35,heading:0};
function showMessage(text){const el=document.querySelector('#message');el.textContent=text;el.classList.add('show');clearTimeout(showMessage.timer);showMessage.timer=setTimeout(()=>el.classList.remove('show'),2100);}
function collides(x,z,r=20){return buildingBoxes.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);}
function onScreenStart(){started=true;document.querySelector('#startScreen').classList.add('hidden');showMessage('Head for the coastal marker');}
document.querySelector('#startButton').addEventListener('click',onScreenStart);

function update(dt){
  if(!started)return;
  const forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);
  const turn=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
  if(inCar){
    speed+=forward*205*dt;speed*=Math.pow(.985,dt*60);speed=THREE.MathUtils.clamp(speed,-125,370);
    if(Math.abs(speed)>5)heading+=turn*dt*1.65*(speed>=0?1:-1);
    const nx=car.position.x-Math.sin(heading)*speed*dt,nz=car.position.z-Math.cos(heading)*speed*dt;
    if(Math.abs(nx)<WORLD*.96&&Math.abs(nz)<WORLD*.96&&!collides(nx,nz,27)){car.position.x=nx;car.position.z=nz;}
    car.rotation.y=heading;for(const wheel of car.userData.wheels)wheel.rotation.x-=speed*dt/8;
  }else{
    const len=Math.hypot(turn,forward);
    if(len){const nx=playerState.x+turn/len*190*(keys.shift?1.65:1)*dt,nz=playerState.z-forward/len*190*(keys.shift?1.65:1)*dt;
      if(!collides(nx,nz,10)){playerState.x=nx;playerState.z=nz;}
      playerState.heading=Math.atan2(turn,-forward);player.rotation.y=playerState.heading;
    }
    player.position.set(playerState.x,0,playerState.z);
  }
  if(keys.e){keys.e=false;if(inCar){inCar=false;playerState.x=car.position.x+48;playerState.z=car.position.z;player.position.set(playerState.x,0,playerState.z);showMessage('Back on foot');}
    else if(player.position.distanceTo(car.position)<88){inCar=true;showMessage('Vehicle entered');}}
  const active=inCar?car:player;
  if(!missionComplete&&active.position.distanceTo(mission.position)<68){missionComplete=true;mission.visible=false;money+=2500;document.querySelector('#objectiveText').textContent='First run complete — roam the coast';document.querySelector('#money').textContent=String(money).padStart(6,'0');showMessage('OBJECTIVE COMPLETE   +$2,500');}
  const angle=inCar?heading:playerState.heading, distance=inCar?235:175;
  const desired=new THREE.Vector3(active.position.x-Math.sin(angle)*distance,active.position.y+(inCar?105:82),active.position.z-Math.cos(angle)*distance);
  camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(active.position.x,active.position.y+(inCar?17:25),active.position.z);
  document.querySelector('#speed').textContent=Math.round(Math.abs(speed)*.28);document.querySelector('#vehicleInfo').classList.toggle('visible',inCar);
  drawMinimap(active);
}
function drawMinimap(active){
  const c=document.querySelector('#map'),ctx=c.getContext('2d');ctx.clearRect(0,0,180,180);ctx.fillStyle='#252a31';ctx.fillRect(0,0,180,180);
  const pos=(v)=>90+(v/WORLD)*90;
  ctx.strokeStyle='#696b68';ctx.lineWidth=7;ctx.beginPath();for(let i=-900;i<=900;i+=180){ctx.moveTo(pos(i),0);ctx.lineTo(pos(i),180);ctx.moveTo(0,pos(i));ctx.lineTo(180,pos(i));}ctx.stroke();
  if(!missionComplete){ctx.fillStyle='#ffd07b';ctx.beginPath();ctx.arc(pos(mission.position.x),pos(mission.position.z),5,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(pos(active.position.x),pos(active.position.z),4,0,Math.PI*2);ctx.fill();
}
let last=performance.now();
function animate(now){const dt=Math.min(.033,(now-last)/1000);last=now;update(dt);ring.rotation.z+=dt*.35;beam.material.opacity=.12+Math.sin(now*.002)*.035;renderer.render(scene,camera);requestAnimationFrame(animate);}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.setSize(innerWidth,innerHeight);});
requestAnimationFrame(animate);
