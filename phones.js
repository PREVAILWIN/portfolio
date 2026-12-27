const root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
// damped spring, stepped at a fixed rate so it feels the same on every screen
const spring=(k=90,c=19)=>({x:0,v:0,to:0,step(h){this.v+=((this.to-this.x)*k-this.v*c)*h;this.x+=this.v*h}});
// three phones, studio lit
const stage=document.getElementById('stage'),cv=document.getElementById('gl'),still=stage.classList.contains('still');
if(root.classList.contains('gl'))try{
  // let the opening transition finish before the heavy work starts
  while(!root.classList.contains('go'))await new Promise(r=>setTimeout(r,40));
  await new Promise(r=>setTimeout(r,760));
  const [T]=await Promise.all([import('./three.module.min.js'),new Promise((ok,no)=>{const s=document.createElement('script');s.src='img/screens.js';s.onload=ok;s.onerror=no;document.head.append(s)})]);
  const gl=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'});
  gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.toneMapping=T.NeutralToneMapping;gl.toneMappingExposure=1;
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.VSMShadowMap;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,60);
  // softboxes that the metal and glass reflect
  {const e=new T.Scene();e.add(new T.Mesh(new T.BoxGeometry(20,20,20),new T.MeshBasicMaterial({color:0x4a4136,side:T.BackSide})));
   const box=(x,y,z,w,h,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(i,i,i*.97),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
   box(-8,2,4,2.2,12,14);box(8,3,2,1.4,12,11);box(0,9,1,12,5,7);box(3,-8,5,9,2,2.5);box(-3,3,-9,6,8,3);
   const g=new T.PMREMGenerator(gl);scene.environment=g.fromScene(e,.02).texture;g.dispose()}
  const key=new T.DirectionalLight(0xfff4e2,2.1);key.position.set(-2.4,4,8);key.castShadow=true;key.shadow.mapSize.set(768,768);
  Object.assign(key.shadow.camera,{left:-5,right:5,top:4,bottom:-4,near:1,far:18});key.shadow.radius=20;key.shadow.blurSamples=25;key.shadow.bias=-.0006;scene.add(key);
  const wall=new T.Mesh(new T.PlaneGeometry(40,30),new T.ShadowMaterial({color:0x5a3500,opacity:.34}));wall.position.z=-1.05;wall.receiveShadow=true;scene.add(wall);
  const rr=(w,h,r)=>{const p=[];for(const [cx,cy,a] of[[w/2-r,h/2-r,0],[r-w/2,h/2-r,1],[r-w/2,r-h/2,2],[w/2-r,r-h/2,3]])for(let k=0;k<=24;k++){const q=(a+k/24)*Math.PI/2;p.push(new T.Vector2(cx+Math.cos(q)*r,cy+Math.sin(q)*r))}return new T.Shape(p)};
  const slab=(w,h,r,d,b)=>{const g=new T.ExtrudeGeometry(rr(w-2*b,h-2*b,r-b),{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:6,curveSegments:28});g.translate(0,0,-(d-2*b)/2);return g};
  const SW=1,SH=1300/600,G={body:slab(1.085,SH+.085,.185,.115,.026),face:new T.ShapeGeometry(rr(1.05,SH+.05,.168),28),screen:new T.ShapeGeometry(rr(SW,SH,.145),28),isle:slab(.5,.5,.14,.05,.018),ring:new T.CylinderGeometry(.092,.096,.05,48),lens:new T.CircleGeometry(.07,48),key:slab(.03,.2,.014,.045,.008)};
  {const a=G.screen.attributes.position,u=G.screen.attributes.uv;for(let i=0;i<a.count;i++)u.setXY(i,a.getX(i)/SW+.5,a.getY(i)/SH+.5)}
  const metal=new T.MeshPhysicalMaterial({color:0x8d8a85,metalness:1,roughness:.27}),glass=new T.MeshPhysicalMaterial({color:0x050506,roughness:.08,clearcoat:1,clearcoatRoughness:.03}),
        back=new T.MeshPhysicalMaterial({color:0x1b1b1e,metalness:.2,roughness:.42,clearcoat:.5,clearcoatRoughness:.35}),lens=new T.MeshPhysicalMaterial({color:0x06080f,roughness:.03,clearcoat:1,iridescence:.6});
  const load=src=>new T.TextureLoader().loadAsync(src).then(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy());return t});
  const tex=await Promise.all(window.SCREENS.map(load));
  const add=(g,geo,mat,x,y,z,sh)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=!!sh;g.add(m);return m};
  const phones=tex.map(t=>{const g=new T.Group();
    add(g,G.body,metal,0,0,0,1);add(g,G.face,glass,0,0,.0580);
    add(g,G.screen,new T.MeshPhysicalMaterial({color:0,emissive:0xffffff,emissiveMap:t,emissiveIntensity:1.06,roughness:.14,envMapIntensity:.3,specularIntensity:.5}),0,0,.0592);
    add(g,G.face,back,0,0,-.0580).rotation.y=Math.PI;
    const X=.23,Y=SH/2-.27;add(g,G.isle,back,X,Y,-.075);
    for(const [a,b] of[[-.11,.11],[-.11,-.11],[.11,0]]){add(g,G.ring,metal,X+a,Y+b,-.11).rotation.x=Math.PI/2;add(g,G.lens,lens,X+a,Y+b,-.1362).rotation.y=Math.PI}
    add(g,G.key,metal,.545,.42,0);add(g,G.key,metal,-.545,.55,0);add(g,G.key,metal,-.545,.3,0);
    scene.add(g);return g});
  const P=still?spring(9,6):spring(60,16),px=spring(50,12),py=spring(50,12);let spin=0,sv=0,on=false,run=0,last=0,wide=true,down=null;
  const target=()=>{if(still)return 1;const b=stage.getBoundingClientRect();return clamp((innerHeight*.75-b.top)/(b.height-innerHeight*.45))};
  const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;gl.setSize(w,h,false);cam.aspect=w/h;wide=w>720;
    // keep the whole fan in view: it needs about 4.3 units across and 3 up
    const f=Math.tan(cam.fov*Math.PI/360)*2,room=wide?.64:1;cam.position.z=Math.max((wide?4:3.3)/(f*cam.aspect*room),(wide?3.05:4)/f);
    cam.setViewOffset(w,h,wide?-w*.175:0,wide?0:-h*.12,w,h);cam.updateProjectionMatrix();draw(performance.now())};
  const draw=n=>{const p=ease(clamp(P.x)),t=calm?0:n/1000;
    phones.forEach((g,k)=>{const i=k-1,q=ease(clamp(p*1.25-Math.abs(i)*.18));
      g.position.set(mix(i*.55,i*(wide?1.24:.98),q),Math.sin(t*.8+k*1.7)*.022+mix(-.12,0,q),mix(-i*.42,i?-.34:.36,q));
      g.rotation.set(py.x*.12+mix(.2,.02,q),mix(-2.55-i*.3,-i*.36,q)+px.x*.26+spin,mix(.14,-i*.035,q)+Math.sin(t*.6+k)*.006)});
    gl.render(scene,cam)};
  const tick=n=>{const dt=Math.min(.05,(n-last)/1000||.016);last=n;P.to=target();
    for(let i=0;i<4;i++){const h=dt/4;P.step(h);px.step(h);py.step(h);if(!down){sv+=(-spin*26-sv*4.2)*h;spin+=sv*h}}
    draw(n);run=on?requestAnimationFrame(tick):0};
  const kick=()=>{if(!run&&on){last=performance.now();run=requestAnimationFrame(tick)}};
  if(calm){P.x=1;new ResizeObserver(size).observe(cv)}else{
    P.x=still?0:target();new ResizeObserver(size).observe(cv);
    new IntersectionObserver(e=>{on=e[0].isIntersecting;kick()}).observe(cv);
    cv.addEventListener('pointermove',e=>{const b=cv.getBoundingClientRect();if(e.pointerType==='mouse'){px.to=(e.clientX-b.left)/b.width*2-1;py.to=(e.clientY-b.top)/b.height*2-1}
      if(down!==null){const d=(e.clientX-down)*.009;down=e.clientX;spin+=d;sv=mix(sv,d*60,.4)}});
    cv.addEventListener('pointerdown',e=>{down=e.clientX;cv.setPointerCapture(e.pointerId)});
    for(const x of['pointerup','pointercancel'])cv.addEventListener(x,()=>down=null);
    cv.addEventListener('pointerleave',()=>px.to=py.to=0)}
  size();window.stage3d=true;
}catch(e){console.warn('3D off:',e);root.classList.remove('gl')}
