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

// Lay out stepped silhouettes on a small, fixed pixel grid. Each slug has a
// repeatable landscape, so previews still match after saving and reloading.
function landscape(id, detail) {
  let state = 26
  for (const c of id || 'mod') state = Math.imul(state, 31) + c.charCodeAt(0)
  const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296)
  const w = detail ? 260 : 126, h = 64
  function ridge(y, variance, scale) {
    let path = 'M0 64', offset = 0
    for (let x = 0; x < w; x += scale) {
      offset = Math.min(variance, Math.max(-variance, offset + Math.round((random()-.5)*5)))
      const level = Math.round(y + offset + 8 * Math.sin(Math.PI * x / w))
      path += 'V' + level + 'h' + scale
    }
    return path + 'V64Z'
  }
  function pines(side, y, scale) {
    let path = ''
    for (let i=0; i<7; i++) {
      const x = side === 0 ? i*6 : w-i*6
      const height = Math.floor((12 + random()*23 - i*2) * scale)
      for (let j=0; j<height; j++) {
        const radius = Math.floor(((j%6) + j/3)/3)
        path += 'M' + (x-radius) + ' ' + (y-height+j) + 'h' + (2*radius+1) + 'v1h-' + (2*radius+1) + 'z'
      }
    }
    return path
  }
  let stars = '', glow = ''
  for (let i=0; i<(detail?94:36); i++) {
    const x = Math.floor(random()*w), y = Math.floor(random()*40)
    stars += 'M' + x + ' ' + y + 'h1v1h-1z'
  }
  for (const [x,y] of [[.21,16],[.74,12],[.84,28],[.29,32],[.075,23]]) {
    glow += 'M' + Math.round(w*x) + ' ' + (y + Math.floor(random()*6-3)) + 'v2h-2v1h2v2h1v-2h2v-1h-2v-2z'
  }
  return `<svg class="wm-land" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="#fff" opacity=".38" d="${stars}"/>
    <path fill="#fff8d8" opacity=".85" d="${glow}"/>
    <path fill="var(--wm-3)" opacity=".45" d="${ridge(29,9,3)}"/>
    <path fill="var(--wm-3)" opacity=".52" d="${ridge(38,5,3)}"/>
    <path fill="var(--wm-4)" opacity=".32" d="${pines(0,53,.82)+pines(1,53,.8)}"/>
    <path fill="var(--wm-4)" opacity=".46" d="${ridge(45,4,3)}"/>
    <path fill="var(--wm-4)" opacity=".7" d="${pines(0,63,1.34)+pines(1,63,1.38)}"/>
    <path fill="var(--wm-4)" opacity=".8" d="${ridge(53,4,2)}"/>
  </svg>`
}

export function banner(mod, type = 'card') {
  const detail = type === 'detail'
  const style = palette(mod.color).map((value, i) => '--wm-' + i + ':' + value).join(';')
  const src = mod.image || new URL('./assets/brand.svg', import.meta.url).href
  return `<div class="wm-banner wm-${detail ? 'detail' : 'card'}" style="${style}">
    <div class="wm-sky">${landscape(mod.id || mod.name, detail)}</div>
    <img class="wm-art" src="${escapeText(src)}" alt="" decoding="async">
    ${detail ? `<div class="wm-title"><span style="--wm-scale:${Math.max(5.8, Math.min(10.4,124 / Math.max(1, mod.name.length)))}cqi">${escapeText(mod.name)}</span><small>by Whimsy</small></div>` : ''}
  </div>`
}
