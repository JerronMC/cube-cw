/* Cube CW 2: tabs, fill, solver player, style, auto frame, camera fix */
const app=window.CW,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const el=(tag,parent,html='',cls='')=>{const e=document.createElement(tag);e.innerHTML=html;e.className=cls;parent.appendChild(e);return e;};
const P={flip:'M4 9a8 8 0 0114-3l2 2m0-5v5h-5M20 15a8 8 0 01-14 3l-2-2m0 5v-5h5',light:'M9 18h6M10 22h4M8 14a6 6 0 118 0c-1 1-1 2-1 2H9s0-1-1-2',
 set:'M4 7h10m4 0h2M4 17h4m4 0h8M16 5v4M10 15v4',scan:'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 9h6v6H9z',fill:'M4 4h16v16H4zM4 9.5h16M4 14.5h16M9.5 4v16M14.5 4v16',
 solve:'M4 12l5 5L20 6',style:'M12 3a9 9 0 100 18c3 0 0-4 3-4h3c5-2 2-14-6-14zM8 10h.1M12 7h.1M16 10h.1',play:'M7 4l13 8-13 8z',pause:'M7 4v16M17 4v16',next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7'};
const ic=(n,t='')=>`<svg viewBox="0 0 24 24"><path d="${P[n]}"/></svg>${t&&'<span>'+t+'</span>'}`;
const btn=(parent,html,fn,cls)=>{const b=el('button',parent,html,cls);b.onclick=fn;return b;};
el('style',document.head,`svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vertical-align:middle}
button,select{border-radius:14px;backdrop-filter:blur(12px);background:#242942dd}button span{margin-left:6px}
#tabs{position:fixed;left:0;right:0;bottom:0;display:flex;z-index:6;background:#10121f;padding-bottom:env(safe-area-inset-bottom)}
#tabs button{flex:1;border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;opacity:.6}#tabs button span{margin:0}#tabs .on{opacity:1;color:var(--hi)}
#bottom{bottom:calc(62px + env(safe-area-inset-bottom))}#msg{bottom:calc(128px + env(safe-area-inset-bottom))}
#panel{position:fixed;left:0;right:0;bottom:calc(62px + env(safe-area-inset-bottom));z-index:4;padding:12px;display:flex;flex-direction:column;gap:10px;align-items:center}
#panel:empty{display:none}
#panel.full{top:60px;background:var(--bg);overflow:auto}.row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center}
.face i[data-on]{border:1px solid #fff4}.pick{width:44px;height:44px;border:3px solid transparent;color:#000}.pick.on{border-color:#fff;outline:2px solid #000}input[type=color]{width:42px;height:36px;border:0;background:none}`);
$('flip').innerHTML=ic('flip','Flip');$('set').innerHTML=ic('set','Settings');
const tabs=el('nav',document.body);tabs.id='tabs';const panel=el('div',document.body);panel.id='panel';
let tab='scan';
['scan','fill','solve','style'].forEach(n=>btn(tabs,ic(n,n[0].toUpperCase()+n.slice(1)),()=>show(n)).dataset.t=n);
if(app){$('full').hidden=true;goFull=()=>{};say=t=>{$('msg').textContent=t;if($('voice').checked)app.speak(t);};}

/* camera switch fix: release, wait, then try several ways */
startCam=async function(){
  if(stream)stream.getTracks().forEach(t=>t.stop());video.srcObject=null;stream=null;await sleep(400);
  const devs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');
  const re=facing==='user'?/front|user/i:/back|rear|environment/i;
  const tries=[{facingMode:{exact:facing}},...devs.filter(d=>re.test(d.label)).map(d=>({deviceId:{exact:d.deviceId}})),{facingMode:facing}];
  let err;for(const t of tries){try{stream=await navigator.mediaDevices.getUserMedia({video:{...t,width:{ideal:1280},height:{ideal:720}}});break;}catch(e){err=e;await sleep(300);}}
  if(!stream)throw err;video.srcObject=stream;await video.play();applyMirror();prev=null;torch=false;
};
let flipping=false,torch=false;
$('flip').onclick=async()=>{if(flipping)return;flipping=true;const old=facing;facing=old==='user'?'environment':'user';
  try{await startCam();}catch(e){say('Camera switch failed: '+e.name);facing=old;try{await startCam();}catch(x){}}flipping=false;};
btn($('top'),ic('light','Light'),async()=>{const t=stream&&stream.getVideoTracks()[0];
  if(!t||!t.getCapabilities||!t.getCapabilities().torch)return say('This camera has no light.');torch=!torch;await t.applyConstraints({advanced:[{torch}]});});

/* auto frame: biggest square blob of bright or colorful pixels */
const autoRow=el('label',$('settings'),'Auto frame cube <input type="checkbox" id="frame" checked>');$('settings').insertBefore(autoRow,$('close'));
let found=null;const box0=box;box=()=>found&&phase==='scan'&&$('frame').checked?found:box0();
const fc=document.createElement('canvas'),fx=fc.getContext('2d',{willReadFrequently:true});
setInterval(()=>{const vw=video.videoWidth,vh=video.videoHeight;if(!vw||tab!=='scan'||phase!=='scan')return;
  const W=fc.width=90,H=fc.height=Math.round(90*vh/vw);fx.drawImage(video,0,0,W,H);const d=fx.getImageData(0,0,W,H).data;
  const m=new Uint8Array(W*H);for(let i=0;i<W*H;i++){const r=d[i*4],g_=d[i*4+1],b=d[i*4+2],M=Math.max(r,g_,b),s=(M-Math.min(r,g_,b))/(M||1);if((s>.5&&M>80)||(s<.2&&M>170))for(const o of[0,1,-1,W,-W])if(m[i+o]!==undefined)m[i+o]=1;}
  let best=null;for(let i=0;i<W*H;i++){if(!m[i])continue;let st=[i],n=0,a=W,b=H,c=0,e=0;m[i]=0;
    while(st.length){const p=st.pop(),x=p%W,y=p/W|0;n++;a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);e=Math.max(e,y);for(const q of[p+1,p-1,p+W,p-W])if(m[q]){m[q]=0;st.push(q);}}
    const w=c-a+1,h=e-b+1;if(w>14&&w<W*.9&&w/h>.75&&w/h<1.33&&n>w*h*.65&&(!best||n>best.n))best={n,a,b,w,h};}
  if(!best){found=null;return;}
  const k=Math.max(innerWidth/vw,innerHeight/vh),u=vw/W*k,size=(best.w+best.h)/2*u;
  const x=(innerWidth-vw*k)/2+(best.a+best.w/2)*u-size/2,y=(innerHeight-vh*k)/2+(best.b+best.h/2)*u-size/2;
  found=found?{x:found.x*.5+x*.5,y:found.y*.5+y*.5,size:found.size*.5+size*.5}:{x,y,size};},200);
