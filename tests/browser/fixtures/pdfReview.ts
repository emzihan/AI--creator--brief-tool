import { initialBrief, type BriefDraft } from '../../../src/features/brief/model.ts'

/** Synthetic product artwork/content for layout QA, never loaded into a user's workspace. */
export async function pdfReviewFixture(kind: string) {
  const skincare = kind.startsWith('skincare')
  const product = { ...initialBrief.product, brandName: skincare ? 'CALM' : 'STRIDE', name: skincare ? 'Daily Moisturizer' : 'Everyday Runner',
    description: skincare ? 'A fragrance-free facial moisturizer in a 50 ml pump bottle, made for a simple daily skincare routine.' : 'Lightweight running shoes with a mesh upper and rubber outsole, designed for everyday runs, commuting and casual walks.',
    price: skincare ? '€28' : '45', color: skincare ? 'Soft ivory' : 'Red', size: skincare ? '50 ml' : '43',
    keywords: skincare ? 'Fragrance-free; Pump bottle; Daily routine' : 'Lightweight design; Mesh upper; Rubber outsole',
    mustMention: skincare ? 'Show the pump dispenser and the stated 50 ml size.' : 'Show the supplied red colorway and the mesh upper in close-up.',
    hashtags: skincare ? '#DailySkincare #SimpleRoutine' : '#EverydayRunner #DailyCommute #RunningStyle', referenceUrls: [] as string[] }
  const draft: BriefDraft = { source: '', hooks: (skincare ? ['Your morning routine, one simple step.', 'A closer look at what’s on your bathroom shelf.', 'POV: keeping your daily routine simple.'] : ['From your morning commute to an evening walk.', 'What do you look for in your everyday pair?', 'POV: one pair, a full day of plans.']).map((text, i) => ({ id: 'h' + i, text })),
    talkingPoints: (skincare ? [
      ['Fragrance-free formula', 'Introduce the stated fragrance-free feature without making skin-treatment claims.'],
      ['Pump bottle', 'Show how the pump dispenses the product as part of a simple routine.'],
      ['Made for daily routines', 'Place the bottle alongside your everyday skincare essentials.'],
    ] : [
      ['Lightweight design', 'Pick up the shoe and introduce its lightweight design for everyday use.'],
      ['Mesh upper', 'Film the texture up close so viewers can see the supplied mesh construction.'],
      ['Rubber outsole', 'Turn the shoe over to show the outsole, then cut to a casual walking shot.'],
    ]).map(([sellingPoint, talkingPoint], i) => ({ id: 'p' + i, sellingPoint, talkingPoint })), suggestions: [{ id: 's1', title: 'Mock Shooting Suggestion', description: 'Show the supplied product in a simple everyday setting, then film its stated details up close.' }] }
  const counts: Record<string, number> = { 'running-shoe': 3, skincare: 1, 'skincare-short': 1, square: 2, opaque: 2, 'no-image': 0, long: 3 }
  product.referenceUrls = Array.from({ length: counts[kind] ?? 3 }, (_, i) => 'https://www.tiktok.com/@example/video/' + (20001 + i))
  if (kind.startsWith('long')) {
    product.brandName = 'STRIDE Everyday Collection'
    product.name = 'Everyday Runner — Mesh Upper Edition for Commuting and Casual Walks'
    product.description += ' The creator should show the upper texture, the shape of the shoe and the outsole. Keep the setting familiar: packing a bag, leaving home and walking through the neighborhood. Focus on these supplied details without suggesting measured performance.'
    product.hashtags = '#EverydayRunner #DailyCommute #RunningStyle #CasualWalks #EverydayOutfit #MeshUpper #ProductDetails #CreatorBrief #OnTheGo #DailyRoutine #ShoeStyle #StreetStyle'
  }
  if (kind === 'skincare-short') product.description = 'A fragrance-free moisturizer in a 50 ml pump bottle.'
  if (kind === 'no-image') { product.price = ''; product.color = ''; product.size = ''; product.hashtags = ''; product.brandName = '' }
  let imageUrl: string | undefined
  if (kind !== 'no-image' && kind !== 'long') {
    const svg = skincare ? `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="680" viewBox="0 0 360 680"><defs><linearGradient id="b"><stop stop-color="#F2CABB"/><stop offset="1" stop-color="#BA8070"/></linearGradient></defs><rect x="124" y="50" width="114" height="50" rx="9" fill="#D5B8A9"/><path d="M178 50V30H268V47H198V63" fill="#B88E7C"/><rect x="150" y="96" width="60" height="28" fill="#C7A090"/><rect x="87" y="118" width="186" height="489" rx="42" fill="url(#b)"/><rect x="104" y="264" width="152" height="209" rx="8" fill="#FFF7ED"/><text x="180" y="322" text-anchor="middle" font-size="29" font-family="serif" fill="#654C43">CALM</text><text x="180" y="360" text-anchor="middle" font-size="14" fill="#654C43">DAILY MOISTURIZER</text><text x="180" y="436" text-anchor="middle" font-size="14" fill="#654C43">50 ml</text></svg>` : `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="440" viewBox="0 0 760 440">${kind === 'opaque' ? '<rect width="760" height="440" fill="#F6F1EC"/>' : ''}<defs><linearGradient id="u" x2="1" y2="1"><stop stop-color="#DA6C64"/><stop offset="1" stop-color="#A4343F"/></linearGradient><pattern id="m" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" fill="#FFE6DF" opacity=".45"/></pattern></defs><path d="M80 268C90 234 164 240 226 193L331 95L400 119L455 202L604 233Q675 244 687 287L654 327H112Z" fill="url(#u)"/><path d="M80 268C90 234 164 240 226 193L331 95L400 119L455 202L604 233Q675 244 687 287L654 327H112Z" fill="url(#m)"/><path d="M74 281Q184 306 283 284Q396 260 470 281L689 284L678 322Q623 344 500 329L283 332Q174 350 80 322Z" fill="#F5ECE4"/><path d="M79 322Q177 348 283 333L503 330Q622 345 676 322L665 342L501 350L279 350Q157 366 85 340Z" fill="#493D42"/><path d="M231 201L307 136M248 222L328 153M275 235L350 173M305 248L371 195" stroke="#F8E8DE" stroke-width="11" stroke-linecap="round"/><path d="M399 130Q376 166 436 234L479 252" fill="none" stroke="#80343D" stroke-width="22"/><path d="M478 232L575 252L552 275L451 254Z" fill="#F9D8CF"/><path d="M331 95L350 76L371 92" fill="none" stroke="#8A3540" stroke-width="15"/></svg>`
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode()
    const canvas = document.createElement('canvas'); canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; const ctx = canvas.getContext('2d')!
    if (kind === 'square') { canvas.height = canvas.width; ctx.fillStyle = '#F6F1EC'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, (canvas.height - img.naturalHeight) / 2) }
    else ctx.drawImage(img, 0, 0)
    imageUrl = canvas.toDataURL('image/png')
  }
  return { product, draft, imageUrl }
}
