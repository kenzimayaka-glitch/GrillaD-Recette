// Laboratoire GrillaD uniquement. Aucun transport, aucun stockage ni enregistrement.
import {randomUUID,createHash} from 'node:crypto'
const keys=['org','site','user','session','installation','generation']
const complete=x=> x?.product==='grillad' && x.project==='grillad' && x.package==='cm.naxa.grillad' && x.environment==='sandbox' && x.live===true && keys.every(k=>typeof x[k]==='string' && /^[A-Za-z0-9_-]{1,96}$/.test(x[k]))
const same=(a,b)=>complete(a)&&complete(b)&&keys.every(k=>a[k]===b[k])
const scoped=x=>Object.freeze(Object.fromEntries([...keys,'product','package','environment','project','live'].map(k=>[k,x[k]])))
const permit=x=>complete(x)&&x.inbox===true&&x.consent===true&&x.channel===true&&x.system===true
const deny='neutral'
// Les deux lecteurs sont de confiance et locaux. Le second retourne une nouvelle autorisation serveur simulée.
export function makeInbox(readContext,resolve,now){
 const consumed=new Set(),actions=new Map()
 function valid(a,e,t){
   return Number.isSafeInteger(t)&&t>=0&&permit(a)&&same(a,e)&&e.active===true&&e.authorized===true&&
    Number.isSafeInteger(e.sent)&&Number.isSafeInteger(e.until)&&e.sent>=0&&e.sent<=t&&t<e.until&&e.until-e.sent<=3600000
 }
 return Object.freeze({
   notify(data,localRef){
     try{
       if(!data||Object.keys(data).sort().join(',')!=='app,kind'||data.app!=='grillad'||data.kind!=='inbox'||
          typeof localRef!=='string'||!/^[a-f0-9]{32}$/.test(localRef)||consumed.has(localRef)||consumed.size>=512)return deny
       const c=readContext(),e=resolve(localRef),t=now()
       if(!valid(c,e,t)||e.id!==localRef)return deny
       const id=randomUUID()
       consumed.add(localRef)
       actions.set(id,{account:scoped(c),start:t,end:e.until,ref:localRef})
       return id
     }catch{return deny}
   },
   open(id){
     const r=actions.get(id)
     if(!r)return deny
     actions.delete(id)
     try{
       const c=readContext(),e=resolve(r.ref),t=now()
       if(!same(r.account,c)||!valid(c,e,t)||t<r.start||t>=r.end||e.id!==r.ref)return deny
       return 'internal-inbox'
     }catch{return deny}
   },
   invalidate(){actions.clear()}
 })
}
// L'autorité initiale provient du catalogue vérifié, indépendant de l'archive.
// Uniquement une décision de prévisualisation. Aucune commande de restauration.
export function inspect(readContext,verifiedRecord,plainBytes,validateArchiveScope){
 try{
   const c=readContext()
   if(!same(c,verifiedRecord)||c.role!=='owner'||c.backup!==true||verifiedRecord.verified!==true||
      verifiedRecord.envelope!=='grillad-backup-v1'||!Buffer.isBuffer(plainBytes)||!plainBytes.length||plainBytes.length>6500000||
      createHash('sha256').update(plainBytes).digest('hex')!==verifiedRecord.digest)return deny
   const x=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(plainBytes))
   const rev=['grillad-business-export-v1','grillad-business-export-v2','grillad-business-export-v3'].indexOf(x.format)
   if(rev<0||verifiedRecord.version!==rev+1||Object.keys(x.tables).length!==[14,21,22][rev]||
      !validateArchiveScope(x,{org:c.org,site:c.site,actor:c.user}))return deny
   return 'preview-only'
 }catch{return deny}
}
export function driveAction(){return 'FEATURE_UNAVAILABLE'}