drawGuide=good=>{const b=box(),c=b.size/N,x=facing==='user'?innerWidth-b.x-b.size:b.x;g.clearRect(0,0,guide.width,guide.height);g.lineWidth=3;g.strokeStyle=good?'#3ddc84':'#ffffffaa';
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){g.beginPath();g.rect(x+j*c+4,b.y+i*c+4,c-8,c-8);g.stroke();}};
const grab0=grab;grab=()=>tab==='scan'?grab0():null;

/* style */
let look={round:.12,gap:.02,body:'auto',col:[]};try{Object.assign(look,JSON.parse(localStorage.getItem('look')));}catch(e){}
makeCube=()=>{model.clear();parts=[];const u=3/N,body=look.body==='auto'?(bodyDark?'#0d0d10':'#d5d8de'):look.body;
  const mat=new THREE.MeshLambertMaterial({color:body}),geo=new THREE.BoxGeometry(...Array(3).fill(u*(1-look.gap))),face=rounded(u*(.93-look.gap),Math.max(.001,u*look.round));
  const R=[...Array(N)].map((_,i)=>2*i-(N-1));
  for(const x of R)for(const y of R)for(const z of R){if(![x,y,z].some(v=>Math.abs(v)===N-1))continue;const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z).multiplyScalar(u/2);model.add(m);parts.push({m,g:[x,y,z]});}
  for(const t of stickers){const p=palette[t.c],col=look.col[t.c]||`rgb(${p.map(v=>v|0)})`;const m=new THREE.Mesh(face,new THREE.MeshLambertMaterial({color:new THREE.Color(col)}));
    m.position.copy(V(t.p).multiplyScalar(u/2).addScaledVector(V(t.n),u*(1-look.gap)/2+.006));m.quaternion.setFromUnitVectors(V([0,0,1]),V(t.n));model.add(m);parts.push({m,g:t.p});}};
