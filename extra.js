/* Cube CW extras: solver, torch, undo, saved cube, app voice */
const app=window.CW;
function btn(text,parent,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;$(parent).appendChild(b);return b;}
if(app){$('full').hidden=true;goFull=()=>{};$('go').textContent='Start camera';
  say=t=>{$('msg').textContent=t;if($('voice').checked)app.speak(t);};}
let torch=false,solution=null,step=0,turnsWas=true;
btn('Light','top',async()=>{const t=stream&&stream.getVideoTracks()[0];
  if(!t||!t.getCapabilities||!t.getCapabilities().torch)return say('This camera has no light the app can use.');
  torch=!torch;await t.applyConstraints({advanced:[{torch}]});});
const undo=btn('Undo side','bottom',()=>{if(phase!=='scan'||!scans.length)return;scans.pop();last=null;stable=0;$('auto').checked=false;say('Side removed. '+FACES[scans.length].tip+' Then tap Capture side.');});
const solveBtn=btn('Solve','bottom',startSolve);solveBtn.className='main';
const next=btn('Next move','bottom',nextMove);next.className='main';
function mode(){const live=phase==='live';undo.hidden=live;solveBtn.hidden=!(live&&N===3&&!solution);next.hidden=!solution;}
function stopSolve(){if(solution){solution=null;$('turns').checked=turnsWas;}mode();}
function valid(c){const j=c.toJSON(),perm=(a,n)=>new Set(a).size===n&&a.every(x=>x>=0&&x<n),sum=a=>a.reduce((x,y)=>x+y,0),
  par=a=>a.reduce((p,x,i)=>p+a.slice(i+1).filter(y=>y<x).length,0)%2;
  return perm(j.cp,8)&&perm(j.ep,12)&&sum(j.co)%3===0&&sum(j.eo)%2===0&&par(j.cp)===par(j.ep);}
let ready=false;
function startSolve(){
  if(anim)return;say('Solving. This takes a few seconds.');
  setTimeout(()=>{try{
    const faces=FACES.map(F=>readFace(stickers,F)),names='FRBLUD',map={};
    faces.forEach((f,i)=>map[f[4]]=names[i]);
    const str=[4,1,0,5,3,2].map(i=>faces[i].map(c=>map[c]).join('')).join('');
    const c=Cube.fromString(str);
    if(Object.keys(map).length!==6||!valid(c))return say('These colors make an impossible cube. Tap Fix colors and check each side.');
    if(c.isSolved())return say('Your cube is already solved.');
    if(!ready){Cube.initSolver();ready=true;}
    solution=c.solve().trim().split(/\s+/);step=0;turnsWas=$('turns').checked;$('turns').checked=false;target.identity();mode();
    say(`${solution.length} moves. Hold your first side facing you, same way up, then tap Next move.`);
  }catch(e){say('Could not solve. Check the colors with Fix colors.');}},300);
}
function nextMove(){
  if(anim||!solution)return;
  const t=solution[step++],f=t[0],a={R:0,L:0,U:1,D:1,F:2,B:2}[f],sign='RUF'.includes(f)?1:-1;
  const m={a,v:2*sign,q:t[1]==='2'?2:(t[1]==="'"?sign:-sign)};
  anim={m,t:0,set:parts.filter(p=>p.g[a]===m.v).map(p=>({p,pos:p.m.position.clone(),q:p.m.quaternion.clone()}))};
  const words={R:'right',L:'left',U:'top',D:'bottom',F:'front',B:'back'};
  say(`${step} of ${solution.length}: ${t}. Turn the ${words[f]} side ${t[1]==='2'?'twice':t[1]?'counterclockwise':'clockwise'}.`);
  if(step===solution.length){stopSolve();setTimeout(()=>say('Solved!'),2500);}
}
function save(){try{localStorage.setItem('cw',JSON.stringify({N,stickers,palette,bodyDark}));}catch(e){}}
const build0=build;build=()=>{build0();save();mode();};
const reset0=reset;reset=()=>{stopSolve();reset0();$('auto').checked=true;mode();};
$('editDone').addEventListener('click',()=>{stopSolve();save();});
btn('Open last cube','start',async()=>{
  let d;try{d=JSON.parse(localStorage.getItem('cw'));}catch(e){}
  if(!d)return $('err').textContent='No saved cube yet. Scan one first.';
  try{await startCam();}catch(e){return $('err').textContent='Camera did not start. Allow camera access and try again.';}
  $('start').hidden=true;({N,stickers,palette,bodyDark}=d);$('size').value=N;phase='live';solution=null;makeCube();target.identity();
  $('cap').hidden=true;$('fix').hidden=false;layout();mode();say('Saved cube opened.');});
mode();
