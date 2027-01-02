// These four local files are also bundled into the offline preview.
export function workshopArt(light) {
  const wide = light ? 'assets/cottage-day.webp?v=workshop' : 'assets/cottage-night.webp?v=workshop'
  const phone = light ? 'assets/cottage-phone-day.webp?v=workshop' : 'assets/cottage-phone-night.webp?v=workshop'
  return `<picture class="panorama" aria-hidden="true">
    <source media="(max-width: 600px)" srcset="${phone}">
    <img alt="" src="${wide}" fetchpriority="high">
  </picture>`
}
