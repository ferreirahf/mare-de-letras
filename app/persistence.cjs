const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const files=new Map()
const root={async getFileHandle(name){return {
 async getFile(){return {text:async()=>files.get(name)}},
 async createSyncAccessHandle(){return {
  truncate(){files.set(name,'')},write(bytes){files.set(name,new TextDecoder().decode(bytes));return bytes.length},flush(){},close(){}
 }}
}}}
const storage={getDirectory:async()=>root,persisted:async()=>false,persist:async()=>true}
const src=name=>fs.readFileSync('dist/'+name+'.js','utf8')
class Worker{
 constructor(){
  this.context=vm.createContext({navigator:{storage},postMessage:data=>this.onmessage({data}),TextEncoder})
  vm.runInContext(src('storage-worker'),this.context)
 }
 postMessage(data){this.context.onmessage({data:structuredClone(data)})}
}
const items=new Map([['mare1:level','"14"'],['mare1:14','{"opened":["1,0"],"rack":["A"]}'],['mare1:sound','false']])
const localStorage={get length(){return items.size},key:i=>[...items.keys()][i],getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)}
const wait=()=>new Promise(resolve=>setImmediate(resolve))
let updates=0,refresh=0
function launch(){
 const listeners={},nodes={}
 const listen=(k,f)=>listeners[k]=f
 const sw={controller:{},ready:Promise.resolve(),addEventListener:listen,getRegistration:async()=>({updateViaCache:'none',update:async()=>updates++})}
 const c=vm.createContext({Worker,localStorage,navigator:{storage,serviceWorker:sw,onLine:true},window:{addEventListener:listen},document:{addEventListener:listen},location:{reload:()=>refresh++},setTimeout,clearTimeout,$:id=>nodes[id]??={}})
 const run=s=>vm.runInContext(s,c)
 const game=src('game')
 run('let pointer=null,busy=false,panel={open:false};'+game.slice(game.indexOf('const VERSION'),game.indexOf('let audible'))+game.slice(game.indexOf('let checking')))
 return {run,listeners,nodes}
}
async function test(){
 let {run,listeners,nodes}=launch()
 await run('restore()')
 assert.equal(run('state.level'),'14')
 assert.equal(run('state.sound'),false)
 assert.equal(run('state[14].opened[0]'),'1,0')
 assert(src('sw').includes('mare-'+run('VERSION')))
 await run('persist()')
 run("write('level','14');write('level','15');write('level','16')")
 await wait()
 assert.equal(files.size,2)
 assert.equal(run('confirmed'),3)
 assert.match(nodes.storage.textContent,/persistente/)
 assert.equal(updates,1)
 listeners.visibilitychange();await wait()
 assert.equal(updates,2)
 run('navigator.onLine=false');listeners.visibilitychange();await wait()
 assert.equal(updates,2)
 run('navigator.onLine=true');listeners.online();await wait()
 assert.equal(updates,3)
 listeners.controllerchange();assert.equal(refresh,1)
 items.clear()
 let restored=launch()
 await restored.run('restore()')
 assert.equal(restored.run('state.level'),'16')
 files.set('mare-1.json','partial')
 restored=launch()
 await restored.run('restore()')
 assert.equal(restored.run('state.level'),'15')
 console.log('Passed legacy migration, file recovery, persistence, updates and reconnect')
}
test()
