import type { BriefScreen, CurrentBrief } from './model'

export function hasMeaningfulDraft(brief: CurrentBrief) {
  return Boolean(brief.draft || brief.logo || brief.product.image || Object.entries(brief.product).some(([key, value]) =>
    key !== 'image' && (Array.isArray(value) ? value.some(item => typeof item === 'string' ? item.trim() : item && typeof item === 'object' && ('url' in item || 'instruction' in item) && (String(item.url ?? '').trim() || String(item.instruction ?? '').trim())) : typeof value === 'string' && value.trim()),
  ))
}

export function resumeStage(brief: CurrentBrief, stage: string): Exclude<BriefScreen, 'landing'> {
  return brief.draft && (stage === 'editor' || stage === 'preview') ? stage : 'input'
}

export function entryStage(hash: string, brief: CurrentBrief): BriefScreen {
  if (!hash || hash === '#' || hash === '#/') return 'landing'
  return resumeStage(brief, hash.replace(/^#\//, ''))
}
