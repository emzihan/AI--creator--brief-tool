export interface ProductContext {
  brandName?: string
  name: string
  /** Product context and intended uses; never a substitute for supplied selling points. */
  description: string
  /** Required user-provided selling points; primary requirements for generated pairs. */
  keywords: string
  price: string
  color: string
  size: string
  variants: string
}

/** A short spoken attention hook: pain point, curiosity, or hypothetical lifestyle/POV.
 * Avoid feature inventories, repeated technical names, and invented testimonials.
 */
export interface HookContent { text: string }
/** Title traces to a user selling point. Guidance explains supported value or proposes
 * a cautious demonstration when the description does not explain a technical feature.
 * Technical names and supplied specifications must survive intact in the pair.
 */
export interface PairContent { sellingPoint: string; talkingPoint: string }
export interface SavedHook extends HookContent { id: string }
export interface SavedPair extends PairContent { id: string }
export interface SavedContent { hooks: SavedHook[]; talkingPoints: SavedPair[] }
export interface BriefRequest { product: ProductContext }
export interface BriefResponse {
  mode: 'mock'
  hooks: HookContent[]
  talkingPoints: PairContent[]
}
export type RegenerateRequest = {
  product: ProductContext
  itemId: string
  saved: SavedContent
} & ({ type: 'hook'; current: HookContent } | { type: 'pair'; current: PairContent })
export type RegenerateResponse = { mode: 'mock'; itemId: string } & (
  { type: 'hook'; replacement: HookContent } | { type: 'pair'; replacement: PairContent }
)
export interface ApiErrorBody { error: { code: string; message: string } }

export class ContractError extends Error {
  constructor(message: string) { super(message); this.name = 'ContractError' }
}

function fail(message: string): never { throw new ContractError(message) }
function object(value: unknown, keys: string[], label: string, optional: string[] = []): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(label + ' must be an object.')
  const result = value as Record<string, unknown>
  if (Object.keys(result).some(key => !keys.includes(key)) || keys.some(key => !(key in result) && !optional.includes(key))) {
    fail(label + ' has missing or unsupported fields.')
  }
  return result
}
function string(value: unknown, max: number, label: string, required = true): string {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) {
    fail(label + ' must be ' + (required ? 'non-empty text' : 'text') + ' up to ' + max + ' characters.')
  }
  return value as string
}
function list<T>(value: unknown, label: string, read: (value: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length !== 3) fail(label + ' must contain exactly 3 items.')
  return value.map(read)
}
function hook(value: unknown, max = 240): HookContent {
  const item = object(value, ['text'], 'Hook')
  return { text: string(item.text, max, 'Hook text') }
}
function pair(value: unknown, max = 650, titleMax = 100): PairContent {
  const item = object(value, ['sellingPoint', 'talkingPoint'], 'Pair')
  return {
    sellingPoint: string(item.sellingPoint, titleMax, 'Selling point'),
    talkingPoint: string(item.talkingPoint, max, 'Talking point'),
  }
}
export function sellingPoints(value: string) {
  return value.split(/(?<!\d)[,，]|[,，](?!\d)|[、·;；\r\n]/u).map(point => point.trim()).filter(Boolean)
}

