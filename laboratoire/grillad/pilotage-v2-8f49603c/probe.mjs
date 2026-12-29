// Exécution en mémoire. Fournir sur stdin uniquement le worker public du commit indiqué.
import {strict as check} from 'node:assert'
import {createHash} from 'node:crypto'
import {makeInbox,inspect,driveAction} from './adapter.mjs'
import {readFileSync} from 'node:fs'
const bytes=readFileSync(0)
check.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),'bafbfedd366bae295728e872032ea1ff42dc3a3b')
const {validateArchiveScope}=await import('data:text/javascript;base64,'+bytes.toString('base64'))
let calls=0
const eq=(v,w)=>{check.equal(v,w);calls++}
const base={product:'grillad',project:'grillad',package:'cm.naxa.grillad',environment:'sandbox',org:'O',site:'S',user:'A',session:'A1',installation:'I',generation:'1',live:true,role:'owner',inbox:true,consent:true,channel:true,system:true,backup:true}
const ping={kind:'inbox',app:'grillad'}
const ref='a'.repeat(32)
function setup(){
 let d={c:{...base},e:{...base,id:ref,active:true,authorized:true,sent:10,until:5000},t:20}
 const port=makeInbox(()=>d.c,()=>d.e,()=>d.t)
 return [d,port]
}
{
 const [d,p]=setup()
 eq(p.notify(ping),'neutral')
 eq(p.notify({...ping,url:'local'},ref),'neutral')
 eq(p.notify({...ping,app:'foreign'},ref),'neutral')
 eq(p.notify({...ping,kind:'action'},ref),'neutral')
 const id=p.notify(ping,ref)
 eq(p.notify(ping,ref),'neutral')
 eq(p.open('other'),'neutral')
 eq(p.open(id),'internal-inbox')
 eq(p.open(id),'neutral')
}
for(const key of ['product','environment','package','project','user','installation','site','generation','org','session','inbox','live','system','channel','consent']){
 const [d,p]=setup(),id=p.notify(ping,ref)
 d.c[key]=typeof d.c[key]==='boolean'?false:'changed'
 eq(p.open(id),'neutral')
 d.c={...base}
 eq(p.open(id),'neutral')
}
for(const mutate of [d=>d.t=5000,d=>d.t=19,d=>d.e.active=false,d=>d.e.authorized=false,d=>d.e.id='other',d=>d.e=null,d=>d.c=null]){
 const [d,p]=setup(),id=p.notify(ping,ref)
 mutate(d);eq(p.open(id),'neutral')
}
{
 const [d,p]=setup(),id=p.notify(ping,ref)
 p.invalidate();eq(p.open(id),'neutral')
 d.e.until=3600011;eq(setupInvalid(d),'neutral')
 function setupInvalid(d){return makeInbox(()=>d.c,()=>d.e,()=>d.t).notify(ping,ref)}
}
console.log('inbox',calls)
const count=calls
const tables='items cash cash_recounts preparations stock_adjustments sales cash_receipts expenses purchases targets dimension_targets service_policy service_revisions daily_summary attendance_policy attendance attendance_corrections missing_departures missing_arrivals notice_preference notice_read backup_preferences'.split(' ')
for(const version of [1,2,3]){
 const x={org:'O',site:'S',format:'grillad-business-export-v'+version,tables:Object.fromEntries(tables.slice(0,[0,14,21,22][version]).map(n=>[n,[]]))}
 const row={org:'O',site:'S'}
 x.tables.items.push(row)
 const preview=(obj,other={},record={},broken=false)=>{
   const b=Buffer.from(JSON.stringify(obj))
   const r={...base,envelope:'grillad-backup-v1',verified:true,version,digest:createHash('sha256').update(b).digest('hex'),...record}
   if(broken)b[0]^=1
   return inspect(()=>({...base,...other}),r,b,validateArchiveScope)
 }
 eq(preview(x),'preview-only')
 for(const other of [{user:'B'},{site:'different'},{role:'staff'},{backup:false},{live:false},{session:'other'},{installation:'different'}])eq(preview(x,other),'neutral')
 for(const r of [{envelope:'other'},{verified:false},{version:4},{user:'B'}])eq(preview(x,{},r),'neutral')
 eq(preview(x,{},{},true),'neutral')
 eq(preview({...x,format:'grillad-business-export-v4'}),'neutral')
 eq(preview({...x,tables:{...x.tables,extra:[]}}),'neutral')
 eq(preview({...x,tables:{...x.tables,items:[{...row,org:'outside'}]}}),'neutral')
 if(version>=2)eq(preview({...x,tables:{...x.tables,attendance:[{...row,photo:'blocked'}]}}),'neutral')
 if(version===3)eq(preview({...x,tables:{...x.tables,backup_preferences:[{...row,actor:'B'}]}}),'neutral')
}
for(const op of ['drive_begin','status','now','disconnect','restore'])eq(driveAction(op),'FEATURE_UNAVAILABLE')
console.log('preview and closed drive',calls-count,'total',calls)
