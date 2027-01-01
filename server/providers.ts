import { AIServiceError, type GenerationService, type ProviderStatus } from './aiService.ts'
import { mockService } from './mockService.ts'
import type { AIConfig } from './aiConfig.ts'
import { createOpenRouterClient } from './openrouterClient.ts'

export function selectAIProvider(config: AIConfig): { service: GenerationService; status: ProviderStatus; client?: ReturnType<typeof createOpenRouterClient> } {
  if (config.provider === 'mock') return { service: mockService, status: { provider: 'mock', readiness: 'ready' } }
  // Construct the reusable client without invoking it. Product templates/validation follow in Sprint 2/3.
  const client = createOpenRouterClient(config, { log: event => console.info(JSON.stringify(event)) })
  const unavailable = async (): Promise<never> => { throw new AIServiceError('AI_NOT_IMPLEMENTED', 'OpenRouter infrastructure is configured, but real product generation is not implemented yet. No AI request was sent.') }
  return { client, service: { generate: unavailable, regenerate: unavailable }, status: { provider: 'openrouter', readiness: 'infrastructure-only' } }
}
