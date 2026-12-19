import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('src/data/signals.json'))
assert.equal(data.length,63)
for(const [g,n] of Object.entries({T:35,D:13,A:10,X:5})){
for(let i=1;i<=n;i++){
const id=g+String(i).padStart(2,'0')
const s=data.find(x=>x.id===id)
assert.equal(s.group,g)
assert.ok(s.response&&s.warnings&&s.howTo&&s.meaning&&existsSync('public'+s.imageUrl))
if(g==='D')assert.ok(s.direction.surfaceToDiver&&s.direction.diverToSurface)
}}
const get=id=>data.find(x=>x.id===id)
for(const id of ['T20','X01'])assert.equal(get(id).status,'proposed')
assert.match(get('D10').name,/Hai giật rồi một lắc/)
assert.match(get('D13').meaning,/chưa gán/)
assert.match(get('T24').warnings,/nửa bình/)
assert.match(get('X03').warnings,/không.*OK/)
console.log('63/63')