const restyle=()=>{makeCube();try{localStorage.setItem('look',JSON.stringify(look));}catch(e){}};
function stylePanel(){
  [['Round corners','round',0,.4],['Space between pieces','gap',0,.2]].forEach(([name,key,a,b])=>{const i=el('input',el('label',panel,name+' ','row'));Object.assign(i,{type:'range',min:a,max:b,step:.01,value:look[key]});i.oninput=()=>{look[key]=+i.value;anim=null;restyle();};});
  const r=el('div',panel,'','row');[['Auto','auto'],['Black','#0d0d10'],['White','#e8eaf0']].forEach(([n,v])=>btn(r,n,()=>{look.body=v;restyle();}));
  const c=el('div',panel,'','row');palette.forEach((p,k)=>{const i=el('input',c);i.type='color';i.value=look.col[k]||'#'+p.map(v=>(v|0).toString(16).padStart(2,'0')).join('');i.oninput=()=>{look.col[k]=i.value;restyle();};});
  btn(c,'Reset',()=>{look={round:.12,gap:.02,body:'auto',col:[]};restyle();show('style');});
}

/* manual fill */
const STD=[[30,170,80],[215,40,45],[30,90,210],[255,130,20],[245,245,245],[255,215,30]],NAMES=['Front','Right','Back','Left','Top','Bottom'];
const blank=()=>FACES.map((_,f)=>Array.from({length:9},(_,i)=>i===4?f:-1));
let fill=blank(),brush=0;
function fillPanel(){
  panel.innerHTML='';el('div',panel,'Pick a color, then tap squares. Hold green in front and white on top.');
  const net=el('div',panel);net.id='net';
  [null,4,null,null,3,0,1,2,null,5,null,null].forEach(f=>{const d=el('div',net,'','face');d.style.gridTemplateColumns='repeat(3,1fr)';if(f===null)return;
    fill[f].forEach((c,i)=>{const s=el('i',d);s.dataset.on=1;s.title=NAMES[f];s.style.background=c<0?'#333950':`rgb(${STD[c]})`;s.onclick=()=>{if(i!==4){fill[f][i]=brush;fillPanel();}};});});
  const r=el('div',panel,'','row');STD.forEach((c,k)=>{btn(r,String(fill.flat().filter(x=>x===k).length),()=>{brush=k;fillPanel();},'pick'+(k===brush?' on':'')).style.background=`rgb(${c})`;});
  const a=el('div',panel,'','row');btn(a,'Clear',()=>{fill=blank();fillPanel();});
  btn(a,ic('solve','Solve this cube'),()=>{
    if(STD.some((_,k)=>fill.flat().filter(x=>x===k).length!==9))return say('Each color needs exactly 9 squares.');
    N=3;palette=STD.map(c=>[...c]);bodyDark=true;stickers=[];
    FACES.forEach((F,f)=>fill[f].forEach((c,k)=>{const p=V(F.n).multiplyScalar(2).addScaledVector(V(F.r),2*(k%3)-2).addScaledVector(V(F.u),2-2*(k/3|0));stickers.push({p:p.toArray(),n:[...F.n],c});}));
    phase='live';sol=null;makeCube();save();show('solve');solve();},'main');
}

