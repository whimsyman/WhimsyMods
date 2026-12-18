/** Shared by the local editor and the published site. No remote assets or HTML from mods. */
export function escapeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => '&#' + char.charCodeAt(0) + ';')
}

export function palette(hex) {
  const base = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#9362d9'
  function tint(target, amount) {
    return '#' + [1, 3, 5].map(i => {
      const a = parseInt(base.slice(i, i+2), 16)
      const b = parseInt(target.slice(i, i+2), 16)
      return Math.round(a + (b - a) * amount).toString(16).padStart(2, '0')
    }).join('')
  }
  return [tint('#fff7ea', .68), tint('#fff8e8', .34), base, tint('#140f37', .34), tint('#0c0924', .65)]
}

// A small background tile set for each category. All scene colors are
// derived from the editor's swatch. The active theme selects the lighting.
function scenery(mod,detail) {
  const w = detail ? 276 : 184, h = 60
  const category = (mod.category || '').toLowerCase()
  const castle = /magic|fantasy|spell|adventure/.test(category)
  const ruins = /utility|tool|tech|library|api/.test(category)
  let seed = 43
  for (const c of mod.id||mod.name) seed = Math.imul(seed,31)+c.charCodeAt(0)
  const random = n => Math.floor(((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296)*n)
  const path = (d,color,opacity=1) => '<path fill="var(--'+color+')" opacity="'+opacity+'" d="'+d+'"/>'
  const r = (x,y,a,b) => 'M'+x+' '+y+'h'+a+'v'+b+'h-'+a+'z'
  let stars='', clouds='', trees='', mist=''
  for(let i=0;i<w/3;i++)stars+=r(random(w),random(34),1,1)
  for(let i=0;i<6;i++){
    const x = random(w), y = 7+random(28)
    clouds+=r(x,y,22,1)+r(x+4,y-2,13,2)+r(x+10,y-3,5,1)+r(x+18,y+2,9,1)
    mist+=r(random(w),36+random(17),random(38)+22,1)
  }
  function ridge(level) {
    let s='M0 60', y=0
    for (let x=0;x<w;x+=3) {
      y = Math.min(6,Math.max(-6,y+random(5)-2))
      s+='V'+Math.round(level+Math.sin(x/w*Math.PI)*9+y)+'h3'
    }
    return s+'V60Z'
  }
  for(let x=0;x<w;x+=5) {
    const top = 49 - random(9) - Math.max(0,14-Math.min(x,w-x))
    trees+= r(x,top,1,60-top)+r(x-1,top+2,3,2)+r(x-2,top+4,5,1)
    trees+= r(x-1,top+5,3,4)+r(x-2,top+7,5,3)+r(x-3,top+9,7,2)
    trees+= r(x-2,top+11,5,5)+r(x-3,top+13,7,3)+r(x-4,top+15,9,2)
  }
  function pillar(x,y) {
    let s = r(x-2,y,13,3)+r(x-1,y+3,11,1)+r(x,y+4,9,51)
    let marks = r(x-1,y+2,11,1)+r(x+1,y+4,1,39)+r(x+3,y+6,1,32)
    for(let j=y+9;j<57;j+=9) marks+=r(x,j,9,1)
    for(let i=0;i<4;i++)s+=r(x+random(10)-1,y+1,1,random(11)+4)
    return path(s,'stone')+path(marks,'haze',.19)
  }
  function tower(x,y) {
    let roof = r(x-3,y,7,48)+r(x-4,y,9,2)+r(x,y-16,1,10)+r(x+1,y-16,4,2)
    for(let j=0;j<5;j++)roof+=r(x-j,y-10+j*2,1+j*2,2)
    return path(roof,'stone')+path(r(x-1,y+4,1,3)+r(x+1,y+4,1,3)+r(x,y+10,1,2),'light')
  }
  let backdrop=''
  if(castle) {
    backdrop = path(r(w-30,34,28,25)+r(w-23,26,16,24),'stone')+
      tower(w-28,32)+tower(w-18,21)+tower(w-10,28)+tower(w-4,35)+tower(4,30)+tower(12,39)
    for (const [x,y] of [[w-42,14],[w-33,10],[w-49,20]]) backdrop+=path('M'+x+' '+y+'h2v1h2v-1h2v1h-1v1h-1v1h-2v-1h-1v-1h-1z','stone')
  } else if(ruins) {
    backdrop=pillar(-2,8)+pillar(13,28)+pillar(w-12,9)+pillar(w-29,23)+path(r(w-17,5,22,4)+r(w-15,3,15,2)+r(0,5,10,3),'stone')
  }
  const cx = castle ? w-25 : Math.round(w*.36)
  const moon='M'+(cx-5)+' 9h10v2h2v2h2v10h-2v2h-2v2h-10v-2h-2v-2h-2V13h2v-2h2z'
  return '<svg class="wm-land" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">'+
    path(stars,'stars',.68)+path(moon,'moon',.73)+path(clouds,'cloud',.46)+
    path(ridge(25),'rock',.40)+path(ridge(35),'rock',.56)+
    backdrop+path(mist,'haze',.18)+path(trees,'ink',.59)+
    path(ridge(46),'ink',.84)+'</svg>'
}

export function banner(mod,type='card') {
  const detail = type==='detail'
  const style = palette(mod.color).map((value,i) => '--wm-'+i+':'+value).join(';')
  const scale = Math.max(5.7,Math.min(detail?10:12.8,121/Math.max(1,mod.name.length)))
  const src = mod.image || new URL('./assets/brand.svg', import.meta.url).href
  return `<div class="wm-banner wm-${detail?'detail':'card'}" style="${style}">
    <div class="wm-sky">${scenery(mod,detail)}</div>
    <img class="wm-art" alt="" src="${escapeText(src)}" decoding="async">
    <div class="wm-title"><span style="--wm-scale:${scale.toFixed(2)}cqi">${escapeText(mod.name)}</span>${detail?'<small>by Whimsy</small>':''}</div>
  </div>`
}
