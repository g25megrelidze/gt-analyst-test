/* GT Analyst: painted speakeasy entrance (from the design channel package, Dec 21 2026).
   Adapted for the test site: the site's own PIN check, GEO/ENG shared with the site, the five tabs open the real work areas,
   media loads scene by scene, no review notes. Started by the site with GTENT.start(opts). */
(()=>{
const A='https://d8j0ntlcm91z4.cloudfront.net/user_3JoiuNEC7PIDZ49SCfof1xGtUug/',B='https://d2ol7oe51mr4n9.cloudfront.net/user_3JoiuNEC7PIDZ49SCfof1xGtUug/';
const MEDIA={
 canvas:B+'98cbf2b4-4103-4303-aa86-80caaeae68ca.jpg',
 logo:A+'hf_20261220_190510_293aa37d-92e1-4185-a8ce-58a516937dc9.mp4',
 house:B+'dba64c55-d55f-418e-ac6e-e8557f2ff74f.jpg',
 door:B+'56b18f7d-51a4-4472-84b8-e14b7ecd67c1.jpg',
 hatch:A+'hf_20261221_220303_b8a7feaa-e0a1-4965-8bd1-63557791e666.mp4',
 shut:B+'c0d31dde-1bca-4253-ac8c-960e9bc87fed.mp4',
 open:A+'hf_20261221_204218_2e7c38e6-1f0f-49e0-8699-1b2902fafdf5.mp4',
 loop:B+'30694fe0-82d5-4733-b39b-320cf60ab3d8.mp4',
 bar:B+'4ca2ab09-ca8e-49ad-b387-78e4038f4061.jpg',
 faces:B+'fb93d3be-b770-4884-8ccb-7f7b57046da7.jpg'};
const T={ka:{start:'შესვლა',sign:'ანალიტიკოსების კანცელარია',ask:'შეიყვანე პინი',bad:'პინი არასწორია. სარკმელი იხურება',ok:'მობრძანდი',del:'წაშლა',
 hintP:'გადაასრიალე სურათი და შეეხე სტუმარს',hintD:'დააჭირე ნებისმიერ სტუმარს ან აირჩიე სამუშაო სივრცე ქვემოთ',close:'დახურვა',table:'მაგიდა',down:'ჩამოუშვი სურათი',
 hi:['ღამე მშვიდობისა','დილა მშვიდობისა','შუადღე მშვიდობისა','საღამო მშვიდობისა'],mon:['იანვარი','თებერვალი','მარტი','აპრილი','მაისი','ივნისი','ივლისი','აგვისტო','სექტემბერი','ოქტომბერი','ნოემბერი','დეკემბერი'],
 tabs:['ტენდერები','ავტო','კომპანიები','იმპორტი','სიახლეები'],empty:''},
en:{start:'Start',sign:'Office of Analysts',ask:'Enter your PIN',bad:'Wrong PIN. The hatch is closing',ok:'Come in',del:'Delete',
 hintP:'Slide the painting and tap a guest',hintD:'Click any guest, or pick a work area below',close:'Close',table:'Table',down:'Lower the painting',
 hi:['Good night','Good morning','Good afternoon','Good evening'],mon:['January','February','March','April','May','June','July','August','September','October','November','December'],
 tabs:['Tenders','Vehicles','Companies','Imports','News'],empty:''}};
const IC=['<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h7M9 15h7"/>','<path d="M3 16v-4l2.5-5.5h10L19 12l2 .8V16z"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M4 12h14.5M11 6.5V12"/>','<path d="M4 21V8l7-4v17M11 10h9v11M3 21h18"/><path d="M7 10v.01M7 14v.01M7 18v.01M15 14v.01M15 18v.01"/>','<path d="M3 15h18l-2.5 5h-13z"/><path d="M6 15v-4h5v4M11 15V8h6v7M14 8V4"/>','<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.500h7M7 16h4"/>'];
const X='<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg>';
let built=false,live=false,O={};
function build(){
built=true;
const {people:P,tables:TB}=window.BAR_PEOPLE;
const app=document.createElement('div');app.id='ent';app.setAttribute('role','dialog');app.setAttribute('aria-modal','true');app.setAttribute('aria-label','GT Analyst');document.body.append(app);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let lang=O.lang==='en'?'en':'ka',run=0,scene='logo',pin='',pinState='ask',pinOpen=false,busy=false,sel=null,hov=null,tab=-1,used=false;
const t=k=>T[lang][k],langBtns='<button data-l="ka" lang="ka">GEO</button><i></i><button data-l="en" lang="en">ENG</button>';
app.style.backgroundImage=`url(${MEDIA.canvas})`;app.style.setProperty('--canvas',`url(${MEDIA.canvas})`);
app.innerHTML=`
<div class="scene" id="logo"><video class="lamp" src="${MEDIA.logo}" muted playsinline preload="auto"></video><p id="hello"></p>
 <div class="pill"><div class="lang">${langBtns}</div><button class="go" id="start" data-t="start"></button></div></div>
<div class="scene" id="house"><div class="world"><img data-src="${MEDIA.house}" alt=""><svg viewBox="0 0 1300 731.25"><path id="arc" d="M533 373Q650 326 767 373" fill="none"/><text text-anchor="middle"><textPath href="#arc" startOffset="50%" id="sign"></textPath></text></svg></div></div>
<div class="scene" id="door"><div class="world"><img data-src="${MEDIA.door}" alt=""><video id="vhatch" data-src="${MEDIA.hatch}" muted playsinline preload="none"></video><video id="vshut" data-src="${MEDIA.shut}" muted playsinline preload="none"></video><video id="vopen" data-src="${MEDIA.open}" muted playsinline preload="none"></video></div>
 <div id="pin" role="group"><p id="pinmsg" aria-live="polite"></p><div class="boxes" aria-hidden="true"><b></b><b></b><b></b><b></b></div>
 <div class="pad">${[1,2,3,4,5].map(n=>`<button data-n="${n}">${n}</button>`).join('')}<button class="del" data-n="x"><svg viewBox="0 0 18 18"><path d="M6 3h10v12H6L1.500 9zM9 7l4 4M13 7l-4 4"/></svg></button>${[6,7,8,9,0].map(n=>`<button data-n="${n}">${n}</button>`).join('')}</div></div></div>
<div class="scene" id="bar"><div id="work"></div>
 <div id="blind"><div class="world"><video id="vloop" data-src="${MEDIA.loop}" data-poster="${MEDIA.bar}" muted loop playsinline preload="none"></video><img id="still" data-src="${MEDIA.bar}" alt=""><svg id="lit" viewBox="0 0 1600 900" preserveAspectRatio="none"></svg></div><div id="tag"></div><div id="hint"></div><aside id="card"></aside></div>
 <div id="roller"></div><nav id="tabs" aria-label="სამუშაო სივრცეები"></nav></div>
<div class="lang" id="toplang">${langBtns}</div>`;
const $=s=>app.querySelector(s),$$=s=>[...app.querySelectorAll(s)];
const warm=sel=>$$(sel).forEach(e=>{if(e.dataset.src&&!e.getAttribute('src')){if(e.dataset.poster)e.poster=e.dataset.poster;e.src=e.dataset.src;if(e.tagName==='VIDEO'){e.preload='auto';e.load()}}});
const houseW=$('#house .world'),doorW=$('#door .world'),barW=$('#blind .world'),blind=$('#blind'),lit=$('#lit'),card=$('#card'),vloop=$('#vloop'),pinEl=$('#pin');
P.forEach(p=>{const b=document.createElement('button');b.className='p';b.style.left=p.x*100+'%';b.style.top=p.y*100+'%';b.onfocus=()=>{if(b.matches(':focus-visible'))hover(p)};b.onblur=()=>hover(null);b.onclick=()=>select(p);p.btn=b;barW.append(b)});
const vw=()=>app.clientWidth||innerWidth,vh=()=>app.clientHeight||innerHeight,clamp=(v,a,b)=>Math.min(Math.max(v,a),b),wait=ms=>new Promise(r=>setTimeout(r,calm?Math.min(ms,400):ms));
const put=(w,v)=>{w.style.width=v.W+'px';w.style.height=v.H+'px';w.style.transform=`translate(${v.x}px,${v.y}px) scale(${v.s||1})`};

/* ---------- sizes ---------- */
const HA=2720/1530,DA=2200/1228,BA=16/9;
function houseV(){const w=vw(),h=vh();if(w/h<1){const H=h*.76,W=H*HA;return{W,H,x:w/2-.5008*W,y:(h-H)*.4}}const W=Math.max(w,h*HA),H=W/HA;return{W,H,x:w/2-.5*W,y:clamp(h*.56-.62*H,h-H,0)}}
function doorV(){const w=vw(),h=vh(),W=Math.max(w,h*DA*(h<720&&w<h?1.14:1)),H=W/DA;return{W,H,x:(w-W)/2,y:clamp(h*.44-.6*H,h-H,0)}}
let bv={x:0,y:0,s:1,W:1,H:1};
function barBase(){const w=vw(),h=vh(),W=w/h>=1.35?w:h*BA;return{W,H:W/BA}}
function barSet(x,y,s,anim){const w=vw(),h=vh(),phone=w<=760,ex=sel&&!phone?card.offsetWidth+70:0,ey=sel&&phone?h*.52:0;
 bv.s=s;bv.x=clamp(x,w-bv.W*s-ex,0);bv.y=bv.H*s<h&&!ex&&!ey?(h-bv.H*s)*.35:clamp(y,h-bv.H*s-ey,Math.max(0,(h-bv.H*s)*.35));barW.style.transition=anim&&!calm?'transform .75s cubic-bezier(.3,.7,.2,1)':'none';put(barW,bv)}
function barHome(anim){Object.assign(bv,barBase());const w=vw(),h=vh();barSet(bv.home??(w-bv.W)/2,(h-bv.H)*.5,1,anim)}
function layout(){if(!live)return;$('#house').classList.toggle('full',vw()/vh()>=1);put(houseW,houseV());put(doorW,doorV());const b=barBase();if(b.W!==bv.W||b.H!==bv.H){bv.home=undefined}
 Object.assign(bv,b);sel?frame(sel,false):barHome(false);hint()}

/* ---------- language (shared with the site) ---------- */
function render(){$$('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));$$('[data-l]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===lang));
 const d=new Date(),h=d.getHours(),g=h<5?0:h<12?1:h<18?2:3;$('#hello').innerHTML=`${t('hi')[g]}<small>${d.getDate()} ${t('mon')[d.getMonth()]}, ${d.getFullYear()}</small>`;
 const s=$('#sign');s.textContent=t('sign');s.parentNode.setAttribute('font-size',lang==='ka'?14:21);s.setAttribute('textLength',lang==='ka'?208:182);s.setAttribute('lengthAdjust','spacingAndGlyphs');
 pinDraw();$('.del').setAttribute('aria-label',t('del'));P.forEach(p=>p.btn.setAttribute('aria-label',p.name[lang]));
 $('#tabs').innerHTML=t('tabs').map((n,i)=>`<button data-tab="${i}" aria-pressed="${i===tab}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[i]}</svg>${n}</button>`).join('');
 if(sel)cardDraw(sel);if(hov)tagDraw(hov);hint()}
function setLang(l){lang=l;try{O.setLang&&O.setLang(l)}catch(e){}render()}

/* ---------- scenes ---------- */
function show(id){scene=id;$$('.scene').forEach(s=>s.classList.toggle('on',s.id===id));$('#toplang').style.opacity=id==='logo'?0:1;$('#toplang').style.pointerEvents=id==='logo'?'none':'';if(id!=='bar')vloop.pause()}
function reset(){run++;pinHide();unselect();tab=-1;rollEnd(false);$$('#door video').forEach(v=>{v.pause();v.classList.remove('on')});[houseW,doorW].forEach(w=>w.getAnimations().forEach(a=>a.cancel()));render();layout()}
function logo(){reset();show('logo');warm('#house img');const v=$('.lamp');v.currentTime=0;v.play().catch(()=>{const f=()=>{v.currentTime=Math.max(0,(v.duration||5)-.05)};v.readyState?f():v.onloadedmetadata=f})}
async function house(){reset();warm('#door img,#door video');const r=run;show('house');await wait(1900);if(r===run)zoom()}
async function zoom(){const r=++run,h=houseV(),d=doorV(),s=(.1439*d.W)/(.0785*h.W),x=d.x+.5*d.W-.5008*h.W*s,y=d.y+.63*d.H-.683*h.H*s;
 if(!calm)houseW.animate([{transform:houseW.style.transform},{transform:`translate(${x}px,${y}px) scale(${s})`}],{duration:2700,easing:'cubic-bezier(.55,0,.25,1)',fill:'forwards'});
 await wait(2150);if(r===run)door()}
async function door(){const r=++run;warm('#door img,#door video');show('door');warm('#blind video,#blind img');await wait(1100);if(r!==run)return;hatch(r)}
async function hatch(r){pin='';pinState='ask';pinDraw();const c=clip($('#vhatch'));await wait(2300);if(r!==run)return;pinShow();await c}
function clip(v){return new Promise(res=>{let done=false;const end=()=>{if(!done){done=true;v.onended=null;res()}},on=()=>{const o=$$('#door video').filter(e=>e!==v&&e.classList.contains('on'));o.forEach(e=>e.style.zIndex=1);v.style.zIndex=2;v.classList.add('on');setTimeout(()=>o.forEach(e=>e.classList.remove('on')),300)};
 v.currentTime=0;v.onended=end;const p=v.play();(p||Promise.resolve()).then(on,()=>{v.currentTime=Math.max(0,(v.duration||5)-.05);on();setTimeout(end,900)});setTimeout(end,(v.duration||5)*1000+2500)})}
function pinShow(){pinOpen=true;pinEl.classList.add('on')}
function pinHide(){pinOpen=false;pinEl.classList.remove('on','bad')}
function pinDraw(){$('#pinmsg').textContent=t(pinState);$$('.boxes b').forEach((b,i)=>{b.textContent=i<pin.length?'●':'';b.classList.toggle('f',i<pin.length)});pinEl.classList.toggle('bad',pinState==='bad')}
async function key(k){if(!pinOpen||pinState!=='ask'||busy)return;pin=k==='x'?pin.slice(0,-1):(pin+k).slice(0,4);pinDraw();if(pin.length<4)return;const r=run;
 busy=true;let ok=false;try{ok=!!(await O.check(pin))}catch(e){ok=false}busy=false;if(r!==run)return;
 if(ok){pinState='ok';pinDraw();pin='';await wait(450);if(r!==run)return;pinHide();await clip($('#vopen'));if(r!==run)return;
  const d=doorV(),gx=.4498*d.W,gy=.6*d.H,s=3.2;if(!calm)doorW.animate([{transform:doorW.style.transform},{transform:`translate(${vw()/2-gx*s}px,${vh()/2-gy*s}px) scale(${s})`}],{duration:1700,easing:'cubic-bezier(.5,0,.8,.5)',fill:'forwards'});
  await wait(850);if(r===run)bar();return}
 pinState='bad';pinDraw();await wait(650);if(r!==run)return;await clip($('#vshut'));if(r!==run)return;await wait(900);if(r!==run)return;pin='';pinState='ask';pinDraw();clip($('#vhatch'))}
function bar(){run++;warm('#blind video,#blind img');new Image().src=MEDIA.faces;try{O.passed&&O.passed()}catch(e){}show('bar');layout();play()}
function play(){vloop.currentTime=0;const p=vloop.play();p&&p.catch(()=>{})}

/* ---------- people ---------- */
function pick(cx,cy,touch){const b=blind.getBoundingClientRect(),x=(cx-b.left-bv.x)/bv.s/bv.W*1600,y=(cy-b.top-bv.y)/bv.s/bv.H*900;let best=null,m=1;
 for(const p of P){const d=Math.hypot(x-p.x*1600,y-p.y*900)/(p.r*1600*1.15);if(d<m){m=d;best=p}}if(best)return best;let f=-1;
 for(const p of P){const r=p.r*1600,d=Math.hypot((x-p.x*1600)/(1.75*r),(y-p.y*900-2.5*r)/(2*r));if(d<1&&p.y>f){f=p.y;best=p}}if(best||!touch)return best;m=2.1;
 for(const p of P){const d=Math.hypot(x-p.x*1600,y-p.y*900)/(p.r*1600);if(d<m){m=d;best=p}}return best}
const loopPath=(x,y,r,k)=>{let d='';for(let i=0;i<=40;i++){const a=-2.1+i/40*6.75,q=r*(1+.035*Math.sin(a*2+k)+.02*Math.sin(a*5+k*3))+(i/40-.5)*r*.09;d+=(i?'L':'M')+(x+q*Math.cos(a)).toFixed(1)+' '+(y+q*Math.sin(a)).toFixed(1)}return d};
function ring(p,full){const x=p.x*1600,y=p.y*900,r=p.r*1600,R=r*1.5,cy=y+r*.12;
 lit.innerHTML=`<defs><radialGradient id="g1"><stop offset="0" stop-color="#000"/><stop offset=".62" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient><radialGradient id="g2"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".34"/><stop offset=".6" stop-color="#ffb84d" stop-opacity=".16"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient><mask id="m1"><rect width="1600" height="900" fill="#fff"/><circle cx="${x}" cy="${y+r}" r="${r*3.7}" fill="url(#g1)"/></mask></defs>
 <rect class="dim" width="1600" height="900" fill="#070402" fill-opacity=".56" mask="url(#m1)"/><circle class="halo" cx="${x}" cy="${y}" r="${r*2.7}" fill="url(#g2)"/><path d="${loopPath(x,cy,R,1)}" stroke-width="${r*.13}" opacity=".95"/><path d="${loopPath(x,cy,R*1.05,3.4)}" stroke-width="${r*.05}" opacity=".75"/>`;
 if(full&&!calm)lit.querySelectorAll('path').forEach((e,i)=>{const L=e.getTotalLength();e.style.strokeDasharray=L;e.animate([{strokeDashoffset:L},{strokeDashoffset:0}],{duration:620,delay:120+i*90,easing:'cubic-bezier(.4,0,.2,1)',fill:'backwards'})})}
function tagDraw(p){const e=$('#tag');e.textContent=p.name[lang];const x=bv.x+p.x*bv.W*bv.s,y=bv.y+(p.y*bv.H-p.r*bv.W*1.75)*bv.s;e.style.transform=`translate(${clamp(x-e.offsetWidth/2,8,vw()-e.offsetWidth-8)}px,${Math.max(8,y-32)}px)`}
function hover(p){if(p===hov)return;hov=p;blind.classList.toggle('hot',!!p);const on=p&&p!==sel;$('#tag').classList.toggle('on',!!on);if(on)tagDraw(p);if(sel)return;blind.classList.toggle('hover',!!p);if(p)ring(p)}
function cardDraw(p){const c=p.portrait%8,r=p.portrait>>3;card.innerHTML=`<button class="x" aria-label="${t('close')}">${X}</button><div class="face" style="background-image:url(${MEDIA.faces});--c:${c};--r:${r}"></div><h2>${p.name[lang]}</h2><p class="y">${p.years}</p><p class="t">${p.text[lang]}</p><p class="w">${t('table')}: ${TB[p.table][lang]}</p>`;card.setAttribute('aria-label',p.name[lang])}
function frame(p,anim){const w=vw(),h=vh(),phone=w<=760,s=clamp((phone?38:50)/(p.r*bv.W),phone?1.25:1,2.5),tx=phone?w/2:(w-card.offsetWidth-40)/2,ty=phone?Math.max(130,(h-card.offsetHeight-90)/2+10):(h-70)/2;barSet(tx-p.x*bv.W*s,ty-p.y*bv.H*s,s,anim)}
function select(p){if(tab>=0)return;if(!sel)bv.home=bv.x;sel=p;hover(null);used=true;vloop.pause();blind.classList.remove('hover');blind.classList.add('frozen');cardDraw(p);card.scrollTop=0;card.classList.add('on');ring(p,true);frame(p,true);hint()}
function unselect(focus){if(!sel)return;const p=sel;sel=null;card.classList.remove('on');barHome(true);if(scene==='bar'&&tab<0){vloop.currentTime=0;const q=vloop.play();q&&q.catch(()=>{})}setTimeout(()=>{if(!sel)blind.classList.remove('frozen')},120);if(focus)p.btn.focus({preventScroll:true});hint()}
function hint(){const e=$('#hint');e.textContent=bv.W>vw()+40&&matchMedia('(pointer:coarse)').matches||vw()<=760?t('hintP'):t('hintD');e.classList.toggle('off',!!sel||tab>=0||used)}
let g=null,g0=0;
blind.addEventListener('pointerdown',e=>{if(e.target.closest('#card')||e.button)return;g={x:e.clientX,y:e.clientY,bx:bv.x,by:bv.y,m:false,v:0,l:e.clientX,tm:e.timeStamp};cancelAnimationFrame(g0)});
addEventListener('pointermove',e=>{if(!live)return;if(g){const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.m&&Math.hypot(dx,dy)>7){g.m=true;hover(null);used=true;hint()}if(g.m){const dt=Math.max(1,e.timeStamp-g.tm);g.v=.7*g.v+.3*(e.clientX-g.l)/dt;g.l=e.clientX;g.tm=e.timeStamp;barSet(g.bx+dx,g.by+dy,bv.s)}return}
 if(scene==='bar'&&tab<0&&e.pointerType==='mouse')hover(e.target.closest&&e.target.closest('#blind')&&!e.target.closest('#card')?pick(e.clientX,e.clientY):null)});
addEventListener('pointerup',e=>{if(!g||!live)return;const q=g;g=null;if(q.m){let v=q.v*16;if(e.timeStamp-q.tm>80||calm)v=0;const f=()=>{if(Math.abs(v)<.3||g)return;barSet(bv.x+v,bv.y,bv.s);v*=.94;g0=requestAnimationFrame(f)};f();return}
 const p=pick(e.clientX,e.clientY,e.pointerType!=='mouse');if(p&&p!==sel)select(p);else if(sel)unselect()});
addEventListener('pointercancel',()=>g=null);

/* ---------- the painting rolls up over the real work area ---------- */
const roller=$('#roller');
function rollEnd(up){blind.style.clipPath=up?'inset(0 0 100% 0)':'';roller.style.visibility=up?'visible':'hidden';roller.style.transform='translateY(-10px)';if(!up)app.classList.remove('reveal')}
function roll(up){return new Promise(res=>{const r=++run,h=vh(),D=calm?1:1250,ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;let t0=0;
 roller.style.visibility='visible';
 const f=n=>{if(r!==run)return res(false);t0=t0||n;const k=Math.min(1,(n-t0)/D),q=up?ease(k):1-ease(k);blind.style.clipPath=`inset(0 0 ${(q*h).toFixed(1)}px 0)`;roller.style.transform=`translateY(${((1-q)*h-12).toFixed(1)}px)`;if(k<1)requestAnimationFrame(f);else{rollEnd(up);res(true)}};requestAnimationFrame(f)})}
async function openTab(i){if(tab>=0)return;unselect();hover(null);tab=i;render();vloop.pause();
 try{O.go&&O.go(i)}catch(e){}app.classList.add('reveal');const ok=await roll(true);if(!ok)return;hide()}
function hide(){live=false;app.classList.add('gone');document.body.classList.remove('ent-on');try{O.done&&O.done()}catch(e){}}
async function lower(){if(live&&tab<0)return;tab=-1;lang=O.lang==='en'?'en':'ka';live=true;document.body.classList.add('ent-on');app.classList.remove('gone');app.classList.add('reveal');
 warm('#blind video,#blind img');show('bar');layout();rollEnd(true);render();const ok=await roll(false);if(!ok)return;play();hint()}

/* ---------- clicks and keys ---------- */
app.addEventListener('click',e=>{const q=s=>e.target.closest(s);let b;
 if(b=q('[data-l]'))setLang(b.dataset.l);else if(q('#start'))house();else if(b=q('[data-n]'))key(b.dataset.n);else if(b=q('[data-tab]'))openTab(+b.dataset.tab);else if(q('#card .x'))unselect(e.detail===0)});
addEventListener('keydown',e=>{if(!live)return;if(/^(TEXTAREA|INPUT)$/.test(e.target.tagName))return;
 if(e.key==='Escape'){if(sel)unselect(true)}
 else if(scene==='door'&&/^\d$/.test(e.key))key(e.key);else if(scene==='door'&&e.key==='Backspace')key('x')});
addEventListener('resize',layout);
document.addEventListener('visibilitychange',()=>{if(live&&!document.hidden&&scene==='bar'&&!sel&&tab<0)vloop.play().catch(()=>{})});
API.state=()=>({scene,lang,sel:sel&&sel.id,tab,pinState,pinOpen,live,paused:vloop.paused});API.select=id=>select(P.find(p=>p.id===id));API.openTab=openTab;API.pick=pick;
API._logo=()=>{live=true;document.body.classList.add('ent-on');app.classList.remove('gone','reveal');render();logo();$('#start').focus({preventScroll:true})};
API._lower=lower;API._lang=l=>{lang=l==='en'?'en':'ka';render()};
}
const API=window.GTENT={
 start(opts){O=opts||{};if(!built)build();API._lang(O.lang);API._logo()},
 lower(opts){if(opts)O=Object.assign(O,opts);if(!built)build();return API._lower()},
 isLive:()=>live
};
})();
