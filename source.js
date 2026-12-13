export const preview = false, demo = false
export const loadError = '<div class="empty"><h2>Couldn’t load the catalog</h2><a class="btn" href="">Try again</a></div>'

export async function loadCatalog(url = 'catalog.json') {
  const response = await fetch(url, {cache:'no-cache'})
  if (!response.ok) throw Error('Catalog unavailable')
  return (await response.json()).mods
}