/* solver player */
let sol=null,step=0,playing=false,speed=1,ready=false;
function valid(c){const j=c.toJSON(),perm=(a,n)=>new Set(a).size===n,sum=a=>a.reduce((x,y)=>x+y,0),par=a=>a.reduce((p,x,i)=>p+a.slice(i+1).filter(y=>y<x).length,0)%2;
  return perm(j.cp,8)&&perm(j.ep,12)&&sum(j.co)%3===0&&sum(j.eo)%2===0&&par(j.cp)===par(j.ep);}
function solve(){
  if(phase!=='live'||N!==3)return say('Fill or scan a 3×3 cube first.');
  say('Solving. This takes a few seconds.');
  setTimeout(()=>{try{const faces=FACES.map(F=>readFace(stickers,F)),map={};faces.forEach((f,i)=>map[f[4]]='FRBLUD'[i]);
    const c=Cube.fromString([4,1,0,5,3,2].map(i=>faces[i].map(x=>map[x]).join('')).join(''));
    if(!valid(c))return say('That cube is impossible. Check the colors in Fill.');
    if(c.isSolved())return say('This cube is already solved.');
    if(!ready){Cube.initSolver();ready=true;}
    sol=c.solve().trim().split(/\s+/);step=0;show('solve');say(sol.length+' turns. Keep the front side facing you.');
  }catch(e){say('Could not solve. Check the colors in Fill.');}},100);
}
function turn(dir){
  if(anim||!sol||(dir>0?step>=sol.length:step<=0))return;
  const t=sol[dir>0?step++:--step],f=t[0],a={R:0,L:0,U:1,D:1,F:2,B:2}[f],s='RUF'.includes(f)?1:-1;
  let q=t[1]==='2'?2:(t[1]==="'"?s:-s);if(dir<0&&q!==2)q=-q;
  const m={a,v:2*s,q};anim={m,t:0,dur:450/speed,set:parts.filter(p=>p.g[a]===m.v).map(p=>({p,pos:p.m.position.clone(),q:p.m.quaternion.clone()}))};
  show('solve');say(`Turn ${step} of ${sol.length}: ${t}`);
}
let wait=0;
animate=dt=>{
  if(!anim){if(playing&&(wait-=dt)<=0){if(sol&&step<sol.length)turn(1);else{playing=false;show(tab);}}return;}
  anim.t=Math.min(1,anim.t+dt/(anim.dur||220));const{m,t}=anim,r=new THREE.Quaternion().setFromAxisAngle(V([0,0,0]).setComponent(m.a,1),m.q*Math.PI/2*t*t*(3-2*t));
  anim.set.forEach(o=>{o.p.m.position.copy(o.pos).applyQuaternion(r);o.p.m.quaternion.copy(r).multiply(o.q);});
  if(t===1){stickers=moved(stickers,m);anim=null;makeCube();wait=200/speed;}
};
function solvePanel(){
  if(!sol){const r=el('div',panel,'','row');btn(r,ic('fill','Fill colors'),()=>show('fill'));btn(r,ic('scan','Use camera'),()=>{show('scan');reset();});btn(r,ic('solve','Solve'),solve,'main');return;}
  el('div',panel,`${step} / ${sol.length}`);const r=el('div',panel,'','row');
  btn(r,ic('prev','Back'),()=>{playing=false;turn(-1);});
  btn(r,playing?ic('pause','Pause'):ic('play','Start'),()=>{playing=!playing;wait=0;show('solve');},'main');
  btn(r,ic('next','Next'),()=>{playing=false;turn(1);});
  const s=el('select',r,[.1,.25,.5,1,2,3,5,10].map(v=>`<option value="${v}">${v}x</option>`).join(''));s.value=speed;s.onchange=()=>speed=+s.value;
}

