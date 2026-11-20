import {
  parseBriefResponse, parseRegenerateResponse, validateReplacement, sellingPoints,
  type BriefRequest, type BriefResponse, type RegenerateRequest, type RegenerateResponse,
} from '../shared/aiContracts.ts'
import { HOOK_ANGLES } from './generationGuidance.ts'

function concise(value: string, max: number) {
  const text = value.trim().replace(/\s+/gu, ' ')
  if (text.length <= max) return text
  let result = ''
  for (const character of text) {
    if (result.length + character.length > max - 1) break
    result += character
  }
  return result + '…'
}
function chinese(request: BriefRequest) {
  return (request.product.description.match(/\p{Script=Han}/gu)?.length ?? 0) > request.product.description.length / 4
}
function words(value: string) {
  const generic = new Set(['design', 'feature', 'technology', 'product', 'with', 'and', 'for', 'the', 'this', 'that', '设计', '技术', '产品', '特点'])
  return [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(value.toLocaleLowerCase())]
    .filter(item => item.isWordLike && item.segment.length > 1 && !generic.has(item.segment)).map(item => item.segment)
}
function evidence(point: string, request: BriefRequest) {
  // Keep complete supplied sentences, including decimal specifications and qualifications.
  const sentences = request.product.description.split(/(?<=[。！？])|(?<=[.!?])\s+|\n+/u).map(value => value.trim()).filter(Boolean)
  const tokens = words(point)
  return sentences.map(sentence => ({
    sentence,
    score: tokens.filter(token => sentence.toLocaleLowerCase().includes(token)).length,
  })).sort((a, b) => b.score - a.score).find(item => item.score > 0)?.sentence
}
function scene(request: BriefRequest) {
  const description = request.product.description.split(/[,，。！？;；\n]/u)
    .filter(clause => !/\b(?:not|never|without|no)\b|不|无|未|非/iu.test(clause)).join(' ')
  const zh = chinese(request)
  const scenes: [RegExp, string, string][] = [
    [/\bcommut(?:e|ing)\b|通勤/iu, 'your commute', '出门通勤'],
    [/\b(?:read|reading)\b|阅读|读书/iu, 'some reading time', '准备阅读'],
    [/\b(?:travel|travelling|traveling|trip)\b|旅行|出游/iu, 'your next trip', '准备旅行'],
    [/\b(?:workout|exercise|training)\b|健身|锻炼|训练/iu, 'your next workout', '准备锻炼'],
    [/\b(?:cook|cooking|baking)\b|做饭|烹饪|烘焙/iu, 'time in the kitchen', '准备下厨'],
    [/\b(?:daily|everyday|routine)\b|日常|每天/iu, 'your daily routine', '安排今天的日常'],
  ]
  const match = scenes.find(([pattern]) => pattern.test(description))
  return match ? (zh ? match[2] : match[1]) : undefined
}
function hookOptions(request: BriefRequest, index: number): string[] {
  const zh = chinese(request)
  const occasion = scene(request)
  const points = request.product.keywords
  const angle = HOOK_ANGLES[index % HOOK_ANGLES.length]
  if (angle === 'pain point') {
    if (/lightweight|weight|轻便|轻量|重量/iu.test(points)) return zh
      ? ['出门前，你会在意随身物品的重量吗？', '挑东西时，你先看重量还是外观？', '每天带出门的东西，你会怎么选？', '日常用品，你最在意哪个细节？']
      : ['Does weight matter when you’re choosing?', 'What earns a place in your everyday essentials?', 'Another choice to make before you head out?', 'Weight or looks—which do you check first?']
    return zh
      ? ['选择太多，不知道先看哪一点？', '挑来挑去，什么才是你在意的？', '选日常用品，你也会纠结吗？', '下单前，你最想弄清楚什么？']
      : ['Too many options—what actually matters to you?', 'Ever get stuck deciding which details matter?', 'Another choice to make for your daily routine?', 'What do you wish you knew before choosing?']
  }
  if (angle === 'curiosity') return zh
    ? ['这个细节，你会在下单前注意到吗？', '先别急着选，看看这里。', '换个角度，会注意到什么？', '你会先检查哪一个细节？']
    : ['Would you notice this before choosing?', 'Wait—look at this detail first.', 'What would you check before picking one?', 'Would this detail change your pick?']
  if (occasion) return zh
    ? ['POV：' + occasion + '，你会怎么选？', '今天' + occasion + '，先看看这些细节。', '把镜头带进日常：' + occasion + '。', 'POV：' + occasion + '前的准备时间。']
    : ['POV: getting ready for ' + occasion + '.', 'A little prep before ' + occasion + '.', 'Come along as we get ready for ' + occasion + '.', 'POV: choosing the details for ' + occasion + '.']
  return zh
    ? ['POV：为今天挑选日常用品。', '今天的准备时间，从细节开始。', '把镜头带进你的日常选择。', 'POV：把日常用品放进今天的计划。']
    : ['POV: picking the details for your day.', 'A little prep for an ordinary day.', 'Come along for a closer look at everyday details.', 'POV: choosing what fits into your routine.']
}
function talkingPoint(point: string, request: BriefRequest, angle: number) {
  const zh = chinese(request)
  const suppliedFact = evidence(point, request)
  const technical = /\b[A-Z]{2,}(?:[- ]?[A-Z0-9]+)*\b|[A-Z][a-z]+[A-Z][A-Za-z]*|\d/u.test(point)
    || /technology|技术|科技|专利/iu.test(point)
  const explained = suppliedFact && /\b(?:allows?|helps?|keeps?|provides?|supports?|reduces?|improves?|enables?|absorbs?|distributes?|retains?)\b|便于|有助于|保持|提供|减少|吸收|分散|防止|支持|透气/iu.test(suppliedFact)
  const fact = technical && !explained ? undefined : suppliedFact
  const selected = request.product
  const metadata: [RegExp, string, string, string][] = [
    [/price|cost|价格|售价|费用/iu, selected.price,
      'Show the listed price “' + selected.price + '” clearly on screen, with its currency visible. Let viewers check it before choosing.',
      '在画面上清楚展示标价“' + selected.price + '”及币种，让观众在选择前确认。'],
    [/colou?r|颜色|配色/iu, selected.color,
      'Show “' + selected.color + '” in a well-lit close-up so viewers can judge the supplied color for themselves.',
      '在光线充足的特写中展示“' + selected.color + '”，让观众看清提供的颜色。'],
    [/size|尺寸|尺码/iu, selected.size,
      'Keep the supplied size “' + selected.size + '” visible while showing the product. Explain how to check the listed size before choosing.',
      '展示产品时标出提供的尺寸或尺码“' + selected.size + '”，引导观众在选择前核对。'],
  ]
  const metadataFact = metadata.find(([pattern, value]) => value.trim() && pattern.test(point))
  // Always retain the full source point here, even when its title needs shortening.
  const source = '“' + point.trim() + '”'
  if (metadataFact) {
    const stages = zh
      ? ['用开场特写呈现。', '把这个信息放进简短演示。', '结尾再次展示这个信息。', '在演示过程中保留这个信息。']
      : ['Open with a clear close-up.', 'Include this information in a short walkthrough.', 'Finish with this information on screen.', 'Keep this detail visible during the demonstration.']
    return source + ' — ' + (zh ? metadataFact[3] : metadataFact[2]) + ' ' + stages[angle % stages.length]
  }
  if (fact && fact.length + source.length < 470) {
    const guides = zh ? [
      '展示这个特点的使用方式，并解释提供的细节：“' + fact + '”',
      '用一段清晰演示配合提供的说明：“' + fact + '”',
      '结尾聚焦这个特点，并说明：“' + fact + '”',
      '先拍细节，再结合提供的说明：“' + fact + '”',
    ] : [
      'Show this feature in use and explain the supplied detail: “' + fact + '”',
      'Film a clear demonstration while explaining the supplied detail: “' + fact + '”',
      'End on the feature as you explain the supplied detail: “' + fact + '”',
      'Open on the detail, then explain the supplied information: “' + fact + '”',
    ]
    return source + ' — ' + guides[angle % guides.length]
  }
  if (!technical && !fact) {
    const guidance = zh ? [
      '用一段清晰演示呈现这个特点，让观众自己看清具体细节。',
      '围绕这个特点拍摄一个使用片段，并展示可见的产品细节。',
      '用特写和一个使用镜头总结这个特点，保留用户提供的措辞。',
      '在画面中标出这个特点，配合一段完整的使用演示。',
    ] : [
      'Make this feature clear in one short demonstration. Let viewers see the specific detail for themselves.',
      'Build a short use sequence around this feature and show the visible product details.',
      'Recap this feature with a close-up and one use shot, keeping the supplied wording.',
      'Keep this feature on screen alongside one complete demonstration of the product in use.',
    ]
    return source + ' — ' + guidance[angle % guidance.length]
  }
  const cautious = zh ? [
    '在演示画面上保留这个名称。先向品牌确认其作用，再补充功能或性能解释。',
    '用特写配合这个名称，让观众看清产品。请品牌补充技术说明后再解释它的效果。',
    '围绕这个名称安排展示镜头，并向品牌确认可使用的解释或数据。',
    '清楚展示这个名称和产品细节。涉及功能或效果的描述，需要品牌提供依据。',
  ] : [
    'Keep this name on screen alongside a product demonstration. Ask the brand how it works before adding claims about its effect.',
    'Pair this exact name with a close-up of the product. Get the brand’s explanation before describing its technical effect.',
    'Build a visual demonstration around this callout, then ask the brand for an approved explanation or supporting data.',
    'Show this exact callout and the product details clearly. Get supporting information before describing its function or results.',
  ]
  return source + ' — ' + cautious[angle % cautious.length]
}
function selectedPoint(request: RegenerateRequest) {
  const points = sellingPoints(request.product.keywords)
  const saved = request.type === 'hook' ? request.saved.hooks : request.saved.talkingPoints
  const index = Math.max(0, saved.findIndex(item => item.id === request.itemId))
  const current = request.type === 'pair' ? request.current.sellingPoint + ' ' + request.current.talkingPoint : request.current.text
  return {
    point: points.find(point => current.toLocaleLowerCase().includes(concise(point, 100).toLocaleLowerCase()))
      ?? points[index % points.length],
    index,
  }
}
export interface GenerationService {
  generate(request: BriefRequest): Promise<BriefResponse>
  regenerate(request: RegenerateRequest): Promise<RegenerateResponse>
}