function product(value: unknown): ProductContext {
  const item = object(value, ['name', 'description', 'keywords', 'variants', 'mustMention', 'price', 'color', 'size', 'brandName'], 'Product', ['price', 'color', 'size', 'brandName', 'mustMention'])
  // Accept old clients' legacy field, but never forward it into active generation.
  if (item.mustMention !== undefined) string(item.mustMention, 2000, 'Legacy requirements', false)
  const keywords = string(item.keywords, 2000, 'Selling Points')
  if (!sellingPoints(keywords).length) fail('Add at least one non-empty Selling Point.')
  return {
    ...(item.brandName === undefined ? {} : { brandName: string(item.brandName, 300, 'Brand name', false) }),
    name: string(item.name, 160, 'Product name'),
    description: string(item.description, 12000, 'Product description'),
    keywords,
    price: string(item.price === undefined ? '' : item.price, 300, 'Price', false),
    color: string(item.color === undefined ? '' : item.color, 300, 'Color', false),
    size: string(item.size === undefined ? '' : item.size, 300, 'Size', false),
    variants: string(item.variants, 1000, 'Variants', false),
  }
}
function normalize(value: string) { return value.trim().replace(/\s+/gu, ' ').toLocaleLowerCase() }
function uniqueIds(items: { id: string }[]) {
  if (new Set(items.map(item => item.id)).size !== items.length) fail('Saved item IDs must be unique.')
}
export function parseBriefRequest(value: unknown): BriefRequest {
  return { product: product(object(value, ['product'], 'Request').product) }
}
export function parseBriefResponse(value: unknown): BriefResponse {
  const result = object(value, ['mode', 'hooks', 'talkingPoints'], 'Brief response')
  if (result.mode !== 'mock') fail('Unexpected generation mode.')
  const hooks = list(result.hooks, 'Hooks', value => hook(value))
  if (new Set(hooks.map(item => normalize(item.text))).size !== 3) fail('Hooks must be distinct.')
  return { mode: 'mock', hooks, talkingPoints: list(result.talkingPoints, 'Pairs', value => pair(value)) }
}
export function parseRegenerateRequest(value: unknown): RegenerateRequest {
  const result = object(value, ['product', 'type', 'itemId', 'current', 'saved'], 'Regeneration request')
  const source = product(result.product)
  const itemId = string(result.itemId, 100, 'Item ID')
  const saved = object(result.saved, ['hooks', 'talkingPoints'], 'Saved content')
  const hooks = list(saved.hooks, 'Saved hooks', value => {
    const item = object(value, ['id', 'text'], 'Saved hook')
    return { id: string(item.id, 100, 'Hook ID'), text: string(item.text, 12000, 'Saved hook text') }
  })
  const talkingPoints = list(saved.talkingPoints, 'Saved pairs', value => {
    const item = object(value, ['id', 'sellingPoint', 'talkingPoint'], 'Saved pair')
    return { id: string(item.id, 100, 'Pair ID'), ...pair({ sellingPoint: item.sellingPoint, talkingPoint: item.talkingPoint }, 12000, 2000) }
  })
  uniqueIds(hooks); uniqueIds(talkingPoints)
  const common = { product: source, itemId, saved: { hooks, talkingPoints } }
  if (result.type === 'hook') {
    const current = hook(result.current, 12000)
    if (!hooks.some(item => item.id === itemId && item.text === current.text)) fail('Selected hook must match its saved version.')
    return { ...common, type: 'hook', current }
  }
  if (result.type === 'pair') {
    const current = pair(result.current, 12000, 2000)
    if (!talkingPoints.some(item => item.id === itemId && item.sellingPoint === current.sellingPoint && item.talkingPoint === current.talkingPoint)) {
      fail('Selected pair must match its saved version.')
    }
    return { ...common, type: 'pair', current }
  }
  return fail('Item type must be hook or pair.')
}
export function parseRegenerateResponse(value: unknown): RegenerateResponse {
  const result = object(value, ['mode', 'type', 'itemId', 'replacement'], 'Regeneration response')
  if (result.mode !== 'mock') fail('Unexpected generation mode.')
  const itemId = string(result.itemId, 100, 'Item ID')
  if (result.type === 'hook') return { mode: 'mock', type: 'hook', itemId, replacement: hook(result.replacement) }
  if (result.type === 'pair') return { mode: 'mock', type: 'pair', itemId, replacement: pair(result.replacement) }
  return fail('Unexpected replacement type.')
}
export function parseApiError(value: unknown): ApiErrorBody {
  const envelope = object(value, ['error'], 'API error')
  const error = object(envelope.error, ['code', 'message'], 'API error details')
  return { error: { code: string(error.code, 60, 'Error code'), message: string(error.message, 300, 'Error message') } }
}
export function validateReplacement(request: RegenerateRequest, response: RegenerateResponse) {
  if (request.type !== response.type || request.itemId !== response.itemId) fail('Replacement does not match the requested item.')
  if (request.type === 'hook' && response.type === 'hook') {
    if (request.saved.hooks.some(item => normalize(item.text) === normalize(response.replacement.text))) fail('The alternative repeats saved hook content.')
  }
  if (request.type === 'pair' && response.type === 'pair') {
    if (request.saved.talkingPoints.some(item => normalize(item.sellingPoint) === normalize(response.replacement.sellingPoint)
      && normalize(item.talkingPoint) === normalize(response.replacement.talkingPoint))) fail('The alternative repeats saved pair content.')
  }
}

export function productContext(product: ProductContext): ProductContext {
  return {
    ...(product.brandName?.trim() ? { brandName: product.brandName.trim() } : {}),
    name: product.name.trim(), description: product.description.trim(), keywords: product.keywords.trim(),
    price: product.price.trim(), color: product.color.trim(), size: product.size.trim(),
    variants: product.variants.trim(),
  }
}
export function generationSource(product: ProductContext) {
  return JSON.stringify({ contract: 5, ...productContext(product) })
}