/* tabs and layout */
const layout0=layout;
layout=()=>{layout0();if(tab==='scan')return;const size=Math.min(innerWidth*.92,innerHeight*.44),e=$('gl');e.style.left=(innerWidth-size)/2+'px';e.style.top='70px';renderer.setSize(size,size);};
addEventListener('resize',()=>layout());
function show(n){
  if(tab!==n){playing=false;}tab=n;panel.innerHTML='';panel.className=n==='fill'?'full':'';
  [...tabs.children].forEach(b=>b.className=b.dataset.t===n?'on':'');
  const scan=n==='scan';video.style.opacity=scan?1:0;$('bottom').hidden=!scan;$('gl').hidden=n==='fill';if(!scan)g.clearRect(0,0,guide.width,guide.height);
  if(scan)applyMirror();else{$('gl').style.transform='';target.setFromEuler(new THREE.Euler(.5,-.6,0));}
  if(n==='fill')fillPanel();if(n==='solve')solvePanel();if(n==='style')stylePanel();layout();
}
looksLikeCube=(c,d)=>{const ok=c.filter(({rgb,sd})=>{const M=Math.max(...rgb),s=(M-Math.min(...rgb))/(M||1);return sd<40&&((s>.35&&M>60)||(s<.28&&M>120));}).length;
  let gap=0,n=0;for(let k=1;k<N;k++)for(let j=0;j<N;j++){gap+=dist(lab(patch(d,k*160/N,(j+.5)*160/N,2).rgb),lab(patch(d,(k-.5)*160/N,(j+.5)*160/N,2).rgb));n++;}return ok>=c.length*.85&&gap/n>7;};

/* undo, save, restore */
const undo=btn($('bottom'),'Undo side',()=>{if(phase!=='scan'||!scans.length)return;scans.pop();last=null;stable=0;$('auto').checked=false;say('Side removed. '+FACES[scans.length].tip+' Then tap Capture side.');});
function save(){try{localStorage.setItem('cw',JSON.stringify({N,stickers,palette,bodyDark}));}catch(e){}}
const build0=build;build=()=>{sol=null;build0();save();undo.hidden=true;};
const reset0=reset;reset=()=>{sol=null;playing=false;reset0();$('auto').checked=true;undo.hidden=false;};
$('editDone').addEventListener('click',()=>{sol=null;save();});
btn($('start'),'Use without camera',()=>{$('start').hidden=true;reset();show('fill');});
btn($('start'),'Open last cube',()=>{let d;try{d=JSON.parse(localStorage.getItem('cw'));}catch(e){}
  if(!d)return $('err').textContent='No saved cube yet.';({N,stickers,palette,bodyDark}=d);phase='live';sol=null;makeCube();$('start').hidden=true;show('solve');});
show('scan');

/* 2.1: solid tiles, hue colors, lighter load, reliable follow, turn counter */
const nameOf=([r,g_,b])=>{const M=Math.max(r,g_,b),d=M-Math.min(r,g_,b);if(d/(M||1)<.28)return 4;
  let h=60*(M===r?(g_-b)/d:M===g_?2+(b-r)/d:4+(r-g_)/d);if(h<0)h+=360;return h<10||h>=330?1:h<42?3:h<80?5:h<170?0:h<270?2:1;};
el('style',document.head,`button,select{backdrop-filter:none;background:#252b4a;border:0;min-height:44px;box-shadow:0 2px 0 #0006}button.main{background:var(--hi)}button:active{transform:translateY(2px)}
#tabs{background:#0c0e1a;border-top:1px solid var(--line)}#msg{background:#0c0e1aee;font-weight:600}
.count{font-size:44px;font-weight:800;line-height:1}.track{width:min(340px,90vw);height:8px;border-radius:4px;background:#fff2}.track b{display:block;height:100%;border-radius:4px;background:var(--hi)}`);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
const cam0=startCam;startCam=async()=>{await cam0();try{await stream.getVideoTracks()[0].applyConstraints({width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}});}catch(e){}};

