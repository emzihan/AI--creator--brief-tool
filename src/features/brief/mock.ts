import { initialBrief, type BriefDraft, type ItemGroup, type ProductInput } from './model'

const references = [
  { id: 'routine', title: 'Bag-pack Routine', description: 'Casual everyday-carry context showing how the bottle fits into a daily routine.', url: 'https://www.tiktok.com/@example/video/1001' },
  { id: 'demo', title: 'Quick Feature Demonstration', description: 'Simple product-focused demonstration highlighting the bottle’s practical everyday features.', url: 'https://www.tiktok.com/@example/video/1002' },
]

export function makeMockDraft(product: ProductInput): BriefDraft {
  const name = product.name.trim()
  const isExample = name === initialBrief.product.name && product.description.trim() === initialBrief.product.description
  const keywords = product.keywords.split(/[,·]/).map(keyword => keyword.trim()).filter(Boolean)
  const hooks = isExample ? [
    'Your bag called. It’s done with leaky water bottles.',
    'Still buying a new plastic bottle every day? Try this.',
    'Cold water at 9 a.m. Still cold after your commute home.',
  ] : [
    'Here’s where ' + name + ' fits into my routine.',
    'Curious about ' + name + '? Let’s take a closer look.',
    'Here’s what to look for when trying ' + name + '.',
  ]
  const points = isExample ? [
    'Slim design makes it easy to carry during daily commutes.',
    'Leakproof lid helps prevent spills when carrying the bottle.',
    'Double-wall insulation keeps drinks cold for up to 24 hours.',
  ] : [
    keywords[0] || product.description.trim(),
    keywords[1] || 'Show how to use ' + name + ' in a realistic setting.',
    keywords[2] || product.mustMention.trim() || 'Show the feature that matters most to your audience.',
  ]

  return {
    hooks: hooks.map((text, index) => ({ id: 'hook-' + (index + 1), text })),
    talkingPoints: points.map((text, index) => ({ id: 'point-' + (index + 1), text })),
    references: references.map(reference => isExample ? { ...reference } : {
      ...reference,
      description: reference.id === 'routine'
        ? 'Show how ' + name + ' fits into an everyday routine.'
        : 'Show one practical feature of ' + name + ' in use.',
    }),
  }
}

export function mockSuggestion(product: ProductInput, group: ItemGroup, itemId: string) {
  if (group === 'talkingPoints') return 'Demonstrate one practical benefit of ' + product.name.trim() + ' in everyday use.'
  if (itemId === 'hook-2' && product.name === initialBrief.product.name) {
    return 'One reusable bottle. A little less single-use plastic in your day.'
  }
  return 'Let me show you how I’d use ' + product.name.trim() + '.'
}
