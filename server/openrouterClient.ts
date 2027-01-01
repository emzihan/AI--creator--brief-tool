import { createHash, randomUUID } from 'node:crypto'
import { AIServiceError } from './aiService.ts'
import type { AIConfig, AITask } from './aiConfig.ts'

type JsonObject = Record<string, unknown>
const object = (value: unknown): value is JsonObject => value !== null && typeof value === 'object' && !Array.isArray(value)
export interface CompletionInput {
  task: AITask
  promptVersion: string
  messages: { role: 'system' | 'user'; content: string }[]
  format?: { type: 'json_object' } | { type: 'json_schema'; json_schema: { name: string; strict: true; schema: JsonObject } }
  signal?: AbortSignal
}
export interface Usage {
  inputTokens: number | null; outputTokens: number | null; reasoningTokens: number | null; costUsd: number | null
}
export interface CompletionResult { text: string; finishReason: string; usage: Usage }
export interface UsageEvent extends Usage {
  requestId: string; provider: 'openrouter'; model: string; task: AITask; promptVersion: string
  latencyMs: number; success: boolean; errorCategory: string | null
}
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
function providerError(status: number) {
  const messages: Record<number, [string, string]> = {
    401: ['AI_AUTH', 'AI credentials were rejected. Check the server configuration.'],
    402: ['AI_CREDIT', 'The AI account cannot process this request. Check account limits.'],
    403: ['AI_PERMISSION', 'The AI provider denied this request. Check server permissions.'],
    404: ['AI_MODEL', 'The configured AI model is unavailable.'],
    429: ['AI_RATE_LIMIT', 'The AI provider is rate-limited. Your saved content is unchanged. Retry manually later.'],
  }
  const [code, message] = messages[status] ?? ['AI_UPSTREAM', 'The AI provider could not complete this request. Your saved content is unchanged.']
  return new AIServiceError(code, message, status === 429 ? 429 : 502)
}
/** Infrastructure only: callers must supply templates and independently validate task content in Sprint 2/3.
 * One HTTP request, no retries or fallbacks. Automated tests inject fetch; never use real credentials.
 */