let now=null;const looks0=looksLikeCube;looksLikeCube=(c,d)=>{now=c;return looks0(c,d);};
drawGuide=()=>{g.clearRect(0,0,guide.width,guide.height);if(phase!=='scan'||!now)return;
  const b=box(),c=b.size/N,x=facing==='user'?innerWidth-b.x-b.size:b.x;
  now.forEach((cell,k)=>{const j=facing==='user'?N-1-k%N:k%N;g.fillStyle=`rgb(${STD[nameOf(cell.rgb)]})`;g.fillRect(x+j*c+5,b.y+(k/N|0)*c+5,c-10,c-10);});};

const cap0=capture;capture=c=>{const f=scans.length;palette=[[120,125,145],...STD];
  stickers.filter(t=>t.n+''===FACES[f].n+'').forEach((t,i)=>t.c=nameOf(c[i].rgb)+1);makeCube();cap0(c);};
const build1=build;build=()=>{const ids=scans.map(f=>f.map(nameOf));
  if(N!==3||STD.some((_,k)=>ids.flat().filter(x=>x===k).length!==9)||new Set(ids.map(f=>f[4])).size!==6){build1();return say('Some colors are unclear. Tap Fix colors and check them.');}
  palette=STD.map(c=>[...c]);stickers=[];
  FACES.forEach((F,f)=>ids[f].forEach((c,k)=>{const p=V(F.n).multiplyScalar(2).addScaledVector(V(F.r),2*(k%3)-2).addScaledVector(V(F.u),2-2*(k/3|0));stickers.push({p:p.toArray(),n:[...F.n],c});}));
  phase='live';sol=null;makeCube();save();target.identity();undo.hidden=true;$('cap').hidden=true;$('fix').hidden=false;now=null;layout();say('Inspection done. Show any side, then turn your cube.');};

const moveOf=t=>{const f=t[0],a={R:0,L:0,U:1,D:1,F:2,B:2}[f],s='RUF'.includes(f)?1:-1;return{a,v:2*s,q:t[1]==='2'?2:t[1]==="'"?s:-s};};
const ALL=[...'RLUDFB'].flatMap(f=>[f,f+"'",f+'2']);
let turnsSeen=0,view=null,prevKey='',hold=0;
recognise=c=>{if(anim||playing)return;const ids=c.map(x=>nameOf(x.rgb)),key=ids+'';hold=key===prevKey?hold+1:0;prevKey=key;
  const read=(list,f)=>turns4(readFace(list,FACES[f]).map(x=>nameOf(palette[x])));
  let best={score:0};FACES.forEach((_,f)=>read(stickers,f).forEach((t,k)=>{const score=t.filter((x,i)=>x===ids[i]).length,q=viewQuat(f,k),near=Math.abs(q.dot(target));
    if(score>best.score||(score===best.score&&near>best.near))best={score,near,q,f,k};}));
  if(best.score===ids.length){view=best;target.slerp(best.q,.6);return;}
  if(N===3&&view&&hold===3&&$('turns').checked){const hit=ALL.filter(n=>read(moved(stickers,moveOf(n)),view.f)[view.k]+''===key);
    if(hit.length===1){const m=moveOf(hit[0]);turnsSeen++;if(sol&&sol[step]===hit[0]){step++;}else sol=null;
      anim={m,t:0,dur:220,set:parts.filter(p=>p.g[m.a]===m.v).map(p=>({p,pos:p.m.position.clone(),q:p.m.quaternion.clone()}))};say(`Turn detected: ${hit[0]}. Total ${turnsSeen}.`);return;}}
  if(best.score>=ids.length*.75){view=best;target.slerp(best.q,.35);}};

