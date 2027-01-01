const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert')
const saved=new Map(),events={},cache=new Map()
const sw=vm.createContext({URL,Request:class {constructor(path){this.path=path}},
 self:{addEventListener:(k,fn)=>events[k]=fn,skipWaiting(){},clients:{claim(){}},registration:{scope:'https://test/'}},
 caches:{open:async()=>({addAll:async files=>files.map(r=>r.path).forEach(name=>cache.set(new URL(name,'https://test/').href,fs.readFileSync('dist/'+(name==='./'?'index.html':name)))),match:async r=>cache.get(r.url)}),keys:async()=>[]},
 fetch(){throw Error('offline')}
})
vm.runInContext(fs.readFileSync('dist/sw.js','utf8'),sw)
async function run(){
 for(const id of ['install','activate'])await new Promise(resolve=>events[id]({waitUntil:resolve}))
 for(const url of cache.keys())assert((await new Promise(resolve=>events.fetch({request:{url,method:'GET'},respondWith:resolve}))).length)
 const nodes={}
 function el(){return {style:{setProperty(){}},classList:{add(){},toggle(){}},replaceChildren(){},append(){},setAttribute(){},firstElementChild:{setAttribute(){}},clientWidth:250,clientHeight:300,setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0}),close(){},remove(){}}}
 const context=vm.createContext({document:{getElementById:id=>nodes[id]??=el(),createElement:el,querySelector:id=>nodes[id]??=el(),body:el()},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},innerHeight:850,ResizeObserver:class{observe(){}},setTimeout,clearTimeout,fetch:async file=>({json:()=>JSON.parse(cache.get('https://test/'+file))})})
 const exec=s=>vm.runInContext(s,context)
 for(const name of ['engine','game'])exec(fs.readFileSync('dist/'+name+'.js','utf8'))
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(exec('level'),'1')
 nodes.hint.onclick();assert.equal(exec('opened.size'),1)
 nodes.shuffle.onclick();let letters=exec("rack.join('')")
 exec("start(read('level'))");assert.equal(exec('opened.size'),1);assert.equal(exec("rack.join('')"),letters)
 for(const word of ['AMOR','RAMO','MAR','ARO']){
  const events=[...word].map(c=>{const {x,y}=exec('points[rack.indexOf("'+c+'")]');return {pointerId:1,clientX:x,clientY:y,preventDefault(){}}})
  nodes.wheel.onpointerdown(events[0]);events.slice(1).forEach(e=>nodes.wheel.onpointermove(e))
  assert.equal(nodes.word.textContent,word)
  nodes.wheel.onpointerup(events.at(-1))
 }
 assert(exec('busy'))
 await new Promise(resolve=>setTimeout(resolve,2100))
 assert.equal(exec('level'),'2')
 exec("$('number')").value='1234567890123456789012345'
 nodes.form.onsubmit({preventDefault(){}})
 assert.equal(exec('level'),nodes.number.value)
 console.log('passed simulated input, hint, save/restore, completion, next level, jump, offline routes',cache.size)
}
run()