export const mockService: GenerationService = {
  async generate(request) {
    const points = sellingPoints(request.product.keywords)
    if (!points.length) throw new Error('Selling Points are required.')
    return parseBriefResponse({
      mode: 'mock',
      hooks: HOOK_ANGLES.map((_, index) => ({ text: hookOptions(request, index)[0] })),
      talkingPoints: [0, 1, 2].map(index => ({
        sellingPoint: concise(points[index % points.length], 100),
        talkingPoint: talkingPoint(points[index % points.length], request, index),
      })),
    })
  },
  async regenerate(request) {
    if (!sellingPoints(request.product.keywords).length) throw new Error('Selling Points are required.')
    const { point, index } = selectedPoint(request)
    const current = request.type === 'hook' ? request.current.text : request.current.talkingPoint
    const hash = Array.from(current).reduce((sum, character) => (sum * 31 + character.codePointAt(0)!) >>> 0, 0)
    for (let offset = 0; offset < 4; offset++) {
      const variant = (hash + offset) % 4
      const response = parseRegenerateResponse(request.type === 'hook'
        ? { mode: 'mock', type: 'hook', itemId: request.itemId, replacement: { text: hookOptions(request, index)[variant] } }
        : { mode: 'mock', type: 'pair', itemId: request.itemId, replacement: {
          sellingPoint: concise(point, 100), talkingPoint: talkingPoint(point, request, variant),
        } })
      try { validateReplacement(request, response); return response }
      catch { /* Try another angle when it repeats saved content. */ }
    }
    throw new Error('No distinct mock alternative is available.')
  },
}