const anim0=animate;animate=dt=>{anim0(dt);
  if(phase==='scan'){const f=scans.length?scans.length-1:0;model.quaternion.setFromEuler(new THREE.Euler(.45,-.6,0)).multiply(viewQuat(f,0));}};

const solve0=solve;solve=()=>{if(phase==='live'&&FACES.every(F=>new Set(readFace(stickers,F)).size===1)){sol=null;playing=false;return say('Your cube is already solved. No turns needed.');}solve0();};
solvePanel=()=>{if(!sol){const r=el('div',panel,'','row');btn(r,ic('fill','Fill colors'),()=>show('fill'));btn(r,ic('scan','Use camera'),()=>{show('scan');reset();});btn(r,ic('solve','Solve'),()=>solve(),'main');return;}
  el('div',panel,`${step} / ${sol.length}`,'count');el('div',panel,step<sol.length?`Next: ${sol[step]}. ${sol.length-step} turns left`:'Solved');
  el('div',panel,`<b style="width:${step/sol.length*100}%"></b>`,'track');const r=el('div',panel,'','row');
  btn(r,ic('prev','Back'),()=>{playing=false;turn(-1);});btn(r,playing?ic('pause','Pause'):ic('play','Start'),()=>{playing=!playing;wait=0;show('solve');},'main');btn(r,ic('next','Next'),()=>{playing=false;turn(1);});
  const s=el('select',r,[.1,.25,.5,1,2,3,5,10].map(v=>`<option value="${v}">${v}x</option>`).join(''));s.value=speed;s.onchange=()=>speed=+s.value;};
show(tab);

/* 2.2: stickerless cubes and busy backgrounds */
$('frame').checked=false;
looksLikeCube=(c,d)=>{now=c;
  const ok=c.filter(({rgb,sd})=>{const M=Math.max(...rgb),s=(M-Math.min(...rgb))/(M||1);return sd<45&&((s>.5&&M>60)||(s<.2&&M>150));}).length;
  if(ok<c.length*.85)return false;
  if(c.some(x=>nameOf(x.rgb)!==4))return true;
  let gap=0;for(let k=1;k<N;k++)gap=Math.max(gap,dist(lab(patch(d,k*160/N,80,2).rgb),lab(patch(d,(k-.5)*160/N,80,2).rgb)));return gap>3;};

