import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { AIServiceError } from './aiService.ts'

export const DEFAULT_AI_MODEL = 'deepseek/deepseek-v4-flash'
export type AITask = 'brief' | 'hook' | 'pair'
export interface AIConfig {
  provider: 'mock' | 'openrouter'
  model: string
  apiKey: string
  timeoutMs: number
  tokens: Record<AITask, number>
  allowPaidRequests: boolean
  maxPrice: { prompt: number; completion: number; request: number }
}
const configurationError = () => new AIServiceError('AI_CONFIGURATION', 'Invalid AI configuration. Check server/.env locally; no credentials are logged.')
export function readServerEnvironment(file = new URL('./.env', import.meta.url), environment: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  let local: NodeJS.ProcessEnv = {}
  try { local = parseEnv(readFileSync(file, 'utf8')) }
  catch (failure) { if ((failure as NodeJS.ErrnoException).code !== 'ENOENT') throw configurationError() }
  return { ...local, ...Object.fromEntries(Object.entries(environment).filter(([, value]) => value !== undefined)) }
}
/** Pure parser: tests explicitly supply environments; no file or network access. */
export function parseAIConfig(environment: NodeJS.ProcessEnv = {}): AIConfig {
  const provider = environment.AI_PROVIDER ?? 'mock'
  if (provider !== 'mock' && provider !== 'openrouter') throw configurationError()
  const model = environment.AI_MODEL ?? DEFAULT_AI_MODEL
  // A single exact model only. No auto router, comma lists, URLs or fallback aliases.
  if (!/^[a-zA-Z0-9_.~-]+\/[a-zA-Z0-9_.:-]+$/.test(model) || model.startsWith('openrouter/')) throw configurationError()
  const apiKey = environment.OPENROUTER_API_KEY?.trim() ?? ''
  if (provider === 'openrouter' && !/^sk-or-v1-[a-f0-9]{64}$/.test(apiKey)) {
    throw new AIServiceError('AI_CONFIGURATION', 'OpenRouter mode requires a valid OPENROUTER_API_KEY in server/.env. No fallback to Mock was attempted.')
  }
  const integer = (name: string, fallback: number, maximum: number) => {
    const value = environment[name] === undefined ? fallback : Number(environment[name])
    if (!Number.isInteger(value) || value < 1 || value > maximum) throw configurationError()
    return value
  }
  const price = (name: string, fallback: number) => {
    const value = environment[name] === undefined ? fallback : Number(environment[name])
    if (!Number.isFinite(value) || value < 0 || value > 10 || environment[name]?.trim() === '') throw configurationError()
    return value
  }
  if (environment.AI_ALLOW_PAID_REQUESTS !== undefined && !['true', 'false'].includes(environment.AI_ALLOW_PAID_REQUESTS)) throw configurationError()
  return {
    provider, model, apiKey, timeoutMs: integer('AI_TIMEOUT_MS', 90_000, 90_000),
    tokens: { brief: integer('AI_TOKENS_BRIEF', 2048, 4096), hook: integer('AI_TOKENS_HOOK', 512, 4096), pair: integer('AI_TOKENS_PAIR', 768, 4096) },
    allowPaidRequests: environment.AI_ALLOW_PAID_REQUESTS === 'true',
    // USD per million tokens; provider fees are disallowed. No model substitution.
    maxPrice: { prompt: price('AI_MAX_INPUT_PRICE', 0.09), completion: price('AI_MAX_OUTPUT_PRICE', 0.18), request: 0 },
  }
}
