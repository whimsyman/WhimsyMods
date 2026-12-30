// GitHub counts transfers of the dedicated Whimsy Mods release assets.
// A transient stats outage must never block the catalog or a direct JAR link.
const live=typeof location!=='undefined' && location.hostname==='mods.justloofy.dev'
let registry={}
const counts=new Map()
const expiry=15*60*1000
const natural=n=>Number.isSafeInteger(n)&&n>=0?n:null

async function request(url) {
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)})
  if(!response.ok)throw Error('Statistics unavailable')
  return response.json()
}
function refresh(id,provider,url,read) {
  const key='wm.downloads.2.'+id+'.'+provider
  function set(number) {
    const state=counts.get(id)
    if(natural(number)===null||number===state[provider])return
    state[provider]=number
    window.dispatchEvent(new Event('whimsy-stats'))
  }
  try{
    const cache=JSON.parse(localStorage.getItem(key))
    if(cache?.url===url && cache.until>Date.now() && natural(cache.n)!==null) {
      set(cache.n)
      return
    }
  }catch{}
  request(url).then(data=>{
    const n=natural(read(data))
    if(n===null)return
    set(n)
    try{localStorage.setItem(key,JSON.stringify({n,url,until:Date.now()+expiry}))}catch{}
  }).catch(()=>{})
}
async function update() {
  const res=await fetch(new URL('downloads.json',import.meta.url),{cache:'no-cache',signal:AbortSignal.timeout(4500)})
  if(!res.ok)return
  registry=await res.json()
  for(const [id,row] of Object.entries(registry)) {
    if(!/^[a-z0-9-]+$/.test(id))continue
    const state={site:natural(row.site),curseforge:natural(row.curseforge)}
    if(row.modrinthId)state.modrinth=natural(row.modrinth)
    counts.set(id,state)
    if(!live)continue
    if(row.tag==='downloads-'+id)refresh(id,'site','https://api.github.com/repos/whimsyman/WhimsyMods/releases/tags/'+row.tag,
      data=>data.tag_name===row.tag&&Array.isArray(data.assets)&&data.assets.length>=Object.keys(row.files||{}).length
        ?data.assets.reduce((total,a)=>total+(natural(a.download_count)??0),0):null)
    if(/^[0-9]+$/.test(row.curseforgeId))refresh(id,'curseforge','https://api.cfwidget.com/'+row.curseforgeId,
      data=>String(data.id)===String(row.curseforgeId)?data.downloads?.total:null)
    if(/^[A-Za-z0-9]{3,32}$/.test(row.modrinthId||''))refresh(id,'modrinth','https://api.modrinth.com/v2/project/'+row.modrinthId,
      data=>data.id===row.modrinthId?data.downloads:null)
  }
  window.dispatchEvent(new Event('whimsy-stats'))
}
export function statsFor(mod) {
  return counts.get(mod.id)||{site:null,curseforge:null}
}
export function trackedURL(mod,file) {
  const link=registry[mod.id]?.files?.[file.url]
  if(live && typeof link==='string' && link.startsWith('https://github.com/whimsyman/WhimsyMods/releases/download/downloads-'+mod.id+'/') &&
      /^[a-zA-Z0-9_+.%~-]+\.jar$/i.test(link.split('/').pop()))return link
  return file.url
}
if(typeof window!=='undefined')await update().catch(()=>{})
