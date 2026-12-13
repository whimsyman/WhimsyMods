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
const star = '<svg class="glint" viewBox="0 0 7 7" aria-hidden="true"><path fill="currentColor" d="M3 0h1v2h1v1h2v1H5v1H4v2H3V5H2V4H0V3h2V2h1z"/></svg>'

$('#year').textContent = new Date().getFullYear()
$$('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon, Number(el.dataset.size) || 20))
function theme(light) {
  document.documentElement.classList.toggle('light', light)
  $('#theme').innerHTML = icon(light ? 'moon' : 'sun', 21)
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
function home() {
  const files = mods.flatMap(m => m.files)
  main.innerHTML = `
    <section class="hero">
      <div class="wrap">
        <h1>Whimsy <span>Mods</span>${star}${star.replace('glint','glint small')}</h1>
        <p>Handcrafted Minecraft mods by <b>Whimsy</b>.</p>
        ${mods.length ? `<a class="btn primary" href="#mods">Browse mods ${icon('arrow-down',19)}</a>` :
           `<a class="btn primary" href="#about">About me ${icon('arrow-right',19)}</a>`}
      </div>
    </section>
    ${mods.length ? `<section class="wrap collection" id="mods" aria-labelledby="collection-title">
      <div class="head">
        <h2 id="collection-title">All mods <span class="count" aria-live="polite"></span></h2>
        <div class="filters">
          <label class="search">${icon('search',18)}<input id="search" type="search" placeholder="Search mods..." aria-label="Search mods" value="${esc(filters.search)}"><kbd aria-hidden="true">/</kbd></label>
          ${files.length ? select('version','Minecraft version','box','All versions',versions(files),filters.version)
            +select('loader','Mod loader','layers','All loaders',loaders(files),filters.loader):''}
          ${select('sort','Sort mods','arrow-down-wide-narrow','Newest',['Oldest','Name A–Z','Name Z–A'],filters.sort)}
        </div>
      </div>
      <div class="grid" id="results"></div>
    </section>` : `<section class="wrap empty coming" id="mods">
      <img src="assets/chest.webp" width="235" height="157" alt="">
      <h2>Mods coming soon</h2>
      <p>Check back here for my first release.</p>
    </section>`}`
  if (mods.length) {
    $('#search').oninput = e => { filters.search = e.target.value; renderCards() }
    for (const key of ['version','loader','sort']) {
      if ($('#'+key)) bindSelect(key, value => { filters[key] = value; renderCards() })
    }
    renderCards()
  }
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
  $('.count').textContent = results.length
  $('#results').innerHTML = results.map(m => {
    const supported = loaders(m.files)
    return `<a href="#mod/${m.id}" class="mod-card">
      ${banner(m)}
      <div class="card-body">
        <div class="card-title"><h3>${esc(m.name)}</h3>${icon('arrow-right',21)}</div>
        <p class="summary">${esc(m.summary)}</p>
        <div class="chips">${preview && !m.published ? '<span class="chip">Draft</span>' : ''}
          ${m.category ? `<span class="chip category">${esc(m.category)}</span>`:''}
          ${supported.length ? `<span class="chip">${icon('layers',14)}${supported.map(esc).join(' · ')}</span>`:''}
        </div>
      </div>
    </a>`
  }).join('') || `<div class="empty">${icon('search',32)}<h3>No matching mods</h3>
    <p>Try a different search or remove your filters.</p><button id="reset" class="btn">Clear filters</button></div>`
  if ($('#reset')) $('#reset').onclick = () => {
    Object.keys(filters).forEach(key => filters[key]='')
    home()
    $('#search').focus({preventScroll:true})
  }
}

function about() {
  main.innerHTML = `<section class="wrap about">
    <div class="about-art"><img src="assets/brand.svg" width="120" height="120" alt=""></div>
    <h1>Hi, I’m Whimsy!</h1>
    <p>I make Minecraft mods. This is where I share what I’ve built, along with screenshots, release notes, and downloads for each version.</p>
    <div class="about-links"><a class="btn primary" href="#mods">${icon('box',18)} My mods</a>
      <a class="btn" href="https://github.com/whimsyman" ${ext}>${icon('github',18)} GitHub ${icon('arrow-up-right',16)}</a></div>
  </section>`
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
    <div class="side-tabs">${groups.map(loader => `<button type="button" data-loader="${esc(loader)}">${esc(loader)}</button>`).join('')}</div>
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
    return download(f, m, `<span>Minecraft ${esc(mc)}<small>${esc(f.version)} · ${esc(f.channel)}</small></span>${f.url ? icon('download',18) : ''}`, 'aside-row')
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
    <p class="description">${esc(m.description || m.summary)}</p></section>
    ${m.screenshots.length ? `<section class="panel block">${screenshot(m.screenshots[0],0)}<a href="#mod/${m.id}/screenshots" class="inline-link">View screenshots ${icon('arrow-right',17)}</a></section>` : ''}`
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
      <p class="meta">${icon('box',15)} Minecraft ${esc(f.minecraft)} ${icon('layers',15)} ${esc(f.loader)}</p>
      ${f.notes ? `<details><summary>Release notes</summary><p class="description">${esc(f.notes)}</p></details>`:''}
    </div>${download(f,m, f.url ? icon('download',17)+' Download' : 'Preview')}</div>`
  ).join('') || '<p class="muted">No files for this combination. Try another version or loader.</p>'
}
function detail(m, tab) {
  const root = '#mod/'+m.id
  const tabs = [['','book-open','Overview'],['files','files','Files'],['screenshots','images','Screenshots']]
  if (!tabs.some(([key])=>key===tab)) tab=''
  main.innerHTML = `<article class="wrap detail">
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
  const [page='home',id,tab=''] = (location.hash.slice(1)||'home').split('/')
  const nav = page === 'about' ? 'about' : ['mod','mods'].includes(page) ? 'mods' : 'home'
  $$('.nav a').forEach(a => a.hash === '#'+nav ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'))
  const mod = mods.find(m => m.id===id)
  document.title = page==='mod' && mod ? mod.name+' · Whimsy Mods' : page==='about' ? 'About · Whimsy Mods' : 'Whimsy Mods · Minecraft mods by Whimsy'
  if (page==='mod' && mod) detail(mod,tab)
  else if (page==='mod') main.innerHTML = '<div class="empty"><h2>Mod not found</h2><a class="btn" href="#mods">All mods</a></div>'
  else if (page==='about') about()
  else if (!$('#mods')) home()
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

