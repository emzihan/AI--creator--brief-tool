import type { VideoReference } from '../features/brief/model'
import { referenceError } from '../features/brief/validation'

export function ReferenceCard({ reference, videoCard = false }: { reference: VideoReference; videoCard?: boolean }) {
  const url = reference.url?.trim()
  const href = url && !referenceError(url) ? url : undefined
  const classes = 'brief-print-reference rounded-xl border border-line bg-white overflow-hidden'

  if (href) {
    const host = new URL(href).hostname.toLowerCase()
    const isTikTok = host === 'tiktok.com' || host.endsWith('.tiktok.com')

    if (videoCard) return <article className={classes + ' reference-video-card'}>
      <a href={href} target="_blank" rel="noopener noreferrer" className="flex h-full items-center gap-4 p-5 hover:bg-subtle">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-soft-pink text-danger">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="m9 5 11 7-11 7V5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
        </span>
        <span className="grid min-w-0 flex-1 gap-1"><span className="text-sm font-semibold">{reference.title}</span><span className="text-xs text-muted">{isTikTok ? 'TikTok · Watch video' : 'Reference · Watch video'}</span>{reference.description.trim() && <span className="mt-2 text-sm font-normal leading-6 whitespace-pre-wrap wrap-anywhere">{reference.description}</span>}</span>
        <span aria-hidden="true" className="text-muted">↗</span>
      </a>
    </article>

    return <article className={classes + ' reference-link-card'}>
      <a href={href} target="_blank" rel="noopener noreferrer"
        className="flex h-full min-w-0 items-center gap-3 p-3 hover:bg-surface">
        {isTikTok && <img src={import.meta.env.BASE_URL + 'tiktok-logo.png'} alt=""
          className="reference-platform-logo size-10 shrink-0 object-contain" />}
        <span className="grid min-w-0 gap-1">
          <span className="text-sm font-semibold">{reference.title}</span>
          <span className="text-xs text-muted underline">{isTikTok ? 'Open TikTok Video' : 'Open Reference Video'}</span>
        </span>
      </a>
    </article>
  }

  return <article className={classes + ' p-3'}>
    {reference.title && <h3 className="text-sm leading-[17px] font-semibold">{reference.title}</h3>}
    {reference.description && <p className="mt-1 text-[13px] leading-[20px] whitespace-pre-wrap wrap-anywhere text-muted">{reference.description}</p>}
  </article>
}
