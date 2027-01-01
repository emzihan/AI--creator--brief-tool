import type { BriefRequest, BriefResponse, RegenerateRequest, RegenerateResponse } from '../shared/aiContracts.ts'

/** Product contracts stay unchanged until real generation is implemented. */
export interface GenerationService {
  generate(request: BriefRequest): Promise<BriefResponse>
  regenerate(request: RegenerateRequest): Promise<RegenerateResponse>
}
export interface ProviderStatus {
  provider: 'mock' | 'openrouter'
  readiness: 'ready' | 'infrastructure-only'
}
export class AIServiceError extends Error {
  readonly code: string
  readonly status: number
  constructor(code: string, message: string, status = 503) {
    super(message); this.name = 'AIServiceError'; this.code = code; this.status = status
  }
}
