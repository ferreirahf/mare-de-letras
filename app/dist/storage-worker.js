// Alternate slots so an interrupted write never replaces the last good snapshot.
let root,queue=Promise.resolve()
async function readSlot(i){
 try{
  const file=await (await root.getFileHandle('mare-'+i+'.json')).getFile()
  const data=JSON.parse(await file.text())
  if(Number.isSafeInteger(data.rev)&&data.state?.level)return data
 }catch{}
}
async function handle(data){
 if(data===null){
  root=await navigator.storage.getDirectory()
  const saves=await Promise.all([readSlot(0),readSlot(1)])
  postMessage({loaded:saves.filter(Boolean).sort((a,b)=>b.rev-a.rev)[0]||null})
  return
 }
 const file=await root.getFileHandle('mare-'+(data.rev%2)+'.json',{create:true})
 const bytes=new TextEncoder().encode(JSON.stringify(data))
 if(file.createSyncAccessHandle){
  const stream=await file.createSyncAccessHandle()
  try{
   stream.truncate(0)
   if(stream.write(bytes,{at:0})!==bytes.length)throw Error('short write')
   stream.flush()
  }finally{stream.close()}
 }else{
  const stream=await file.createWritable()
  await stream.write(bytes);await stream.close()
 }
 postMessage({saved:data.rev})
}
onmessage=e=>{queue=queue.then(()=>handle(e.data)).catch(()=>postMessage({error:true}))}
