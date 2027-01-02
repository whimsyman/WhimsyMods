import { banner, escapeText as esc } from './banner.js'
import { workshopArt } from './landscape.js?v=workshop'
import { icon } from './icons.js'
import { statsFor, trackedURL } from './downloads.js'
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
const previewTheme = document.documentElement.dataset.previewTheme
$('#year').textContent = new Date().getFullYear()
$$('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon, Number(el.dataset.size) || 20))
function theme(light) {
  document.documentElement.classList.toggle('light', light)
  $('meta[name="theme-color"]').content = light ? '#faf9ff' : '#151429'
  const scene = $('.panorama')
  if (scene) scene.outerHTML = workshopArt(light)
  $('#theme').innerHTML = icon(light ? 'moon' : 'sun',21)
  $('#theme').ariaLabel = $('#theme').title = `Switch to ${light ? 'dark' : 'light'} mode`
}
theme(document.documentElement.classList.contains('light'))
$('#theme').onclick = () => {
  const light = !document.documentElement.classList.contains('light')
  theme(light)
  if (!previewTheme) {
    try { localStorage.setItem('wm-theme', light ? 'light' : 'dark') } catch {}
  }
}
function menu(open) {
  $('#menu').setAttribute('aria-expanded', open)
  $('#menu').innerHTML = icon(open ? 'x' : 'menu')
  $('#nav').classList.toggle('open', open)
}
$('#menu').onclick = () => {
  const open = !$('#nav').classList.contains('open')
  menu(open)
  if (open) $('.nav a').focus({preventScroll:true})
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
    menu(false)
    $('#menu').focus()
  }
  if (e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey && $('#search') && !e.target.closest('input,select,textarea,[contenteditable]')) {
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
const scene = () => workshopArt(document.documentElement.classList.contains('light'))
let expanded = false
let viewMode = 'grid'
try { if (!previewTheme && localStorage.getItem('wm-view') === 'list') viewMode = 'list' } catch {}
function setView(mode) {
  viewMode = mode
  $('#results').classList.toggle('rows', mode === 'list')
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === mode))
  try { if (!previewTheme) localStorage.setItem('wm-view', mode) } catch {}
}
function home() {
  const files = mods.flatMap(m => m.files)
  main.innerHTML = `
    <section class="wrap hero">
      ${scene()}
      <div class="hero-copy">
        <h1>Whimsy <span>Mods</span></h1>
        <p>Mods for Minecraft Java Edition</p>
        <div class="hero-actions">
          <a class="btn primary" href="#mods">${icon('box',19)} Browse mods</a>
        </div>
      </div>
    </section>
    ${mods.length ? `<section class="wrap collection" id="mods" aria-labelledby="collection-title">
      <div class="head">
        <h2 id="collection-title">${chest} My mods <span class="mod-count">${mods.length}</span></h2>
        <div class="filters">
          <label class="search">${icon('search',17)}<input id="search" type="search" placeholder="Search mods" aria-label="Search mods" value="${esc(filters.search)}"><kbd aria-hidden="true">/</kbd></label>
          <button class="btn filter-toggle" aria-label="Filters" aria-controls="refine" aria-expanded="${expanded}">${icon('sliders-horizontal',17)}<span>Filters</span><b hidden></b></button>
          <div class="view-switch" role="group" aria-label="View">
            <button data-view="grid" aria-label="Grid view" title="Grid view">${icon('layout-grid',18)}</button>
            <button data-view="list" aria-label="List view" title="List view"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11"/></svg></button>
          </div>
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
  if (mods.length) {
    setView(viewMode)
    $$('[data-view]').forEach(button=>button.onclick=()=>setView(button.dataset.view))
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

const countFormat = new Intl.NumberFormat('en-US')
function downloadCounts(mod) {
  const stats = statsFor(mod)
  const sources = [['site','Whimsy Mods'], ['curseforge','CurseForge'], ['modrinth','Modrinth']]
    .filter(([key]) => Object.hasOwn(stats, key))
  const known = sources.map(([key]) => stats[key]).filter(Number.isFinite)
  const total = known.reduce((sum, n) => sum+n, 0)
  const partial = known.length < sources.length
  const missing = '<span title="Count unavailable" aria-label="Count unavailable">—</span>'
  const aggregate = known.length ? countFormat.format(total) + (partial ? '+' : '') : missing
  return `<strong>${icon('download',15)} ${aggregate} ${total===1 && !partial ? 'download' : 'downloads'}</strong>` +
    sources.map(([key,name]) => `<span class="source-count ${key}">${key==='site'
      ? '<img src="assets/brand.svg" width="17" height="17" alt="">' : icon(key,15)}
      ${name} <b>${Number.isFinite(stats[key]) ? countFormat.format(stats[key]) : missing}</b></span>`).join('')
}
function downloadStats(mod) {
  return demo ? '' : `<div class="downloads" id="downloads-${esc(mod.id)}" data-stats="${esc(mod.id)}">${downloadCounts(mod)}</div>`
}
window.addEventListener('whimsy-stats', () => {
  for (const element of $$('[data-stats]')) {
    const mod = mods.find(m => m.id === element.dataset.stats)
    if (mod) element.innerHTML = downloadCounts(mod)
  }
})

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
  $('.mod-count').textContent = results.length
  $('.count').textContent = results.length+' matching '+(results.length===1?'mod':'mods')
  $('#results').innerHTML = results.map(m => {
    const files = m.files.filter(f=>(!loader||f.loader===loader)&&(!version||f.minecraft===version))
    const supported = loaders(files)
    const mc = versions(files)
    const root = '#mod/'+m.id
    const params = new URLSearchParams()
    if (version) params.set('mc',version)
    if (loader) params.set('loader',loader)
    const href = params.size ? root + '/files?' + params : root
    return `<a class="mod-card" href="${esc(href)}" aria-label="${esc(m.name)}" aria-describedby="summary-${m.id}${demo?'':' downloads-'+m.id}">
      ${banner(m)}
      <div class="card-body">
        ${preview && !m.published ? '<span class="draft-label">Draft</span>' : ''}
        <div class="edition">
          <strong>${esc(m.name)}</strong>
          ${files[0]?`<span>v${esc(files[0].version)}</span>`:''}
          <div class="compat">
            ${mc.length ? `<span title="Minecraft ${mc.map(esc).join(', ')}">${grass}${esc(mc[0])}${mc.length>1?` +${mc.length-1}`:''}</span>`:''}
            ${supported.length ? `<span>${icon('layers',15)}${supported.map(esc).join(' · ')}</span>`:''}
            ${m.category?`<span>${esc(m.category)}</span>`:''}
          </div>
        </div>
        <p class="summary" id="summary-${m.id}">${esc(m.summary)}</p>
        <div class="card-foot">
          ${downloadStats(m)}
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
    <div class="about-art">${scene()}<img src="assets/brand.svg" width="120" height="120" alt=""></div>
    <h1>Hi, I’m Steven!</h1>
    <p>I make mods for Minecraft Java Edition. You can find my releases here, including older versions if you’re playing on a world you haven’t updated yet.</p>
    <div class="about-links"><a class="btn primary" href="#mods">${icon('box',18)} My mods</a>
      <a class="btn" href="https://github.com/whimsyman" ${ext}>${icon('github',18)} GitHub ${icon('arrow-up-right',16)}</a></div>
  </section>`
}

function releaseTitle(mod, file) {
  const base = mod.name+' '+file.version+' - '+file.loader+' '+file.minecraft
  const title = file.title || ''
  const revision = title.startsWith(base) && /^ \(Build [1-9]\d*\)$/.test(title.slice(base.length))
  return {title: title===base || revision ? '' : title, build: revision ? title.slice(base.length+2,-1) : ''}
}

function download(file, mod, content, css = 'btn') {
  if (!file.url) return `<span class="${css} sample" title="Example release">${content}</span>`
  const jar = /^media\/[a-f0-9]{64}\.jar$/.test(file.url)
  if (!jar && !/^https:\/\//i.test(file.url)) return ''
  const filename = /^[a-z0-9][\w.+-]{0,159}\.jar$/i.test(file.filename || '') ? file.filename : [mod.id, file.version, file.loader, file.minecraft].join('-').replace(/[^a-z0-9._-]/gi,'_')+'.jar'
  const href = jar && !demo && !preview ? trackedURL(mod,file) : file.url
  const {build} = releaseTitle(mod,file)
  return `<a href="${esc(href)}" ${jar ? `download="${filename}"` : ext} aria-label="Download ${esc(mod.name)} ${esc(file.version)}${build ? ' '+esc(build) : ''} for ${esc(file.loader)} ${esc(file.minecraft)}" class="${css}">${content}</a>`
}
function platforms(mod) {
  const links = [['curseforge','CurseForge'],['modrinth','Modrinth'],['github','GitHub'],['website','Website']]
    .filter(([key]) => /^https:\/\//i.test(mod.links[key] || ''))
  if (!links.length) return ''
  return `<section class="panel side"><h2 class="section-title">${icon('link')} Links</h2><div class="platforms">`+
    links.map(([key,name]) => `<a href="${esc(mod.links[key])}" ${ext} class="platform ${key}">${icon(key==='website'?'globe':key)} ${name}${icon('arrow-up-right',17)}</a>`).join('')+'</div></section>'
}
function sidebar(m) {
  return `<aside>${m.files.length ? `<section class="panel side finder">
      <h2 class="section-title">${icon('download')} Download</h2>
      <label for="quick-version">Minecraft version</label>
      <select class="quick-select" id="quick-version">${versions(m.files).map(v => `<option>${esc(v)}</option>`).join('')}</select>
      <div class="loader-label" id="choose-loader">Mod loader</div>
      <div class="side-tabs" role="group" aria-labelledby="choose-loader"></div>
      <div aria-live="polite" id="quick-files"></div>
      <a class="inline-link" href="#mod/${m.id}/files">All files (${m.files.length}) ${icon('arrow-right',16)}</a>
    </section>`:platforms(m)?'':`<section class="panel side"><h2 class="section-title">${icon('download')} Download</h2><p class="muted">No releases yet.</p></section>`}
  ${platforms(m)}</aside>`
}

function quickDownloads(m, preferred) {
  const mc = $('#quick-version').value
  const compatible = m.files.filter(f => f.minecraft === mc)
  const choices = loaders(compatible)
  const loader = choices.includes(preferred) ? preferred : choices[0]
  const file = compatible.find(f => f.loader === loader)
  const tabs = $('.side-tabs')
  tabs.innerHTML = choices.map(value => `<button type="button" data-loader="${esc(value)}" aria-pressed="${value===loader}">${esc(value)}</button>`).join('')
  for (const b of tabs.children) b.onclick = () => {
    quickDownloads(m,b.dataset.loader)
    $$('[data-loader]').find(el => el.dataset.loader === b.dataset.loader)?.focus({preventScroll:true})
  }
  if (!file) return
  const url = '#mod/'+m.id+'/files?' + new URLSearchParams({mc,loader})
  const needsAPI = loader === 'Fabric' && m.id === 'bloodlines'
  $('#quick-files').innerHTML = `
    <div class="file-selected">${esc(file.version)} <span class="chip ${esc(file.channel)}">${esc(file.channel)}</span></div>
    ${download(file, m, file.url ? icon('download',18)+' Download for '+esc(loader) : 'Preview', 'btn primary get-file')}
    ${needsAPI ? `<p class="requirement">Requires <a href="https://www.curseforge.com/minecraft/mc-mods/fabric-api" ${ext}>Fabric API</a>.</p>`:''}
    <a class="inline-link version-notes" href="${esc(url)}">Files and changes for ${esc(mc)} ${icon('chevron-right',15)}</a>`
  $('#quick-version').onchange = () => quickDownloads(m,loader)
}

function feedback(m) {
  const cf = m.links.curseforge && URL.parse(m.links.curseforge)
  const cfLink = cf && /^(www\.)?curseforge\.com$/.test(cf.hostname) && /^\/minecraft\/mc-mods\/[a-z0-9-]+\/?$/i.test(cf.pathname)
    ? cf.origin + cf.pathname.replace(/\/$/,'') + '/comments' : ''
  const issue = m.links.github && URL.parse(m.links.github)
  const issues = issue && issue.hostname === 'github.com' && /^\/[\w.-]+\/[\w.-]+\/?$/.test(issue.pathname)
    ? issue.origin+issue.pathname.replace(/\/$/,'')+'/issues' : ''
  return `<section class="panel block support">
    <h2 class="section-title">${icon('circle-question-mark')} Feedback and help</h2>
    <p>What happened in your world? For a bug, include your Minecraft version, loader, ${esc(m.name)} version and the steps that led to it.</p>
    <div class="help-actions">
    ${cfLink ? `<a class="btn primary" href="${esc(cfLink)}" ${ext}>${icon('curseforge',18)} CurseForge comments ${icon('arrow-up-right',15)}</a>`:''}
    ${issues ? `<a class="btn" href="${esc(issues)}" ${ext}>${icon('github',18)} GitHub issues</a>`:''}
    ${m.links.modrinth ? `<a class="btn" href="${esc(m.links.modrinth)}" ${ext}>${icon('modrinth',18)} Modrinth project</a>`:''}
    </div>
    <p class="safety">Public comments can be read by anyone. Leave out personal details, private server addresses, access tokens and full crash logs.</p>
    ${m.id === 'bloodlines' ? `<h3>Before you report a problem</h3>
      <details><summary>How do I start the story?</summary><p>In Create New World, cycle Difficulty past Hard to Bloodlines. Choose a bloodline, then open the journal from your sheet or type <code>/bloodline story</code>.</p></details>
      <details><summary>Where do I install Bloodlines?</summary><p>Match Minecraft and the loader on both sides. Put one matching Bloodlines JAR in the mods folder on the client and server. Fabric also needs Fabric API.</p></details>
      <details><summary>How do I play with MCA Reborn?</summary><p>Use matching versions for your loader. Complete the MCA character creator first. The bloodline chooser opens after you finish.</p></details>
      <details><summary>What does the feedback setting share?</summary><p>It only shows discussion links. No reports are sent automatically. To hide the links, open Bloodlines settings and select Feedback.</p></details>`:''}
    </section>`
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
    ${m.files[0] ? `<a class="update-link" href="#mod/${m.id}/files">${icon('file-text',17)} What's new in ${esc(m.files[0].version)} ${icon('arrow-right',15)}</a>`:''}
    <div class="prose">${(m.description || m.summary).split(/\n\s*\n/).map(p=>p.startsWith('## ') && p.includes('\n')
        ? '<h3>'+esc(p.slice(3,p.indexOf('\n')))+'</h3><p class="description">'+esc(p.slice(p.indexOf('\n')+1))+'</p>'
        : '<p class="description">'+esc(p)+'</p>').join('')}</div></section>
    ${m.screenshots.length ? `<section class="panel block"><div class="strip">${m.screenshots.slice(0,3).map(screenshot).join('')}</div><a href="#mod/${m.id}/screenshots" class="inline-link">View screenshots (${m.screenshots.length}) ${icon('arrow-right',17)}</a></section>` : ''}`
}
function filesTab(m) {
  return `<section class="panel block files-panel">
    <div class="files-head">
      <h2 class="section-title">${icon('files')} Files <span class="matching" aria-live="polite"></span></h2>
      ${m.files.length ? `<div class="filter-row">${select('mc','Minecraft version','box','All versions',versions(m.files))}
        ${select('platform','Mod loader','layers','All loaders',loaders(m.files))}</div>` : ''}
    </div>
    ${m.files.length ? '<div id="releases"></div>' : '<p class="muted">No files yet.</p>'}</section>`
}
function releaseRow(m, f) {
  const {title,build} = releaseTitle(m,f)
  const label = f.notes ? 'Changelog' : 'Details'
  const heading = `
    ${title ? `<span class="release-title">${esc(title)}</span>` : ''}
    <span class="file-heading"><strong>v${esc(f.version)}</strong><span class="chip ${esc(f.channel)}" title="${esc(f.channel)}">${build ? '<span class="sr">'+esc(f.channel)+' </span>'+esc(build) : esc(f.channel)}</span></span>
    <span class="meta" title="Minecraft ${esc(f.minecraft)}">${grass}<span class="mc-label">Minecraft</span> ${esc(f.minecraft)}</span>
    <span class="meta">${icon('layers',15)} ${esc(f.loader)}</span>`
  const info = f.description || f.notes
    ? `<details class="release-info">
        <summary class="release-header">${heading}<span class="expand">${label} ${icon('chevron-down',15)}</span></summary>
        <div class="release-body">
          ${f.description ? `<p class="release-desc">${esc(f.description)}</p>` : ''}
          ${f.notes ? `<p class="description">${esc(f.notes)}</p>` : ''}
        </div>
      </details>`
    : `<div class="release-info release-header">${heading}</div>`
  return `<div class="release">${info}${download(f,m, f.url ? icon('download',16)+'<span>Download</span>' : 'Preview')}</div>`
}
function renderFiles(m) {
  const ver = $('#mc').value, loader = $('#platform').value
  const matches = m.files.filter(f => (!ver || f.minecraft===ver) && (!loader || f.loader===loader))
  $('.matching').textContent = matches.length
  $('#releases').innerHTML = matches.map(f => releaseRow(m,f)).join('') ||
    '<p class="muted">No files for this combination. Try another version or loader.</p>'
}
function detail(m, route) {
  let [tab,query] = route.split('?')
  const selection = new URLSearchParams(query || '')
  const root = '#mod/'+m.id
  const accent = /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#b8a3ff'
  const tabs = [['','book-open','Overview'],['files','files','Files'],['screenshots','images','Screenshots'],['feedback','circle-question-mark','Feedback']]
  if (!tabs.some(([key])=>key===tab)) tab=''
  main.innerHTML = `<article class="wrap detail" data-panel="${esc(tab||'overview')}" style="--mod:${accent}">
    <div class="detail-head">
      <div class="page-nav"><a href="#mods">${icon('arrow-left',17)} All mods</a>${icon('chevron-right',15)} ${esc(m.name)}</div>
      ${downloadStats(m)}
    </div>
    <h1 class="sr">${esc(m.name)} by Whimsy</h1>
    ${banner(m,'detail')}
    <nav aria-label="Mod details" class="tabs">${tabs.map(([key,glyph,label]) =>
      `<a href="${root}${key?'/'+key:''}" ${key===tab?'aria-current="page"':''}>${icon(glyph,18)}${label}</a>`).join('')}</nav>
    ${demo ? '<p class="demo">Example mod · Preview only. Downloads are unavailable.</p>' : ''}
    <div class="columns"><div class="primary-column">${tab==='files'?filesTab(m):tab==='screenshots'?gallery(m):tab==='feedback'?feedback(m):overview(m)}</div>
      ${tab==='files'?`<aside>${platforms(m)}<section class="panel side"><h2 class="section-title">Release types</h2>
        <p class="key"><span class="chip Release">Release</span> Stable version</p><p class="key"><span class="chip Beta">Beta</span> In testing</p><p class="key"><span class="chip Alpha">Alpha</span> Early build</p></section></aside>` : sidebar(m)}
    </div></article>`
  if ($('#releases')) {
    for (const [id,key] of [['mc','mc'],['platform','loader']]) {
      const control = $('#'+id)
      if (selection.get(key) && Array.from(control.options).some(o=>o.value === selection.get(key))) {
        control.value = selection.get(key)
        control.parentElement.querySelector('span').textContent = control.value
      }
      bindSelect(id, () => {
        const query = new URLSearchParams()
        if ($('#mc').value) query.set('mc',$('#mc').value)
        if ($('#platform').value) query.set('loader',$('#platform').value)
        history.replaceState(null,'',root+'/files'+(query.size?'?'+query:''))
        renderFiles(m)
      })
    }
    renderFiles(m)
  }
  if ($('#quick-files')) {
    $('#quick-version').value = m.files[0].minecraft
    quickDownloads(m, m.files[0].loader)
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
  if (previewTheme && window.parent !== window && $('#mods')) {
    // The inert preview has an opaque origin. Only report its public theme.
    const images = $$('.panorama img, .wm-art')
    Promise.all([document.fonts.ready, ...images.map(image => image.decode())]).then(() => {
      window.parent.postMessage({type:'whimsy-mods-ready', theme:previewTheme}, '*')
    }).catch(() => {}) // The parent keeps the snapshot if an asset is missing.
  }
} catch (error) {
  console.error(error)
  main.innerHTML = loadError
}
