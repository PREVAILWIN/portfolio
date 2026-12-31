{
const root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
// opening curtain waits for the type and portrait, 1.2s at most
const me=document.querySelector('.me'),wait=t=>new Promise(f=>setTimeout(f,t));
Promise.race([Promise.all([me?me.decode().catch(()=>0):0,document.fonts.ready]),wait(1200)]).then(()=>root.classList.add('go'));
// Contact scrolls down without changing the page address
$('a[href="#contact"]').forEach(a=>a.onclick=e=>{e.preventDefault();const f=document.getElementById('contact');f.tabIndex=-1;f.focus({preventScroll:true});f.scrollIntoView({behavior:calm?'auto':'smooth'})});
// enlarge a design
const d=document.getElementById('dl');
if(d){const i=d.querySelector('img');$('.z').forEach(b=>b.onclick=()=>{const m=b.querySelector('img');i.src=m.src;i.alt=m.alt;d.showModal()});d.onclick=e=>{if(e.target!=i)d.close()}}
// motion pieces play while on screen; selecting one pauses or plays it
const vs=$('.v').map(b=>({b,v:b.querySelector('video'),want:!calm,seen:false}));
if(vs.length){const sync=c=>{if(c.want&&c.seen)c.v.play().catch(()=>0);else c.v.pause()};
  const vo=new IntersectionObserver(es=>es.forEach(e=>{const c=vs.find(c=>c.b===e.target);c.seen=e.isIntersecting;sync(c)}),{threshold:.25});
  vs.forEach(c=>{const s=()=>{const on=!c.v.paused;c.b.classList.toggle('on',on);c.b.setAttribute('aria-label',(on?'Pause: ':'Play: ')+c.b.dataset.alt)};
    c.v.addEventListener('play',s);c.v.addEventListener('pause',s);c.b.onclick=()=>{c.want=c.v.paused;c.seen=true;sync(c)};vo.observe(c.b)})}
// background loop plays only while its band is on screen, never with reduced motion
if(!calm)$('.bgv').forEach(v=>new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?v.play().catch(()=>0):v.pause())).observe(v));
if(!calm){
  // screens lean back in space and settle flat as they reach the middle
  const spring=(k=90,c=19)=>({x:0,v:0,to:0,step(h){this.v+=((this.to-this.x)*k-this.v*c)*h;this.x+=this.v*h}});
  const cards=$('.tilt').map(el=>({el,a:spring(70,17),x:spring(),y:spring(),on:false,init:false}));
  const rows=$('.rows div');let run=0,last=0;
  const slide=()=>rows.forEach((r,i)=>{const b=r.parentElement.getBoundingClientRect(),p=clamp((innerHeight-b.top)/(innerHeight+b.height)),far=Math.max(0,r.scrollWidth-innerWidth);r.style.transform=`translate3d(${-far*(i%2?1-p:p)}px,0,0)`});
  const tick=n=>{let live=false;const dt=Math.min(.05,(n-last)/1000||.016);last=n;slide();
    for(const c of cards){if(!c.on)continue;const b=c.el.parentElement.getBoundingClientRect();
      c.a.to=clamp((b.top+Math.min(b.height,innerHeight)*.35-innerHeight*.5)/(innerHeight*.5));
      if(!c.init){c.a.x=c.a.to;c.init=true}
      for(let i=0;i<4;i++)[c.a,c.x,c.y].forEach(s=>s.step(dt/4));
      if([c.a,c.x,c.y].some(s=>Math.abs(s.v)>.002||Math.abs(s.to-s.x)>.002))live=true;
      c.el.style.transform=`perspective(1400px) translateY(${c.a.x*30}px) rotateX(${c.a.x*16+c.x.x}deg) rotateY(${c.y.x}deg) scale(${1-c.a.x*.05})`}
    run=live?requestAnimationFrame(tick):0};
  const kick=()=>{if(!run){last=performance.now();run=requestAnimationFrame(tick)}};
  const io=new IntersectionObserver(es=>{es.forEach(e=>cards.find(c=>c.el===e.target).on=e.isIntersecting);kick()},{rootMargin:'20%'});
  cards.forEach(c=>{io.observe(c.el);if(matchMedia('(hover:hover)').matches){
    c.el.addEventListener('pointermove',e=>{const b=c.el.getBoundingClientRect();c.y.to=((e.clientX-b.left)/b.width-.5)*7;c.x.to=-((e.clientY-b.top)/b.height-.5)*5;kick()});
    c.el.addEventListener('pointerleave',()=>{c.x.to=c.y.to=0;kick()})}});
  addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick);addEventListener('load',kick);kick();
}
}
