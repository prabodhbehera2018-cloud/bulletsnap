import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;

export function createCinematic(container, onProgress) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({alpha: true, antialias: devicePixelRatio < 2, powerPreference: 'high-performance'}); }
  catch { container.classList.add('no-webgl'); return {dispose() {}}; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setClearColor(0x0d1519, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.4;
  container.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'A three-dimensional camera. Scroll to look through a scope, follow the bullet, and shatter the lens in slow motion.');
  renderer.domElement.setAttribute('role', 'img');
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0c2027, .025);
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 80);
  camera.position.set(0, .6, 10.6);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = new RoomEnvironment();
  const envMap = pmrem.fromScene(environment, .04);
  scene.environment = envMap.texture;
  environment.dispose(); pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xbdeaff, 0x08161e, 2.4));
  const key = new THREE.DirectionalLight(0xf5f9ff, 5); key.position.set(-4, 6, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0x4d9fcb, 4); fill.position.set(4, 1, 3); scene.add(fill);
  const edge = new THREE.PointLight(0xff592e, 24, 12); edge.position.set(-4, .8, 1); scene.add(edge);
  const black = new THREE.MeshStandardMaterial({color: 0x11151a, metalness: .72, roughness: .27, envMapIntensity: .6});
  const rubber = new THREE.MeshStandardMaterial({color: 0x17191a, metalness: .18, roughness: .7});
  const silver = new THREE.MeshStandardMaterial({color: 0xb5b8b9, metalness: .96, roughness: .24});
  const graphite = new THREE.MeshStandardMaterial({color: 0x21272b, metalness: .75, roughness: .31, envMapIntensity: .65});
  const red = new THREE.MeshStandardMaterial({color: 0xf23d26, metalness: .3, roughness: .4});
  const glass = new THREE.MeshPhysicalMaterial({color: 0x031a2c, metalness: .35, roughness: .08, clearcoat: 1, clearcoatRoughness: .05, iridescence: .7, iridescenceIOR: 1.6, envMapIntensity: .65});
  const rig = new THREE.Group(); scene.add(rig);
  function roundedBox(w, h, d, material, radius = .12) {
    const shape = new THREE.Shape(); const x = -w / 2, y = -h / 2, r = radius;
    shape.moveTo(x+r,y); shape.lineTo(x+w-r,y); shape.quadraticCurveTo(x+w,y,x+w,y+r); shape.lineTo(x+w,y+h-r); shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h); shape.lineTo(x+r,y+h); shape.quadraticCurveTo(x,y+h,x,y+h-r); shape.lineTo(x,y+r); shape.quadraticCurveTo(x,y,x+r,y);
    const geo = new THREE.ExtrudeGeometry(shape,{depth: d, bevelEnabled: true, bevelSegments: 3, steps:1, bevelSize:.045, bevelThickness:.045, curveSegments:5}); geo.translate(0,0,-d/2);
    return new THREE.Mesh(geo, material);
  }
  const body = roundedBox(3.65,2.22,1.12,black); body.position.z=-.5; rig.add(body);
  const frontPlate = roundedBox(3.6, 1.94, .08, graphite); frontPlate.position.z=.1; rig.add(frontPlate);
  const topPlate = roundedBox(3.66,.3,1.14,silver,.05); topPlate.position.set(0,1.01,-.5); rig.add(topPlate);
  const grip = roundedBox(.72,1.82,.65,rubber,.18); grip.position.set(1.46,-.05,.22); rig.add(grip);
  const gripTop = roundedBox(.66,.28,.67,black,.07); gripTop.position.set(1.47,.89,.22); rig.add(gripTop);
  function cylinder(radius, depth, z, material = black, target = rig) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,depth,80),material); mesh.rotation.x=Math.PI/2; mesh.position.z=z; target.add(mesh); return mesh;
  }
  cylinder(1.06,.2,.25,silver);
  cylinder(1.01,.2,.43,black);
  cylinder(.98,.5,.72,graphite);
  cylinder(.95,.35,1.08,rubber);
  cylinder(.91,.16,1.33,silver);
  cylinder(.9,.35,1.54,black);
  cylinder(.85,.12,1.76,graphite);
  cylinder(.8,.09,1.84,black);
  cylinder(.746,.015,1.902,new THREE.MeshBasicMaterial({color:0x040a10}));
  const lens = cylinder(.746,.035,1.9,glass);
  const innerLens=cylinder(.57,.016,1.93,new THREE.MeshPhysicalMaterial({color:0x02101f,metalness:.4,roughness:.1,clearcoat:1,iridescence:.65,envMapIntensity:.4}));
  const iris = cylinder(.27,.014,1.955,new THREE.MeshBasicMaterial({color:0x02101c}));
  const coating = new THREE.Mesh(new THREE.TorusGeometry(.6,.012,8,80),new THREE.MeshBasicMaterial({color:0x3265a1})); coating.position.z=1.96; rig.add(coating);
  const sheen = new THREE.Mesh(new THREE.CircleGeometry(.19,40),new THREE.MeshBasicMaterial({color:0x7abbda,transparent:true,opacity:.16})); sheen.scale.set(1,.55,1); sheen.position.set(-.26,.3,1.96); rig.add(sheen);
  const ribGeo = new THREE.BoxGeometry(.028,.055,.38);
  const ribs = new THREE.InstancedMesh(ribGeo,black,90); const dummy = new THREE.Object3D();
  for(let i=0;i<90;i++){const a=i/90*Math.PI*2; dummy.position.set(Math.cos(a)*.962,Math.sin(a)*.962,1.07);dummy.rotation.z=a+Math.PI/2;dummy.updateMatrix();ribs.setMatrixAt(i,dummy.matrix);}rig.add(ribs);
  for(let n=0;n<2;n++){
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.22,48),black); dial.position.set(n ? 1.3 : -1.3,1.28,-.45); rig.add(dial);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.025,32),silver); top.position.copy(dial.position);top.position.y+=.12;rig.add(top);
  }
  const shutter = new THREE.Mesh(new THREE.CylinderGeometry(.12,.13,.1,32),red);shutter.position.set(1.47,1.15,.2);rig.add(shutter);
  const viewfinder = roundedBox(.77,.4,.72,black,.07); viewfinder.position.set(0,1.23,-.66);rig.add(viewfinder);
  const redDot = new THREE.Mesh(new THREE.CircleGeometry(.09,24),red);redDot.position.set(-1.46,.56,.16);rig.add(redDot);
  function decal(text, w, h, fontSize=48, color='#e0e3e4') {
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
    const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.font=`500 ${fontSize}px monospace`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,64);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  }
  const brand=decal('BULLET SNAP',1.4,.19,64);brand.position.set(-.72,.78,.16);rig.add(brand);
  const model=decal('BS—01',.55,.11,58);model.position.set(1.1,.55,.57);rig.add(model);
  const ringText=decal('50mm  1:1.4  •  CINEMA',1.1,.13,40);ringText.position.set(0,-.68,1.97);rig.add(ringText);
  const screws = new THREE.MeshStandardMaterial({color:0x7b8388,metalness:1,roughness:.4});
  for(const x of [-1.68,1.68]) for(const y of [-.85,.82]) { const screw=cylinder(.035,.018,.16,screws);screw.position.x=x;screw.position.y=y; }

  // A scroll-deterministic burst: every shard returns to the lens on reverse scroll.
  const shards=[];const shardsGroup=new THREE.Group();rig.add(shardsGroup);
  let seed=78;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
  const shardMaterial=new THREE.MeshPhysicalMaterial({color:0x829eaf,metalness:.4,roughness:.07,transparent:true,opacity:.4,side:THREE.DoubleSide,iridescence:1,clearcoat:1,envMapIntensity:.45,depthWrite:false});
  for(let i=0;i<40;i++){
    const a=i/40*Math.PI*2;const r=.15+random()*.54;const size=.07+random()*.16;
    const shape=new THREE.Shape();shape.moveTo(-size,-size*.4);shape.lineTo(size*.3,size*1.4);shape.lineTo(size*.8,-size*.9);shape.closePath();
    const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:false}),shardMaterial);
    const origin=new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,1.99);
    shards.push({mesh,origin,vector:new THREE.Vector3(Math.cos(a)*(1.1+random()*1.8),Math.sin(a)*(1.1+random()*1.8),1+random()*3),spin:new THREE.Vector3(random()*5,random()*5,random()*5)});shardsGroup.add(mesh);
  }
  const bullet=new THREE.Group();const brass=new THREE.MeshStandardMaterial({color:0xcba35b,metalness:1,roughness:.24});
  const bulletBody=new THREE.Mesh(new THREE.CylinderGeometry(.048,.048,.25,16),brass);bulletBody.rotation.x=Math.PI/2;bullet.add(bulletBody);
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.048,.13,16),brass);tip.rotation.x=Math.PI/2;tip.position.z=.19;bullet.add(tip);scene.add(bullet);
  const trail=new THREE.Mesh(new THREE.CylinderGeometry(.008,.025,2.2,8),new THREE.MeshBasicMaterial({color:0xf3d2a3,transparent:true,opacity:.35}));trail.rotation.x=Math.PI/2;trail.position.z=-1.1;bullet.add(trail);

  const oceanGeo=new THREE.PlaneGeometry(50,50,40,40);oceanGeo.rotateX(-Math.PI/2);
  const oceanMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0}},vertexShader:`
    uniform float uTime;
    varying vec3 vWorld;
    void main(){ vec3 p=position; p.y+=sin(p.x*.8+uTime*.5)*.045+cos(p.z*.7+uTime*.3)*.04;
      vec4 world=modelMatrix*vec4(p,1.);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world; }
  `,fragmentShader:`
    uniform float uTime;
    varying vec3 vWorld;
    void main(){
      float wave=sin(vWorld.x*2.2+vWorld.z*1.7+uTime*.4)*sin(vWorld.z*3.-uTime*.3);
      vec3 normal=normalize(vec3(-cos(vWorld.x*.8+uTime*.5)*.04,1.,sin(vWorld.z*.7+uTime*.3)*.03));
      vec3 viewDir=normalize(cameraPosition-vWorld);
      float fresnel=pow(1.-max(dot(normal,viewDir),0.),3.);
      vec3 deep=vec3(.018,.065,.105),surface=vec3(.055,.17,.21);
      vec3 color=mix(deep,surface,.23+fresnel*.45)+vec3(.025,.045,.04)*pow(max(wave,0.),8.);
      gl_FragColor=vec4(color,.83);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `});
  const ocean=new THREE.Mesh(oceanGeo,oceanMaterial);ocean.position.y=-2.35;scene.add(ocean);
  const fish=[];
  for(let i=0;i<9;i++){
    const group=new THREE.Group();const mat=new THREE.MeshBasicMaterial({color:[0xd0855f,0x4b9ba4,0xb7a369][i%3]});
    const f=new THREE.Mesh(new THREE.SphereGeometry(.1,10,6),mat);f.scale.set(2,.8,.55);group.add(f);
    const tail=new THREE.Mesh(new THREE.ConeGeometry(.12,.16,3),mat);tail.rotation.z=-Math.PI/2;tail.position.x=-.23;group.add(tail);
    group.position.set((i-4)*1.7,-2.45,-2-i*.3);scene.add(group);fish.push({group,tail,speed:.1+random()*.15,offset:random()*20});
  }
  const leaves=[];const leafGeo=new THREE.SphereGeometry(.09,7,4);leafGeo.scale(.6,1.8,.15);
  for(let i=0;i<14;i++){
    const leaf=new THREE.Mesh(leafGeo,new THREE.MeshStandardMaterial({color:i%3?0x6b7954:0xb47944,metalness:.15,roughness:.7}));
    const offset=random()*20;leaves.push({mesh:leaf,offset,speed:.12+random()*.17,x:(random()-.5)*13,z:-2-random()*4});scene.add(leaf);
  }
  // A distant camera operator and tripod appear when looking through the scope.
  const operator=new THREE.Group();const silhouette=new THREE.MeshStandardMaterial({color:0x20282c,roughness:1});
  const head=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),silhouette);head.position.y=.7;operator.add(head);
  const torso=roundedBox(.37,.55,.25,silhouette,.05);torso.position.y=.27;operator.add(torso);
  for(const x of [-.11,.11]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.055,.045,.6,8),silhouette);leg.position.set(x,-.27,0);operator.add(leg);}
  operator.scale.setScalar(3.2);operator.position.set(.65,-.1,-1.7);operator.rotation.y=.3;scene.add(operator);
  const tripod=new THREE.Group();scene.add(tripod);
  for(const x of [-.5,0,.5]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.8,8),graphite);leg.position.set(x/2,-1.9,-.5+Math.abs(x));leg.rotation.z=x*.6;tripod.add(leg);}
  for(const x of [-6,6]){
    const tree=new THREE.Group();const bark=new THREE.MeshStandardMaterial({color:0x142524,roughness:1,envMapIntensity:.2});
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.09,.18,6,7),bark);tree.add(trunk);
    for(let i=0;i<4;i++){const branch=new THREE.Mesh(new THREE.CylinderGeometry(.025,.07,2.4,6),bark);branch.position.set((i%2?1:-1)*.6,1+i*.35,0);branch.rotation.z=(i%2?-1:1)*.7;tree.add(branch);
      const canopy=new THREE.Mesh(new THREE.IcosahedronGeometry(1.2,1),new THREE.MeshStandardMaterial({color:i%2?0x243d35:0x1c342e,roughness:1,envMapIntensity:.2}));canopy.position.copy(branch.position);canopy.position.y+=1;canopy.scale.set(1.5,.4,.8);tree.add(canopy);}
    tree.position.set(x,.3,-7);scene.add(tree);
  }
  // A scope silhouette sits below the viewpoint during target acquisition.
  const scope = new THREE.Group();const barrel=cylinder(.14,1.4,0,black,scope);barrel.position.y=-1;
  const scopeTube=cylinder(.22,.6,.3,graphite,scope);scopeTube.position.y=-.7;scope.position.set(-1,-.3,4.5);scene.add(scope);
  const section=container.closest('.experience');let progress=0,displayProgress=0,visible=true,frame=0,last=0,lastPhase=-1;
  const pointer={x:0,y:0};const view={width:0,height:0};
  function resize(){const {width,height}=container.getBoundingClientRect();if(!width||!height)return;view.width=width;view.height=height;renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix();section.style.setProperty('--copy-height',`${section.querySelector('.hero-copy').offsetHeight}px`);if(reduced&&!frame)frame=requestAnimationFrame(render);}
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);
  const intersection=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible&&!frame)frame=requestAnimationFrame(render);},{rootMargin:'150px'});intersection.observe(section);
  const scroll=()=>{if(reduced){progress=0;return;}const bounds=section.getBoundingClientRect();if(innerWidth<=700){const copyHeight=section.querySelector('.hero-copy').offsetHeight;progress=clamp((-bounds.top-copyHeight+160)/280,0,1);}else progress=clamp(-bounds.top/Math.max(1,section.offsetHeight-innerHeight),0,1);};
  const move=(event)=>{if(!reduced){const b=container.getBoundingClientRect();pointer.x=(event.clientX-b.left)/b.width-.5;pointer.y=(event.clientY-b.top)/b.height-.5;}};
  window.addEventListener('scroll',scroll,{passive:true});container.addEventListener('pointermove',move);container.addEventListener('pointerleave',()=>{pointer.x=pointer.y=0;});scroll();resize();
  function render(ms){frame=0;if(!visible||document.hidden){return;}const dt=Math.min((ms-last)/1000,.05);last=ms;const time=reduced?0:ms*.001;
    displayProgress+= (progress-displayProgress)*(reduced?1:Math.min(dt*12,1));const p=displayProgress;
    const phase=p<.23?0:p<.49?1:p<.66?2:3;
    if(phase!==lastPhase){onProgress?.(phase);lastPhase=phase;}
    container.style.setProperty('--scroll',p.toFixed(3));container.classList.toggle('is-scoping',p>.23&&p<.49);
    const zoom=smooth(p,.23,.49);const impact=smooth(p,.62,.99);
    rig.rotation.set(-.13+pointer.y*.06,-.48*(1-zoom)+pointer.x*.1,.065*(1-zoom));
    rig.position.set(.12+Math.sin(time*.3)*.025,.15+Math.sin(time*.5)*.04,0);
    camera.position.set(0,.65-zoom*.4,10.4-zoom*1.7+impact*1.3);
    if(view.width<560)camera.position.z+=1.6;
    camera.lookAt(.1,.16,.35);
    lens.visible=innerLens.visible=iris.visible=coating.visible=sheen.visible=ringText.visible=p<.64;
    shardsGroup.visible=p>=.62;
    for(const shard of shards){shard.mesh.position.copy(shard.origin).addScaledVector(shard.vector,impact);shard.mesh.position.y-=impact*impact*.35;shard.mesh.rotation.set(shard.spin.x*impact,shard.spin.y*impact,shard.spin.z*impact);}
    bullet.visible=p>.49&&p<.65;const flight=clamp((p-.49)/.15,0,1);
    bullet.position.set(-2.2*(1-flight),-.2*(1-flight),7-(5.05*flight));bullet.lookAt(.12,.15,1.9);
    scope.visible=p>.23&&p<.49;operator.visible=p>.2&&p<.62;tripod.visible=operator.visible;
    for(const leaf of leaves){leaf.mesh.position.set(leaf.x+Math.sin(time*.4+leaf.offset)*.7,3.5-((time*leaf.speed+leaf.offset)%6),leaf.z);leaf.mesh.rotation.set(time*.6+leaf.offset,time*.3,Math.sin(time+leaf.offset));}
    for(const f of fish){f.group.position.x=((time*f.speed+f.offset)%16)-8;f.group.position.y=-2.38+Math.sin(time+f.offset)*.08;f.tail.rotation.y=Math.sin(time*5+f.offset)*.3;}
    oceanMaterial.uniforms.uTime.value=time;
    renderer.render(scene,camera);if(!reduced)frame=requestAnimationFrame(render);
  }
  const visibility=()=>{if(!document.hidden&&visible&&!frame){last=performance.now();frame=requestAnimationFrame(render);}};document.addEventListener('visibilitychange',visibility);
  frame=requestAnimationFrame(render);
  return {dispose(){cancelAnimationFrame(frame);intersection.disconnect();resizeObserver.disconnect();window.removeEventListener('scroll',scroll);container.removeEventListener('pointermove',move);document.removeEventListener('visibilitychange',visibility);scene.traverse((object)=>{object.geometry?.dispose();const materials=Array.isArray(object.material)?object.material:[object.material];for(const m of materials)if(m){m.map?.dispose();m.dispose();}});envMap.dispose();renderer.dispose();}};
}
