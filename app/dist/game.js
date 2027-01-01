'use strict'
const $=id=>document.getElementById(id)
const board=$('board'),wheel=$('wheel'),panel=$('panel'),shown=$('word')
let words,groups,p,level,opened,rack,points=[],path=[],pointer=null,finish,timer,busy=false,ctx
const VERSION='1.1.0'
$('version').textContent='Versão '+VERSION
let state={},rev=0,worker,confirmed=0,mirror=false,persistent=false
const keyName='mare.snapshot'
function read(key,fallback){return state[key]??fallback}
function storageStatus(){
 $('storage').textContent=worker&&confirmed===rev&&rev?
  '✓ Progresso guardado no dispositivo'+(persistent?' · Armazenamento persistente':''):
  worker?'A guardar no dispositivo…':mirror?'Progresso guardado no navegador':'Não foi possível guardar o progresso.'
}
function write(key,val){
 state[key]=val
 if(key!=='level'&&key!=='sound')return
 const snapshot={rev:++rev,state}
 try{localStorage.setItem(keyName,JSON.stringify(snapshot));mirror=true}catch{mirror=false}
 if(worker)worker.postMessage(snapshot)
 storageStatus()
}
async function restore(){
 let backup
 try{
  backup=JSON.parse(localStorage.getItem(keyName))
  if(!backup){
   for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i)
    if(/^mare1:(level|sound|[0-9]+)$/.test(k))state[k.slice(6)]=JSON.parse(localStorage.getItem(k))
   }
  }
 }catch{}
 if(backup?.state){state=backup.state;rev=backup.rev}
 try{
  if(!navigator.storage?.getDirectory)return
  worker=new Worker('./storage-worker.js')
  await new Promise(resolve=>{
   const fail=()=>{clearTimeout(timeout);worker?.terminate();worker=null;storageStatus();resolve()}
   const timeout=setTimeout(fail,4000)
   worker.onerror=fail
   worker.onmessage=({data})=>{
    if(data.error)return fail()
    if('loaded' in data){
     clearTimeout(timeout)
     if(data.loaded?.rev>rev){state=data.loaded.state;rev=data.loaded.rev}
     resolve()
    }else{confirmed=data.saved;storageStatus()}
   }
   worker.postMessage(null)
  })
 }catch{worker=null}
}
async function persist(){
 try{
  persistent=await navigator.storage.persisted()||await navigator.storage.persist()
  storageStatus()
 }catch{}
}
let audible=read('sound',true)
function soundIcon(){
 $('on').style.display=audible?'':'none'
 $('off').style.display=audible?'none':''
 $('sound').setAttribute('aria-pressed',audible)
}
function tick(high=false){
 if(!audible)return
 try{
 ctx??=new AudioContext()
 if(ctx.state==='suspended')ctx.resume()
 const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime
 osc.frequency.value=high?820:480
 osc.frequency.exponentialRampToValueAtTime(high?1250:320,now+.07)
 osc.connect(gain);gain.connect(ctx.destination)
 gain.gain.setValueAtTime(.055,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.15)
 osc.start();osc.stop(now+.16)
 }catch{}
}
soundIcon()
$('sound').onclick=()=>{if(!p)return;audible=!audible;soundIcon();write('sound',audible);tick()}
function save(){write(level,{opened:[...opened],rack});write('level',level)}
function msg(s,delay=1250){clearTimeout(timer);shown.textContent=s;if(delay)timer=setTimeout(()=>shown.textContent='',delay)}
function resize(){
 if(!p)return
 const gap=Math.min(5,Math.max(2,Math.floor(25/p.width)))
 const u=Math.floor(Math.min(56,($('space').clientWidth+gap)/p.width,($('space').clientHeight-innerHeight*.033+gap)/p.height)-gap)
 board.style.setProperty('--gap',gap+'px')
 board.style.setProperty('--u',u+'px')
 drawWheel()
}
function drawWheel(){
 const side=wheel.clientWidth,count=rack.length,diam=side*Math.min(.255,2.01/count)
 wheel.style.setProperty('--font',diam*.59+'px')
 wheel.style.setProperty('--diam',diam+'px')
 $('letters').replaceChildren()
 points=rack.map((c,i)=>{
  const angle=i*2*Math.PI/count,x=side*(.5+.34*Math.sin(angle)),y=side*(.5-.34*Math.cos(angle))
  let el=document.createElement('span')
  el.textContent=c;el.className='letter';el.style.left=x+'px';el.style.top=y+'px'
  $('letters').append(el)
  return {x,y,el,r:diam*.56}
 })
 trace()
}
function trace(cursor){
 points.forEach(({el},i)=>el.classList.toggle('selected',path.includes(i)))
 let pts=path.map(i=>points[i])
 if(cursor&&pts.length)pts.push(cursor)
 $('lines').firstElementChild.setAttribute('points',pts.map(a=>a.x+','+a.y).join(' '))
}
function reset(){
 path=[];pointer=null;trace()
}
function start(id){
 clearTimeout(finish);busy=false;reset();msg('')
 level=id
 p=puzzle(level,words,groups)
 let old=read(id,{})
 rack=old.rack||p.letters;opened=new Set(old.opened)
 $('level').textContent='Nível '+level
 $('guide').textContent=id==='1'?'Desliza pelas letras para formar palavras':''
 board.replaceChildren()
 for(let [key,a] of p.cells){
  const el=document.createElement('div')
  el.className='tile';el.style.gridColumn=a.x-p.l+1;el.style.gridRow=a.y-p.t+1
  if(opened.has(key)){el.classList.add('filled');el.textContent=a.c}
  a.el=el;board.append(el)
 }
 resize();save();progress()
}
function progress(){
 const done=p.positions.filter(pos=>pos.keys.every(k=>opened.has(k))).length
 $('progress').innerHTML=p.positions.map((_,i)=>i<done?'<i class="done"></i>':'<i></i>').join('')
 $('progress').setAttribute('aria-label',done+' de '+p.positions.length+' palavras')
 if(opened.size!==p.cells.size)return
 busy=true
 $('guide').textContent=''
 msg('Muito bem!',0)
 for(let i=0;i<80;i++){
  const el=document.createElement('b')
  el.className='conf';el.style.left=Math.random()*100+'vw'
  el.style.background=['#ffc345','#ff7995','#6ef5db','#fff5dc','#a18aff'][i%5]
  el.style.setProperty('--drift',(Math.random()-.5)*35+'vw')
  el.style.animationDelay=Math.random()*.48+'s';document.body.append(el)
  setTimeout(()=>el.remove(),2500)
 }
 finish=setTimeout(()=>start(String(BigInt(level)+1n)),2000)
}
function reveal(keys){
 let i=0
 for(const k of keys){
  if(opened.has(k))continue
  opened.add(k)
  const {el,c}=p.cells.get(k)
  el.textContent=c;el.classList.add('filled','pop');el.style.animationDelay=60*i+++'ms'
 }
 tick(true);save();progress()
}
$('hint').onclick=()=>{
 if(!p||busy||pointer!==null)return
 const hidden=[...p.cells.keys()].filter(k=>!opened.has(k))
 msg('');reveal([hidden[Math.floor(Math.random()*hidden.length)]])
}
$('shuffle').onclick=()=>{
 if(!p||busy||pointer!==null)return
 const orig=rack.join('')
 do{for(let i=rack.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[rack[i],rack[j]]=[rack[j],rack[i]]}}while(orig===rack.join('')&&new Set(rack).size>1)
 drawWheel();save();tick()
}
function selection(){return path.map(i=>rack[i]).join('')}
function move(e){
 const bounds=wheel.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top
 const i=points.findIndex(a=>Math.hypot(x-a.x,y-a.y)<a.r)
 if(i>=0){
  if(!path.includes(i)){path.push(i);tick()}
  else if(i===path[path.length-2])path.pop()
  msg(selection(),0)
 }
 trace({x,y})
}
wheel.onpointerdown=e=>{
 if(!p||busy||pointer!==null)return
 e.preventDefault();pointer=e.pointerId;wheel.setPointerCapture(pointer);move(e)
}
wheel.onpointermove=e=>{if(pointer===e.pointerId)move(e)}
wheel.onpointercancel=wheel.onlostpointercapture=e=>{if(pointer===e.pointerId){reset();msg('')}}
wheel.onpointerup=e=>{
 if(pointer!==e.pointerId)return
 move(e);const w=selection();reset()
 const hit=p.positions.find(a=>a.w===w)
 if(!hit)msg(w.length<3?'':words.includes(w)?'Não está na grelha':'Tenta outra vez')
 else if(hit.keys.every(k=>opened.has(k)))msg('Já encontrada')
 else{msg(w,550);reveal(hit.keys)}
}
function openMenu(focus){
 if(!p||busy)return
 reset();msg('');$('number').value=level;panel.showModal()
 if(focus){$('number').focus();$('number').select()}
}
$('menu').onclick=()=>openMenu(false)
$('jump').onclick=()=>openMenu(true)
$('close').onclick=()=>panel.close()
document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 let id=String(BigInt($('number').value))
 if(id==='0'){$('number').value=1;return}
 panel.close()
 if(read(id,{}).opened?.length===puzzle(id,words,groups).cells.size)write(id,{})
 start(id)
}
new ResizeObserver(resize).observe($('space'))
Promise.all([...['lexico','grupos'].map(k=>fetch(k+'.json').then(r=>r.json())),restore()]).then(data=>{
 ;[words,groups]=data;audible=read('sound',true);soundIcon();start(read('level','1'));persist()
}).catch(()=>msg('Volta a abrir com internet',0))
let checking=false,reloading=false
function applyUpdate(){
 if(reloading)return
 if(pointer!==null||busy||panel.open||(!mirror&&worker&&rev!==confirmed)){
  setTimeout(applyUpdate,400);return
 }
 if(rev&&!mirror&&(!worker||confirmed!==rev))return
 reloading=true;location.reload()
}
async function checkUpdates(){
 if(checking)return
 checking=true
 const info=$('updates')
 info.textContent='A procurar atualizações…'
 try{
  const sw=navigator.serviceWorker
  let reg=await sw.getRegistration()
  if(!reg||reg.updateViaCache!=='none')reg=await sw.register('./sw.js',{updateViaCache:'none'})
  sw.ready.then(()=>{$('status').textContent='✓ Pronto para jogar offline'})
  if(navigator.onLine===false)throw Error()
  await reg.update()
  info.textContent=reg.installing||reg.waiting?'A instalar atualização…':'Verificação concluída às '+new Date().toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})
 }catch{
  info.textContent='Sem ligação às atualizações'
  if(!navigator.serviceWorker?.controller)$('status').textContent='Modo offline por confirmar'
 }finally{checking=false}
}
if(typeof navigator!=='undefined'&&navigator.serviceWorker){
 const sw=navigator.serviceWorker
 let controlled=!!sw.controller
 sw.addEventListener('controllerchange',()=>{
  if(controlled)applyUpdate()
  controlled=true
 })
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdates()})
 window.addEventListener('pageshow',e=>{if(e.persisted)checkUpdates()})
 window.addEventListener('online',checkUpdates)
 checkUpdates()
}