/* 3.0: live color sync, camera switch fallback, style presets */
let syncOn=false;
function startSync(){
  reset();N=3;palette=STD.map(c=>[...c]);stickers=[];
  FACES.forEach((F,f)=>{for(let k=0;k<9;k++){const p=V(F.n).multiplyScalar(2).addScaledVector(V(F.r),2*(k%3)-2).addScaledVector(V(F.u),2-2*(k/3|0));stickers.push({p:p.toArray(),n:[...F.n],c:f});}});
  phase='live';makeCube();syncOn=true;now=null;$('follow').checked=false;$('cap').hidden=true;undo.hidden=true;layout();
  say('Live sync on. Show your cube, then turn it slowly.');
}
btn($('bottom'),'Live sync',startSync,'main');
const reset2=reset;reset=()=>{syncOn=false;$('follow').checked=true;reset2();};
const rec2=recognise;recognise=c=>{if(!syncOn)rec2(c);};
const sy=document.createElement('canvas'),sx=sy.getContext('2d',{willReadFrequently:true});
setInterval(()=>{
  const vw=video.videoWidth,vh=video.videoHeight;if(!syncOn||tab!=='scan'||!vw||!$('start').hidden||!$('settings').hidden)return;
  const W=sy.width=90,H=sy.height=Math.round(90*vh/vw);sx.drawImage(video,0,0,W,H);const d=sx.getImageData(0,0,W,H).data;
  const m=new Int8Array(W*H).fill(-1);
  for(let i=0;i<W*H;i++){const p=[d[i*4],d[i*4+1],d[i*4+2]],M=Math.max(...p),s=(M-Math.min(...p))/(M||1);if(s>.6&&M>90)m[i]=nameOf(p);}
  let best=null;
  for(let i=0;i<W*H;i++){if(m[i]<0)continue;const st=[i],f=[0,1,2,3,4,5].map(()=>({n:0,x:0,y:0}));let n=0;
    const take=p=>{const c=f[m[p]];c.n++;c.x+=p%W;c.y+=p/W|0;n++;m[p]=-1;};take(i);
    const kinds=[];while(st.length){const p=st.pop();for(const q of[p+1,p-1,p+W,p-W,p+2*W,p-2*W])if(m[q]>=0){take(q);st.push(q);}}
    if(!best||n>best.n)best={n,f};}
  if(!best||best.n<150)return;
  const [a,b]=best.f.map((c,k)=>({...c,k})).sort((x,y)=>y.n-x.n),two=b.n>best.n*.15&&(a.k>3?b.k<4:(b.k>3||(a.k-b.k)%2!==0));
  if((a.n+(two?b.n:0))<best.n*.7)return;
  const nA=V(FACES[a.k].n);
  if(!two){const fix=new THREE.Quaternion().setFromUnitVectors(nA.clone().applyQuaternion(target),V([0,0,1]));target.premultiply(fix);return;}
  const dir=new THREE.Vector2(b.x/b.n-a.x/a.n,a.y/a.n-b.y/b.n).normalize(),t=Math.min(.8,Math.atan(b.n/a.n)),S=Math.sin(t),C=Math.cos(t);
  const nB=V(FACES[b.k].n),vA=V([-dir.x*S,-dir.y*S,C]),vB=V([dir.x*C,dir.y*C,S]);
  const basis=(x,y)=>new THREE.Matrix4().makeBasis(x,y,x.clone().cross(y));
  target.setFromRotationMatrix(basis(vA,vB).multiply(basis(nA,nB).transpose()));
},80);

/* camera switch: if the phone will not release the camera, reload on the other one */
$('flip').onclick=async()=>{if(flipping)return;flipping=true;const old=facing;facing=old==='user'?'environment':'user';
  try{await startCam();}catch(e){try{localStorage.setItem('flip',facing);save();location.reload();return;}catch(x){say('Camera switch failed: '+e.name);}}flipping=false;};
(async()=>{let f;try{f=localStorage.getItem('flip');localStorage.removeItem('flip');}catch(e){}
  if(!f)return;facing=f;await sleep(1200);
  try{await startCam();}catch(e){facing=f==='user'?'environment':'user';try{await startCam();}catch(x){return;}say('The other camera did not open: '+e.name);}
  $('start').hidden=true;reset();})();

/* style presets */
const LOOKS={Speed:{round:.22,gap:.015,body:'auto',col:['#00d455','#ff2448','#1fb6ff','#ff8a00','#ffffff','#ffe600']},
  Pillow:{round:.4,gap:.04,body:'#0d0d10',col:[]},Classic:{round:.06,gap:.02,body:'#0d0d10',col:['#009b48','#b71234','#0046ad','#ff5800','#ffffff','#ffd500']},
  Frost:{round:.18,gap:.03,body:'#e8eaf0',col:['#5fd39a','#ff7b8a','#72a8ff','#ffb46b','#ffffff','#ffe98a']},
  Neon:{round:.25,gap:.08,body:'#0d0d10',col:['#39ff14','#ff1f6b','#00e5ff','#ff9100','#f4f4ff','#f7ff00']}};
const style0=stylePanel;stylePanel=()=>{const r=el('div',panel,'','row');
  Object.entries(LOOKS).forEach(([n,v])=>btn(r,n,()=>{look={...v,col:[...v.col]};anim=null;restyle();show('style');}));style0();};
show(tab);
