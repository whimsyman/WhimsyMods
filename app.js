import { drawLandscape } from './landscape.js'
import { banner, escapeText as esc } from './banner.js'
import { icon } from './icons.js'
import {loadCatalog, preview, demo, loadError} from './source.js'

const $ = selector => document.querySelector(selector)
const $$ = selector => Array.from(document.querySelectorAll(selector))
const main = $('#main')
const dialog = $('#gallery')
const filters = { search: '', version: '', loader: '', sort: '' }
let mods = []
const distinct = list => [...new Set(list.filter(Boolean))]
const versions = list => distinct(list.map(f => f.minecraft)).sort((a, b) => b.localeCompare(a, 'en', {numeric:true}))
const loaders = list => distinct(list.map(f => f.loader))
const ext = 'target="_blank" rel="noopener noreferrer"'
const narrow = matchMedia('(max-width: 580px)')
function paintScene() {
  const canvas = $('.panorama')
  if (canvas) drawLandscape(canvas, document.documentElement.classList.contains('light'), narrow.matches)
}
narrow.addEventListener('change',paintScene)
$('#year').textContent = new Date().getFullYear()
$$('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon, Number(el.dataset.size) || 20))
function theme(light) {
  document.documentElement.classList.toggle('light', light)
  $('meta[name="theme-color"]').content = light ? '#fffdf7' : '#181825'
  paintScene()
  $('#theme').ariaLabel = $('#theme').title = `Switch to ${light ? 'dark' : 'light'} mode`
  try { localStorage.setItem('wm-theme', light ? 'light' : 'dark') } catch {}
}
try { theme(localStorage.getItem('wm-theme') === 'light') } catch { theme(false) }
$('#theme').onclick = () => theme(!document.documentElement.classList.contains('light'))
function menu(open) {
  $('#menu').setAttribute('aria-expanded', open)
  $('#menu').innerHTML = icon(open ? 'x' : 'menu')
  $('#nav').classList.toggle('open', open)
}
$('#menu').onclick = () => menu(!$('#nav').classList.contains('open'))
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') menu(false)
  if (e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey && $('#search') && e.target !== $('#search')) {
    e.preventDefault()
    $('#search').focus()
  }
})
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]')
  if (link?.hash==='#main') { e.preventDefault(); main.focus(); return }
  if (!e.target.closest('#menu') && $('#nav').classList.contains('open')) menu(false)
  if (link && link.hash === location.hash && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault()
    scrollToPage(link.hash.slice(1))
  }
})