export function createOpenRouterClient(config: AIConfig, dependencies: {
  fetch?: typeof fetch; now?: () => number; log?: (event: UsageEvent) => void
} = {}) {
  const fetcher = dependencies.fetch ?? fetch, now = dependencies.now ?? Date.now
  let active = 0
  const pending = new Set<string>(), recent: number[] = []
  return {
    async complete(input: CompletionInput): Promise<CompletionResult> {
      if (config.provider !== 'openrouter' || !config.apiKey) throw new AIServiceError('AI_CONFIGURATION', 'OpenRouter is not configured.')
      // An explicit future approval/configuration step is required even for direct client use.
      if (!config.allowPaidRequests) throw new AIServiceError('AI_PAID_DISABLED', 'Paid AI requests are disabled in the server configuration.')
      if (!['brief', 'hook', 'pair'].includes(input.task) || !/^[a-zA-Z0-9._-]{1,64}$/.test(input.promptVersion)
        || !Array.isArray(input.messages) || input.messages.length < 1 || input.messages.length > 8
        || input.messages.some(message => !['system', 'user'].includes(message.role) || typeof message.content !== 'string' || !message.content.trim())) {
        throw new AIServiceError('AI_INPUT', 'Invalid AI request.', 400)
      }
      const body = JSON.stringify({
        model: config.model, messages: input.messages, max_tokens: config.tokens[input.task], stream: false,
        provider: { allow_fallbacks: false, require_parameters: true, max_price: config.maxPrice },
        ...(input.format ? { response_format: input.format } : {}),
      })
      if (Buffer.byteLength(body) > 64 * 1024) throw new AIServiceError('AI_INPUT', 'AI request exceeds the input size limit.', 413)
      const fingerprint = createHash('sha256').update(body).digest('hex'), started = now()
      while (recent.length && recent[0] <= started - 60_000) recent.shift()
      if (pending.has(fingerprint)) throw new AIServiceError('AI_DUPLICATE', 'This AI request is already in progress.', 409)
      if (active >= 2 || recent.length >= 10) throw new AIServiceError('AI_BUSY', 'AI request capacity reached. Retry manually later.', 429)
      const timeout = AbortSignal.timeout(config.timeoutMs)
      const signal = input.signal ? AbortSignal.any([input.signal, timeout]) : timeout
      if (signal.aborted) throw new AIServiceError('AI_CANCELLED', 'AI request cancelled.', 499)
      pending.add(fingerprint); recent.push(started); active++
      let usage: Usage = { inputTokens: null, outputTokens: null, reasoningTokens: null, costUsd: null }
      let failureCode: string | null = null
      try {
        const response = await fetcher('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST', headers: { Authorization: 'Bearer ' + config.apiKey, 'Content-Type': 'application/json' },
          body, signal, redirect: 'error',
        })
        if (!response.ok) { await response.body?.cancel(); throw providerError(response.status) }
        // Bound bytes while reading, including chunked responses without Content-Length.
        const reader = response.body?.getReader()
        if (!reader) throw new AIServiceError('AI_RESPONSE', 'The AI provider returned no response.', 502)
        let size = 0
        const chunks: Uint8Array[] = []
        try {
          for (;;) {
            const { done, value } = await reader.read()
            if (done) break
            size += value.byteLength
            if (size > 256 * 1024) { await reader.cancel(); throw new AIServiceError('AI_RESPONSE', 'The AI response exceeds the size limit.', 502) }
            chunks.push(value)
          }
        } finally { reader.releaseLock() }
        let data: unknown
        try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')) }
        catch { throw new AIServiceError('AI_RESPONSE', 'The AI provider returned invalid JSON.', 502) }
        if (!object(data)) throw new AIServiceError('AI_RESPONSE', 'The AI response is invalid.', 502)
        const reported = object(data.usage) ? data.usage : {}
        const details = object(reported.completion_tokens_details) ? reported.completion_tokens_details : {}
        usage = { inputTokens: number(reported.prompt_tokens), outputTokens: number(reported.completion_tokens), reasoningTokens: number(details.reasoning_tokens), costUsd: number(reported.cost) }
        if (data.error) throw providerError(502)
        const choice: unknown = Array.isArray(data.choices) ? data.choices[0] : undefined
        const message = object(choice) && object(choice.message) ? choice.message : undefined
        if (!object(choice) || choice.finish_reason !== 'stop' || typeof message?.content !== 'string' || !message.content.trim()) {
          throw new AIServiceError('AI_INCOMPLETE', 'The AI response was empty or incomplete. Your saved content is unchanged. Retry manually.', 502)
        }
        return { text: message.content, finishReason: 'stop', usage }
      } catch (failure) {
        const safe = input.signal?.aborted ? new AIServiceError('AI_CANCELLED', 'AI request cancelled.', 499)
          : timeout.aborted ? new AIServiceError('AI_TIMEOUT', 'AI request timed out. Your saved content is unchanged. Retry manually.', 504)
          : failure instanceof AIServiceError ? failure : new AIServiceError('AI_NETWORK', 'The AI response could not be read. Your saved content is unchanged.', 502)
        failureCode = safe.code
        throw safe
      } finally {
        active--; pending.delete(fingerprint)
        // Only allowlisted metadata is emitted. Never prompts, content, headers or raw errors.
        try { dependencies.log?.({ requestId: randomUUID(), provider: 'openrouter', model: config.model, task: input.task, promptVersion: input.promptVersion, ...usage, latencyMs: now() - started, success: failureCode === null, errorCategory: failureCode }) } catch { /* Logging must not affect saved content or trigger retries. */ }
      }
    },
  }
}
