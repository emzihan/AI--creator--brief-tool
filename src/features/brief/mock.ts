import type { BriefDraft, ProductInput, SellingPointPair } from './model'

export function generationSource(product: ProductInput) {
  return JSON.stringify([product.name.trim(), product.description.trim(), product.keywords.trim()])
}

export function makeMockDraft(product: ProductInput): BriefDraft {
  const name = product.name.trim()
  const hooks = [
    'Curious about ' + name + '? Let’s take a closer look.',
    'What is ' + name + '? Here’s a quick walkthrough.',
    'Let me show you what ' + name + ' looks like in use.',
  ]
  return {
    source: generationSource(product),
    hooks: hooks.map((text, index) => ({ id: 'hook-' + (index + 1), text })),
    talkingPoints: [0, 1, 2].map(index => makePair(product, index)),
    suggestions: [
      { id: 'walkthrough', title: 'Quick Product Walkthrough', description: 'Open with a close-up of ' + name + ', then show one detail from the description.' },
      { id: 'use-case', title: 'In-Use Demonstration', description: 'Show ' + name + ' in a setting that fits its intended use, then recap what the viewer saw.' },
    ],
  }
}

export function makePair(product: ProductInput, index: number, alternative = false): SellingPointPair {
  const keywords = product.keywords.split(/[,，·;；\n]/)
  const details = product.description.split(/(?<=[.!?。！？；;])\s*|\n+/u)
  const sources = [...new Set([...keywords, ...details].map(value => value.trim()).filter(Boolean))]
  const source = sources[index % sources.length] ?? product.name.trim()
  const title = Array.from(source.replace(/[.!?。！？；;]+$/u, ''))
  const shortTitle = title.length > 56 ? title.slice(0, 55).join('').replace(/\s+\S*$/u, '') + '…' : title.join('')
  const angles = [
    'Introduce this product detail: ',
    'Show how this detail applies in context: ',
    'Use a close-up or recap to highlight: ',
  ]
  return {
    id: 'point-' + (index + 1),
    sellingPoint: shortTitle,
    talkingPoint: (alternative ? 'Show the viewer a concrete example of this supplied detail: ' : angles[index]) + source,
  }
}