function select(id, label, glyph, initial, values, selected='') {
  const items = [initial,...values]
  return `<label class="select">${icon(glyph,17)}
    <span>${esc(selected || initial)}</span>${icon('chevron-down',16)}
    <select aria-label="${label}" id="${id}">${items.map((v,i) => `<option value="${i ? esc(v) : ''}" ${selected===v?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`
}
function bindSelect(id, callback) {
  const control = $('#'+id)
  control.onchange = () => {
    control.parentElement.querySelector('span').textContent = control.selectedOptions[0].text
    callback(control.value)
  }
}
const grass = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#8d593a" d="M1 1h14v14H1z"/><path fill="#bb8051" d="M1 8h4v3H1zm6 2h2v2H7zm5-3h3v4h-3zM4 13h3v2H4z"/><path fill="#76442e" d="M7 7h3v2H7zm3 5h4v2h-4z"/><path fill="#55903b" d="M1 1h14v6h-4v1H9V6H5v2H3V6H1z"/><path fill="#90c64b" d="M1 1h14v3h-4V3H8v2H5V3H3v1H1z"/><path fill="#c6e67d" d="M2 1h4v1H2zm8 0h3v1h-3z"/></svg>'
const chest = '<svg aria-hidden="true" width="30" height="30" viewBox="0 0 20 20" shape-rendering="crispEdges"><path fill="#251d31" d="M1 3h18v15H1z"/><path fill="#985033" d="M2 4h16v5H2zm0 6h16v7H2z"/><path fill="#d98936" d="M2 4h15v4H2zm0 6h15v6H2z"/><path fill="#ffc757" d="M2 4h15v1H2zm0 1h2v3H2zm0 5h2v6H2zm4 0h9v1H6z"/><path fill="#49313f" d="M8 7h4v6H8z"/><path fill="#ccccda" d="M9 8h2v4H9z"/><path fill="white" d="M9 8h2v2H9z"/></svg>'
const scene = '<canvas class="panorama" aria-hidden="true"></canvas>'
let expanded = false
function home() {
  const files = mods.flatMap(m => m.files)
  main.innerHTML = `
    <section class="hero">${scene}
      <div class="wrap">
        <h1>Whimsy <span>Mods</span></h1>
        <p>Mods for Minecraft Java Edition</p>
      </div>
    </section>
    ${mods.length ? `<section class="wrap collection" id="mods" aria-labelledby="collection-title">
      <div class="head">
        <h2 id="collection-title">${chest} My mods</h2>
        <div class="filters">
          <label class="search">${icon('search',17)}<input id="search" type="search" placeholder="Search mods" aria-label="Search mods" value="${esc(filters.search)}"><kbd aria-hidden="true">/</kbd></label>
          <button class="btn filter-toggle" aria-label="Filters" aria-controls="refine" aria-expanded="${expanded}">${icon('sliders-horizontal',17)}<span>Filters</span><b hidden></b></button>
        </div>
      </div>
      <div id="refine" class="filter-row" ${expanded?'':'hidden'}>
        ${files.length ? select('version','Minecraft version','box','All versions',versions(files),filters.version)
          +select('loader','Mod loader','layers','All loaders',loaders(files),filters.loader):''}
        ${select('sort','Sort mods','arrow-down-wide-narrow','Newest',['Oldest','Name A–Z','Name Z–A'],filters.sort)}
        <button class="link-reset" type="button">Reset</button>
      </div>
      <p class="sr count" aria-live="polite"></p>
      <div class="grid" id="results"></div>
    </section>` : `<section class="wrap empty coming" id="mods">
      <img src="assets/brand.svg" width="74" height="74" alt="">
      <h2>Mods coming soon</h2>
      <p>Check back here for my first release.</p>
    </section>`}`
  paintScene()
  if (mods.length) {
    $('.filter-toggle').onclick = () => {
      expanded=!expanded
      $('#refine').hidden=!expanded
      $('.filter-toggle').setAttribute('aria-expanded',expanded)
    }
    $('.link-reset').onclick = clearFilters
    $('#search').oninput = e => { filters.search = e.target.value; renderCards() }
    for (const key of ['version','loader','sort']) {
      if ($('#'+key)) bindSelect(key, value => { filters[key] = value; renderCards() })
    }
    renderCards()
  }
}
function clearFilters() {
  for(const key of Object.keys(filters)) filters[key]=''
  home()
  $('#search').focus({preventScroll:true})
}
function renderCards() {
  const { search, version, loader, sort } = filters
  const results = mods.filter(m => {
    const query = search.trim().toLowerCase()
    return [m.name,m.category,m.summary].join(' ').toLowerCase().includes(query)
      && ((!version && !loader) || m.files.some(f => (!version || f.minecraft === version) && (!loader || f.loader === loader)))
  })
  if (sort === 'Oldest') results.reverse()
  if (sort.startsWith('Name')) results.sort((a,b) => a.name.localeCompare(b.name) * (sort.endsWith('Z') ? 1 : -1))
  const count = [version,loader,sort].filter(Boolean).length
  $('.filter-toggle b').hidden = !count
  $('.filter-toggle b').textContent = count
  $('.count').textContent = results.length+' matching '+(results.length===1?'mod':'mods')
  $('#results').innerHTML = results.map(m => {
    const files = m.files.filter(f=>(!loader||f.loader===loader)&&(!version||f.minecraft===version))
    const supported = loaders(files)
    const mc = versions(files)
    const root = '#mod/'+m.id
    return `<a class="mod-card" href="${root}" aria-label="${esc(m.name)}" aria-describedby="summary-${m.id}">
      ${banner(m)}
      <div class="card-body">
        ${preview && !m.published ? '<span class="draft-label">Draft</span>' : ''}
        <p class="summary" id="summary-${m.id}">${esc(m.summary)}</p>
        <div class="card-foot">
          <div class="compat">
            ${mc.length ? `<span title="Minecraft ${mc.map(esc).join(', ')}">${grass}${esc(mc[0])}${mc.length>1?` +${mc.length-1}`:''}</span>`:''}
            ${supported.length ? `<span>${icon('layers',15)}${supported.map(esc).join(' · ')}</span>`:''}
            ${m.category?`<span>${esc(m.category)}</span>`:''}
          </div>
          <span class="view">View mod ${icon('arrow-right',17)}</span>
        </div>
      </div>
    </a>`
  }).join('') || `<div class="empty">${icon('search',32)}<h3>No matching mods</h3>
    <p>Try a different search or remove your filters.</p><button id="reset" class="btn">Clear filters</button></div>`
  if ($('#reset')) $('#reset').onclick = clearFilters
}

function about() {
  main.innerHTML = `<section class="wrap about">
    <div class="about-art">${scene}<img src="assets/brand.svg" width="120" height="120" alt=""></div>
    <h1>Hi, I’m Whimsy!</h1>
    <p>I make mods for Minecraft Java Edition. You can find my releases here, including older versions if you’re playing on a world you haven’t updated yet.</p>
    <div class="about-links"><a class="btn primary" href="#mods">${icon('box',18)} My mods</a>
      <a class="btn" href="https://github.com/whimsyman" ${ext}>${icon('github',18)} GitHub ${icon('arrow-up-right',16)}</a></div>
  </section>`
  paintScene()
}

function download(file, mod, content, css = 'btn') {
  if (!file.url) return `<span class="${css} sample" title="Example release">${content}</span>`
  const jar = /^media\/[a-f0-9]{64}\.jar$/.test(file.url)
  if (!jar && !/^https:\/\//i.test(file.url)) return ''
  const filename = [mod.id, file.version, file.loader, file.minecraft].join('-').replace(/[^a-z0-9._-]/gi,'_')+'.jar'
  return `<a href="${esc(file.url)}" ${jar ? `download="${filename}"` : ext} aria-label="Download ${esc(mod.name)} ${esc(file.version)} for ${esc(file.loader)} ${esc(file.minecraft)}" class="${css}">${content}</a>`
}
function platforms(mod) {
  const links = [['modrinth','Modrinth'],['curseforge','CurseForge'],['github','GitHub'],['website','Website']]
    .filter(([key]) => /^https:\/\//i.test(mod.links[key] || ''))
  if (!links.length) return ''
  return `<section class="panel side"><h2 class="section-title">${icon('link')} Links</h2><div class="platforms">`+
    links.map(([key,name]) => `<a href="${esc(mod.links[key])}" ${ext} class="platform ${key}">${icon(key==='website'?'globe':key)} ${name}${icon('arrow-up-right',17)}</a>`).join('')+'</div></section>'
}
function sidebar(m) {
  const groups = loaders(m.files)
  return `<aside>${m.files.length ? `<section class="panel side"><h2 class="section-title">${icon('download')} Downloads</h2>
    <div class="side-tabs" ${groups.length===1?'hidden':''}>${groups.map(loader => `<button type="button" data-loader="${esc(loader)}">${esc(loader)}</button>`).join('')}</div>
    <div id="quick-files"></div>
    <a class="btn" href="#mod/${m.id}/files">View all files ${icon('arrow-right',17)}</a>
  </section>`:platforms(m)?'':`<section class="panel side"><h2 class="section-title">${icon('download')} Downloads</h2><p class="muted">No releases yet.</p></section>`}
  ${platforms(m)}</aside>`
}
function quickDownloads(m, loader) {
  const files = m.files.filter(f => f.loader === loader)
  $$('[data-loader]').forEach(b => b.setAttribute('aria-pressed', b.dataset.loader === loader))
  $('#quick-files').innerHTML = versions(files).slice(0,4).map(mc => {
    const f = files.find(f => f.minecraft === mc)
    return download(f, m, `<span>Minecraft ${esc(mc)}<small>${esc(loader)} · ${esc(f.version)} · ${esc(f.channel)}</small></span>${f.url ? icon('download',18) : ''}`, 'aside-row')
  }).join('')
}
function screenshot(shot, i) {
  return `<button type="button" class="shot" data-shot="${i}" aria-label="Enlarge ${esc(shot.caption||'screenshot '+(i+1))}">
    <img src="${esc(shot.image)}" alt="${esc(shot.caption)}" loading="lazy"><span>${icon('zoom-in')}</span></button>`
}
function gallery(m) {
  return `<section class="panel block"><h2 class="section-title">${icon('images')} Screenshots</h2>
    ${m.screenshots.length ? `<div class="shot-grid">${m.screenshots.map((shot,i) =>
    `<figure>${screenshot(shot,i)}<figcaption>${esc(shot.caption)}</figcaption></figure>`).join('')}</div>` : `<p class="muted">No screenshots yet.</p>`}
    </section>`
}
function viewShot(m, index) {
  const shots = m.screenshots
  if (!dialog.open) dialog.showModal()
  function draw(i) {
    index = (i + shots.length)%shots.length
    const shot = shots[index]
    dialog.innerHTML = `<div class="light-controls"><span>${index+1} / ${shots.length}</span>
      <button class="icon-btn" id="close" aria-label="Close screenshot">${icon('x')}</button></div>
      <img src="${esc(shot.image)}" alt="${esc(shot.caption)}">
      <div class="light-controls"><button class="icon-btn" id="prev" aria-label="Previous" ${shots.length===1?'disabled':''}>${icon('chevron-left')}</button>
      <span>${esc(shot.caption)}</span><button class="icon-btn" id="next" aria-label="Next" ${shots.length===1?'disabled':''}>${icon('chevron-right')}</button></div>`
    $('#close').onclick = () => dialog.close()
    $('#prev').onclick = () => draw(index-1)
    $('#next').onclick = () => draw(index+1)
    $('#close').focus()
  }
  draw(index)
  dialog.onkeydown = e => {
    if (e.key==='ArrowLeft') draw(index-1)
    if (e.key==='ArrowRight') draw(index+1)
  }
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  dialog.onclose = () => { dialog.replaceChildren(); dialog.onkeydown=null }
}
function overview(m) {
  return `<section class="panel block"><h2 class="section-title">${icon('book-open')} Description</h2>
    <div class="prose">${(m.description || m.summary).split(/\n\s*\n/).map(p=>'<p class="description">'+esc(p)+'</p>').join('')}</div></section>
    ${m.screenshots.length ? `<section class="panel block"><div class="strip">${m.screenshots.slice(0,3).map(screenshot).join('')}</div><a href="#mod/${m.id}/screenshots" class="inline-link">View screenshots (${m.screenshots.length}) ${icon('arrow-right',17)}</a></section>` : ''}`
}
function filesTab(m) {
  return `<section class="panel block"><h2 class="section-title">${icon('files')} Files</h2>
    ${m.files.length ? `<div class="filter-row">${select('mc','Minecraft version','box','All versions',versions(m.files))}
      ${select('platform','Mod loader','layers','All loaders',loaders(m.files))}</div><div id="releases"></div>`:
      '<p class="muted">No files yet.</p>'}</section>`
}
function renderFiles(m) {
  const ver = $('#mc').value, loader = $('#platform').value
  $('#releases').innerHTML = m.files.filter(f => (!ver || f.minecraft===ver) && (!loader || f.loader===loader)).map(f =>
    `<div class="release"><div class="release-info">
      <div class="file-heading"><strong>${esc(m.name)} ${esc(f.version)}</strong><span class="chip ${esc(f.channel)}">${esc(f.channel)}</span></div>
      <p class="meta">${grass} Minecraft ${esc(f.minecraft)} ${icon('layers',15)} ${esc(f.loader)}</p>
      ${f.notes ? `<details><summary>Release notes</summary><p class="description">${esc(f.notes)}</p></details>`:''}
    </div>${download(f,m, f.url ? icon('download',17)+' Download' : 'Preview')}</div>`
  ).join('') || '<p class="muted">No files for this combination. Try another version or loader.</p>'
}
function detail(m, tab) {
  const root = '#mod/'+m.id
  const accent = /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#b8a3ff'
  const tabs = [['','book-open','Overview'],['files','files','Files'],['screenshots','images','Screenshots']]
  if (!tabs.some(([key])=>key===tab)) tab=''
  main.innerHTML = `<article class="wrap detail" style="--mod:${accent}">
    <div class="page-nav"><a href="#mods">${icon('arrow-left',17)} All mods</a>${icon('chevron-right',15)} ${esc(m.name)}</div>
    <h1 class="sr">${esc(m.name)} by Whimsy</h1>
    ${banner(m,'detail')}
    <nav aria-label="Mod details" class="tabs">${tabs.map(([key,glyph,label]) =>
      `<a href="${root}${key?'/'+key:''}" ${key===tab?'aria-current="page"':''}>${icon(glyph,18)}${label}</a>`).join('')}</nav>
    ${demo ? '<p class="demo">Example mod · Preview only. Downloads are unavailable.</p>' : ''}
    <div class="columns"><div class="primary-column">${tab==='files'?filesTab(m):tab==='screenshots'?gallery(m):overview(m)}</div>
      ${tab==='files'?`<aside>${platforms(m)}<section class="panel side"><h2 class="section-title">Release types</h2>
        <p class="key"><span class="chip Release">Release</span> Stable version</p><p class="key"><span class="chip Beta">Beta</span> In testing</p><p class="key"><span class="chip Alpha">Alpha</span> Early build</p></section></aside>` : sidebar(m)}
    </div></article>`
  if ($('#releases')) {
    for(const id of ['mc','platform']) bindSelect(id, () => renderFiles(m))
    renderFiles(m)
  }
  if ($('#quick-files')) {
    $$('[data-loader]').forEach(b => b.onclick = () => quickDownloads(m,b.dataset.loader))
    quickDownloads(m, loaders(m.files)[0])
  }
  $$('[data-shot]').forEach(b => b.onclick = () => viewShot(m,Number(b.dataset.shot)))
}

function scrollToPage(page) {
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (page === 'mods') $('#mods')?.scrollIntoView({behavior:smooth?'smooth':'auto'})
  else if (page === 'main') main.focus()
  else window.scrollTo(0,0)
}
let previous = ''
function route() {
  if (dialog.open) dialog.close()
  if(location.hash==='#main' && main.querySelector('section,article')) { main.focus(); return }
  const [page='home',id,tab=''] = (location.hash.slice(1)||'home').split('/')
  const nav = page === 'about' ? 'about' : 'mods'
  $$('.nav a').forEach(a => a.hash === '#'+nav ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'))
  const mod = mods.find(m => m.id===id)
  document.title = page==='mod' && mod ? mod.name+' · Whimsy Mods' : page==='about' ? 'About · Whimsy Mods' : 'Whimsy Mods · Minecraft mods by Whimsy'
  if (page==='mod' && mod) detail(mod,tab)
  else if (page==='mod') main.innerHTML = '<div class="empty"><h2>Mod not found</h2><a class="btn" href="#mods">All mods</a></div>'
  else if (page==='about') about()
  else if (!$('#mods') || page==='home') {
    if(page==='home') {
      for(const key of Object.keys(filters)) filters[key]=''
      expanded=false
    }
    home()
  }
  if (!id || id !== previous) scrollToPage(page)
  previous = id
}

try {
  mods = await loadCatalog()
  window.addEventListener('hashchange', route)
  route()
} catch (error) {
  console.error(error)
  main.innerHTML = loadError
}
