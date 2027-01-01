const puzzle=require('./dist/engine'),words=require('./dist/lexico'),groups=require('./dist/grupos'),assert=require('node:assert')
for(let i=1;i<=1000;i++){
const p=puzzle(String(i),words,groups)
if(i<=6||i%100===0)console.log(i,p.width,p.height,p.positions.map(x=>x.w))
assert(p.positions.length>=3)
for(const {w,keys} of p.positions){
assert(words.includes(w),w)
assert.equal(keys.map(k=>p.cells.get(k).c).join(''),w)
let rack=p.letters.join('')
for(const c of w){assert(rack.includes(c));rack=rack.replace(c,'')}
}
}
